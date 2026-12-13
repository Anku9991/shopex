import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Order } from "@/lib/types";

/**
 * Mark an online order paid. Idempotent: safe to call from both the
 * browser verify step and the webhook. Returns the updated order.
 */
export async function markOrderPaid(razorpayOrderId: string, paymentId: string, amountPaise?: number) {
  const sb = supabaseAdmin();
  const { data: order } = await sb.from("orders").select("*").eq("razorpay_order_id", razorpayOrderId).maybeSingle<Order>();
  if (!order) throw new Error("ORDER_NOT_FOUND");
  if (order.payment_status === "paid") return order;
  if (amountPaise !== undefined && amountPaise !== order.total) throw new Error("AMOUNT_MISMATCH");

  // The order may have been auto-cancelled while the customer was paying.
  // Stock was released then, so the team must review it.
  const lateCapture = order.status === "cancelled";
  const { data, error } = await sb.from("orders").update({
    payment_status: "paid",
    razorpay_payment_id: paymentId,
    status: lateCapture ? "cancelled" : "confirmed",
    admin_note: lateCapture ? "Payment captured after this order expired. Re-confirm stock or refund in Razorpay." : order.admin_note,
  }).eq("id", order.id).eq("payment_status", order.payment_status).select().single<Order>();
  if (error) throw error;
  return data;
}

export async function markOrderFailed(razorpayOrderId: string) {
  const sb = supabaseAdmin();
  const { data: order } = await sb.from("orders").select("id,payment_status,status").eq("razorpay_order_id", razorpayOrderId).maybeSingle();
  if (!order || order.payment_status !== "pending") return;
  // Keep stock reserved: the customer can retry within the TTL; the cron releases it after.
  await sb.from("orders").update({ payment_status: "failed" }).eq("id", order.id).eq("payment_status", "pending");
}
