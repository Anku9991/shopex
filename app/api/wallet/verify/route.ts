import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { razorpay, verifyPaymentSignature } from "@/lib/razorpay";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";

const bodySchema = z.object({
  razorpay_order_id: z.string().min(6),
  razorpay_payment_id: z.string().optional(),
  razorpay_signature: z.string().optional(),
  amount: z.number().int().positive().optional(),
  demo: z.boolean().optional(),
});

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });

  const { razorpay_order_id: oid, razorpay_payment_id: pid, razorpay_signature: sig, amount, demo } = parsed.data;
  const hasLiveRazorpay = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

  let creditPaise = 0;
  let ref = "";

  if (demo) {
    if (hasLiveRazorpay || !oid.startsWith("wallet_demo_")) {
      return NextResponse.json({ error: "Demo wallet verification is disabled when live Razorpay keys are active." }, { status: 403 });
    }
    if (!amount || amount < 10000 || amount > 5000000) {
      return NextResponse.json({ error: "Invalid wallet amount." }, { status: 400 });
    }
    creditPaise = amount;
    ref = `wlt_demo_${oid}_${crypto.randomBytes(4).toString("hex")}`;
  } else {
    if (!pid || !sig || !verifyPaymentSignature(oid, pid, sig)) {
      return NextResponse.json({ error: "Payment could not be verified." }, { status: 400 });
    }
    const rpOrder = await razorpay().orders.fetch(oid);
    if (rpOrder.notes?.user_id !== user.id || rpOrder.notes?.kind !== "wallet_topup") {
      return NextResponse.json({ error: "Order mismatch." }, { status: 403 });
    }
    creditPaise = Number(rpOrder.amount);
    ref = `wlt_rzp_${pid}`;
  }

  const { data: balance, error } = await supabaseAdmin().rpc("credit_wallet", {
    p_user_id: user.id,
    p_amount: creditPaise,
    p_kind: "topup",
    p_note: demo ? "Added via Demo Razorpay" : "Added via Razorpay",
    p_ref: ref,
  });

  if (error) {
    console.error("[wallet/verify]", error);
    return NextResponse.json({ error: "Wallet migration not run yet or credit failed." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, balance });
}
