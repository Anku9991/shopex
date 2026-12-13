import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isConfigured } from "@/lib/env";
import { razorpay } from "@/lib/razorpay";
import { site } from "@/lib/site";
import { supabaseServer } from "@/lib/supabase/server";

const bodySchema = z.object({
  amountRupees: z.coerce.number().int().min(100, "Minimum top-up is ₹100").max(50000, "Maximum top-up is ₹50,000"),
});

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid amount" }, { status: 400 });
  }
  if (!isConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Wallet top-up requires Supabase keys." }, { status: 503 });
  }

  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });

  const amountPaise = parsed.data.amountRupees * 100;
  const { data: profile } = await sb.from("profiles").select("full_name,phone").eq("id", user.id).maybeSingle();
  const prefill = {
    name: profile?.full_name ?? "Shopex Customer",
    email: user.email ?? "",
    contact: profile?.phone ?? "",
  };

  const hasLiveRazorpay = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
  if (!hasLiveRazorpay) {
    const demoOrderId = `wallet_demo_${crypto.randomBytes(6).toString("hex")}`;
    return NextResponse.json({
      demoRazorpay: {
        orderId: demoOrderId,
        orderNumber: "WALLET TOP-UP",
        amount: amountPaise,
        prefill,
      },
    });
  }

  try {
    const rp = await razorpay().orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: `WLT_${user.id.slice(0, 8)}_${Date.now()}`,
      notes: { kind: "wallet_topup", user_id: user.id },
    });
    return NextResponse.json({
      razorpay: {
        key: process.env.RAZORPAY_KEY_ID,
        orderId: rp.id,
        amount: amountPaise,
        currency: "INR",
        name: site.name,
        description: "Shopex Wallet Top-Up",
        prefill,
      },
    });
  } catch (e) {
    console.error("[wallet/topup]", e);
    return NextResponse.json({ error: "Payment gateway is unavailable right now." }, { status: 502 });
  }
}
