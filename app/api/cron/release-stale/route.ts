import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { site } from "@/lib/site";

/** Cancels unpaid online orders after the TTL and returns their stock. Runs via vercel.json cron. */
export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}` || !process.env.CRON_SECRET)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const sb = supabaseAdmin();
  const cutoff = new Date(Date.now() - site.pendingOrderTtlMinutes * 60_000).toISOString();
  const { data: stale } = await sb.from("orders").select("id")
    .eq("payment_method", "online").in("payment_status", ["pending", "failed"]).eq("status", "pending").lt("created_at", cutoff).limit(200);

  for (const o of stale ?? []) {
    await sb.rpc("release_order_stock", { p_order_id: o.id });
    await sb.from("orders").update({ status: "cancelled" }).eq("id", o.id).eq("status", "pending");
  }
  return NextResponse.json({ released: stale?.length ?? 0 });
}
