import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Track your order" };

import { isConfigured } from "@/lib/env";

async function find(formData: FormData) {
  "use server";
  if (!isConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) redirect("/track?e=2");
  const num = String(formData.get("order") ?? "").trim().toUpperCase();
  const phone = String(formData.get("phone") ?? "").replace(/\D/g, "").slice(-10);
  const { data } = await supabaseAdmin().from("orders").select("id,access_token").eq("order_number", num).eq("phone", phone).maybeSingle();
  if (data) redirect(`/order/${data.id}?t=${data.access_token}`);
  redirect("/track?e=1");
}

export default async function Track({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  return (
    <div className="container-x max-w-lg pt-16">
      <h1 className="text-[clamp(36px,5vw,54px)]">Track your order</h1>
      <p className="mt-3 text-muted">Enter the order number from your confirmation and the mobile number you ordered with.</p>
      <form action={find} className="mt-8 space-y-4">
        <div><label className="label" htmlFor="order">Order number</label><input id="order" name="order" required placeholder="SX10001" className="field uppercase" /></div>
        <div><label className="label" htmlFor="phone">Mobile number</label><input id="phone" name="phone" required inputMode="numeric" placeholder="10 digits" className="field" /></div>
        {e === "2" && <p role="alert" className="text-[14px] text-danger">Live order tracking will activate once Supabase database keys are configured.</p>}
        {e === "1" && <p role="alert" className="text-[14px] text-danger">We couldn’t find an order with those details.</p>}
        <button className="btn-dark w-full">Find my order</button>
      </form>
    </div>
  );
}
