import { NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/razorpay";
import { markOrderPaid, markOrderFailed } from "@/lib/orders";
import { supabaseAdmin } from "@/lib/supabase/admin";

/**
 * Razorpay → Dashboard → Webhooks → https://YOUR-DOMAIN/api/webhooks/razorpay
 * Events: payment.captured, payment.failed, order.paid, refund.processed
 * This is the source of truth if the customer closes the tab after paying.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  const sig = req.headers.get("x-razorpay-signature") ?? "";
  if (!sig || !verifyWebhookSignature(raw, sig)) return NextResponse.json({ error: "bad signature" }, { status: 401 });

  const evt = JSON.parse(raw) as { event: string; payload: Record<string, { entity: Record<string, unknown> }> };
  const pay = evt.payload.payment?.entity as { id: string; order_id: string; amount: number } | undefined;

  try {
    switch (evt.event) {
      case "payment.captured":
      case "order.paid":
        if (pay?.order_id) await markOrderPaid(pay.order_id, pay.id, pay.amount);
        break;
      case "payment.failed":
        if (pay?.order_id) await markOrderFailed(pay.order_id);
        break;
      case "refund.processed": {
        const pid = (evt.payload.refund?.entity as { payment_id?: string } | undefined)?.payment_id;
        if (pid) await supabaseAdmin().from("orders").update({ payment_status: "refunded" }).eq("razorpay_payment_id", pid);
        break;
      }
    }
  } catch (e) {
    console.error("[webhook]", evt.event, e);
    // 500 makes Razorpay retry later.
    return NextResponse.json({ error: "processing failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
