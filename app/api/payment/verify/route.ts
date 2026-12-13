import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyPaymentSignature } from "@/lib/razorpay";
import { markOrderPaid, markOrderFailed } from "@/lib/orders";

const body = z.object({
  razorpay_order_id: z.string(),
  razorpay_payment_id: z.string().optional(),
  razorpay_signature: z.string().optional(),
  failed: z.boolean().optional(),
});

export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const { razorpay_order_id: oid, razorpay_payment_id: pid, razorpay_signature: sig, failed } = parsed.data;

  if (failed) { await markOrderFailed(oid); return NextResponse.json({ ok: true }); }
  if (!pid || !sig || !verifyPaymentSignature(oid, pid, sig))
    return NextResponse.json({ error: "Payment could not be verified." }, { status: 400 });

  try {
    const order = await markOrderPaid(oid, pid);
    return NextResponse.json({ ok: true, orderId: order.id, token: order.access_token });
  } catch (e) {
    console.error("[verify]", e);
    return NextResponse.json({ error: "Payment received but we couldn’t update your order. Our team will confirm it shortly." }, { status: 500 });
  }
}
