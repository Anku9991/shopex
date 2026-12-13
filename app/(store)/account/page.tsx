import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";
import { getProfile } from "@/lib/auth";
import { inr } from "@/lib/money";
import { STATUS_LABEL } from "@/lib/orderView";
import { WalletCard } from "@/components/account/WalletCard";
import type { Order, WalletTransaction } from "@/lib/types";

export const metadata: Metadata = { title: "My account", robots: { index: false } };

async function signOut() {
  "use server";
  await (await supabaseServer()).auth.signOut();
  redirect("/");
}

async function updateProfile(formData: FormData) {
  "use server";
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/login?next=/account");
  const full_name = String(formData.get("full_name") ?? "").trim().slice(0, 80) || null;
  const rawPhone = String(formData.get("phone") ?? "").replace(/\D/g, "").slice(-10);
  const phone = /^[6-9]\d{9}$/.test(rawPhone) ? rawPhone : null;
  await sb.from("profiles").update({ full_name, phone }).eq("id", user.id);
  revalidatePath("/account");
  redirect("/account?saved=1");
}

import { supabaseAdmin } from "@/lib/supabase/admin";

export default async function Account({ searchParams }: { searchParams: Promise<{ saved?: string; admin_denied?: string }> }) {
  const [{ saved, admin_denied }, profile] = await Promise.all([searchParams, getProfile()]);
  if (!profile) redirect("/login?next=/account");
  const sb = await supabaseServer();

  const adminSb = process.env.SUPABASE_SERVICE_ROLE_KEY ? supabaseAdmin() : sb;
  const [{ data: orders }, { data: profRow, error: profErr }, { data: txns, error: txErr }] = await Promise.all([
    sb.from("orders").select("*").order("created_at", { ascending: false }).limit(50),
    adminSb.from("profiles").select("wallet_balance").eq("id", profile.id).maybeSingle(),
    adminSb.from("wallet_transactions").select("*").eq("user_id", profile.id).order("created_at", { ascending: false }).limit(15),
  ]);

  const list = (orders ?? []) as Order[];
  const walletReady = !profErr && !txErr && typeof profRow?.wallet_balance === "number";
  const walletReason = profErr?.message || txErr?.message || (typeof profRow?.wallet_balance !== "number" ? "profiles.wallet_balance column not found" : "");
  const walletBalance = typeof profRow?.wallet_balance === "number" ? profRow.wallet_balance : (profile.wallet_balance ?? 0);
  const walletTxns = (txns ?? []) as WalletTransaction[];

  return (
    <div className="container-x max-w-4xl pt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">My account</p>
          <h1 className="mt-2 text-[clamp(36px,5vw,52px)]">Hello{profile.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}</h1>
          <p className="mt-1 text-muted">{profile.email}</p>
        </div>
        <div className="flex gap-2">
          {(profile.role === "admin" || profile.role === "staff") && <Link href="/admin" className="btn-gold">Admin panel</Link>}
          <form action={signOut}><button className="btn-line">Sign out</button></form>
        </div>
      </div>

      {admin_denied && profile.role !== "admin" && profile.role !== "staff" && (
        <div role="alert" className="mt-8 border border-danger/30 bg-blush-soft p-5 text-[14.5px]">
          <p className="font-semibold text-ink">Admin access is not enabled for {profile.email} yet (current role: {profile.role}).</p>
          <p className="mt-1 text-muted">Run this in your Supabase SQL Editor, then refresh:</p>
          <pre className="mt-2 overflow-x-auto bg-ink p-3 text-[12.5px] text-paper">{`update public.profiles set role = 'admin'\nwhere id = (select id from auth.users where email = '${profile.email ?? "your-email@example.com"}');`}</pre>
        </div>
      )}

      <WalletCard initialBalance={walletBalance} transactions={walletTxns} ready={walletReady} reason={walletReason} />

      <section className="mt-10 border border-line bg-shell/50 p-6">
        <h2 className="text-2xl">Profile details</h2>
        <p className="mt-1 text-[14px] text-muted">Used to prefill your name and mobile number at checkout.</p>
        <form action={updateProfile} className="mt-5 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div>
            <label className="label" htmlFor="full_name">Full name</label>
            <input id="full_name" name="full_name" defaultValue={profile.full_name ?? ""} placeholder="Your full name" className="field" />
          </div>
          <div>
            <label className="label" htmlFor="phone">Mobile number</label>
            <input id="phone" name="phone" inputMode="numeric" maxLength={10} defaultValue={profile.phone?.replace(/^\+?91/, "") ?? ""} placeholder="10 digits" className="field" />
          </div>
          <button className="btn-dark">Save details</button>
        </form>
        {saved && <p role="status" className="mt-3 text-[13.5px] text-success">Profile updated.</p>}
      </section>

      <h2 className="mb-4 mt-14 text-3xl">Orders</h2>
      {list.length === 0 ? (
        <p className="text-muted">No orders yet. Orders you place while signed in appear here. <Link href="/track" className="link-u">Track a guest order</Link></p>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {list.map((o) => (
            <li key={o.id}>
              <Link href={`/order/${o.id}?t=${o.access_token}`} className="flex flex-wrap items-center justify-between gap-3 px-2 py-5 hover:bg-shell/60">
                <span><b>{o.order_number}</b><span className="ml-3 text-muted">{new Date(o.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span></span>
                <span className="text-[14px]">{STATUS_LABEL[o.status]}</span>
                <span className="font-semibold">{inr(o.total)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
