import { NextResponse } from "next/server";
import { z } from "zod";
import { cartItemsSchema } from "@/lib/pricing";
import { customerSchema } from "@/lib/validation";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";
import { razorpay } from "@/lib/razorpay";
import { site } from "@/lib/site";
import { isConfigured } from "@/lib/env";
import type { Order } from "@/lib/types";

const body = z.object({
  customer: customerSchema,
  items: cartItemsSchema,
  coupon: z.string().max(40).nullable().optional(),
  method: z.enum(["online", "cod", "wallet"]),
});

const MESSAGES: Record<string, string> = {
  EMPTY_CART: "Your bag is empty.",
  INVALID_COUPON: "That coupon can’t be applied to this order.",
  BAD_QUANTITY: "Please check the quantities in your bag.",
  AUTH_REQUIRED: "Please sign in to pay with your Shopex Wallet.",
  INSUFFICIENT_WALLET: "Your Shopex Wallet balance is lower than the order total. Top up in My Account or choose another method.",
};

export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid details" }, { status: 400 });
  if (!isConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Checkout is currently in store preview mode. Connect Supabase keys to accept live orders." }, { status: 503 });
  }
  const { customer: c, items, coupon, method } = parsed.data;

  const { data: { user } } = await (await supabaseServer()).auth.getUser();
  const sb = supabaseAdmin();

  const { data: order, error } = await sb.rpc("place_order", {
    p_user_id: user?.id ?? null,
    p_email: c.email, p_phone: c.phone, p_name: c.name,
    p_address: { line1: c.line1, line2: c.line2, city: c.city, state: c.state, pincode: c.pincode },
    p_items: items, p_coupon: coupon ?? null, p_payment_method: method,
    p_free_shipping_min: site.freeShippingMin, p_shipping_fee: site.shippingFee, p_cod_fee: site.codFee,
  }).single<Order>();

  if (error || !order) {
    const code = error?.message ?? "";
    const [key, detail] = code.split(":");
    const msg = key === "OUT_OF_STOCK" ? `Sorry, “${detail}” just sold out or has fewer pieces left.`
      : key === "PRODUCT_UNAVAILABLE" ? "An item in your bag is no longer available."
      : MESSAGES[key] ?? "We couldn’t place your order. Please try again.";
    if (!MESSAGES[key] && key !== "OUT_OF_STOCK" && key !== "PRODUCT_UNAVAILABLE") console.error("[checkout]", error);
    return NextResponse.json({ error: msg }, { status: key === "AUTH_REQUIRED" ? 401 : 409 });
  }

  if (method === "wallet") {
    return NextResponse.json({ orderId: order.id, token: order.access_token, method });
  }

  if (method === "cod") {
    if (order.total > site.codMaxOrder) {
      await sb.rpc("release_order_stock", { p_order_id: order.id });
      await sb.from("orders").update({ status: "cancelled" }).eq("id", order.id);
      return NextResponse.json({ error: "Cash on delivery isn’t available for this order value. Please pay online." }, { status: 400 });
    }
    return NextResponse.json({ orderId: order.id, token: order.access_token, method });
  }

  const hasLiveRazorpay = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
  if (!hasLiveRazorpay) {
    const demoOrderId = `order_demo_${order.id.replace(/-/g, "").slice(0, 14)}`;
    await sb.from("orders").update({ razorpay_order_id: demoOrderId }).eq("id", order.id);
    return NextResponse.json({
      orderId: order.id,
      token: order.access_token,
      method,
      demoRazorpay: {
        orderId: demoOrderId,
        orderNumber: order.order_number,
        amount: order.total,
        prefill: { name: c.name, email: c.email, contact: c.phone },
      },
    });
  }

  try {
    const rp = await razorpay().orders.create({
      amount: order.total, currency: "INR", receipt: order.order_number,
      notes: { order_id: order.id, order_number: order.order_number },
    });
    await sb.from("orders").update({ razorpay_order_id: rp.id }).eq("id", order.id);
    return NextResponse.json({
      orderId: order.id, token: order.access_token, method,
      razorpay: { key: process.env.RAZORPAY_KEY_ID, orderId: rp.id, amount: order.total, currency: "INR",
        name: site.name, description: `Order ${order.order_number}`,
        prefill: { name: c.name, email: c.email, contact: c.phone } },
    });
  } catch (e) {
    console.error("[checkout] razorpay", e);
    await sb.rpc("release_order_stock", { p_order_id: order.id });
    await sb.from("orders").update({ status: "cancelled", payment_status: "failed" }).eq("id", order.id);
    return NextResponse.json({ error: "Payment gateway is unavailable right now. Please try again or choose cash on delivery." }, { status: 502 });
  }
}
