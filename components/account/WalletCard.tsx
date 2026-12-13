"use client";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Plus, Wallet } from "lucide-react";
import { DemoRazorpayModal, type DemoRazorpayPayload } from "@/components/checkout/DemoRazorpayModal";
import { toast } from "@/components/Toaster";
import { inr } from "@/lib/money";
import type { WalletTransaction } from "@/lib/types";

type RzpWindow = Window & {
  Razorpay?: new (o: Record<string, unknown> & { handler: (r: Record<string, string>) => void }) => { open: () => void };
};

const QUICK_AMOUNTS = [500, 1000, 2000, 5000];

export function WalletCard({
  initialBalance,
  transactions,
  ready,
  reason = "",
}: {
  initialBalance: number;
  transactions: WalletTransaction[];
  ready: boolean;
  reason?: string;
}) {
  const router = useRouter();
  const [balance, setBalance] = useState(initialBalance);
  const [amountRupees, setAmountRupees] = useState("1000");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [demoRz, setDemoRz] = useState<DemoRazorpayPayload | null>(null);

  async function addMoney(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    const num = Math.round(Number(amountRupees));
    if (!Number.isFinite(num) || num < 100 || num > 50000) {
      setErr("Enter an amount between ₹100 and ₹50,000.");
      return;
    }

    setBusy(true);
    const res = await fetch("/api/wallet/topup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ amountRupees: num }),
    }).catch(() => null);
    const d = await res?.json().catch(() => null);

    if (!res?.ok || !d) {
      setBusy(false);
      setErr(d?.error ?? "Could not start wallet top-up.");
      return;
    }

    if (d.demoRazorpay) {
      setBusy(false);
      setDemoRz(d.demoRazorpay);
      return;
    }

    const w = window as RzpWindow;
    if (!w.Razorpay) {
      setBusy(false);
      setErr("Payment window didn’t load. Please try again.");
      return;
    }

    const rz = new w.Razorpay({
      key: d.razorpay.key,
      order_id: d.razorpay.orderId,
      amount: d.razorpay.amount,
      currency: "INR",
      name: d.razorpay.name,
      description: d.razorpay.description,
      prefill: d.razorpay.prefill,
      theme: { color: "#22121a" },
      modal: { ondismiss: () => setBusy(false) },
      handler: async (resp) => {
        const vr = await fetch("/api/wallet/verify", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(resp),
        });
        const vd = await vr.json().catch(() => null);
        setBusy(false);
        if (vr.ok && typeof vd?.balance === "number") {
          setBalance(vd.balance);
          toast(`Added ₹${num.toLocaleString("en-IN")} to your Shopex Wallet`);
          router.refresh();
        } else {
          setErr(vd?.error ?? "Could not credit wallet.");
        }
      },
    });
    rz.open();
  }

  return (
    <section className="mt-10 overflow-hidden border border-line bg-paper">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <div className="grid gap-8 bg-gradient-to-br from-ink via-plum to-maroon p-7 text-paper md:grid-cols-[1fr_1.15fr] md:p-8">
        <div className="flex flex-col justify-between">
          <div>
            <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.16em] text-gold-bright">
              <Wallet size={15} /> Shopex Wallet
            </p>
            <div className="mt-4 font-display text-[clamp(38px,5vw,54px)] leading-none text-white">
              {inr(balance)}
            </div>
            <p className="mt-2 text-[13.5px] text-white/75">
              Use your wallet balance for 1-tap checkout across textiles, beauty, tech &amp; jewellery.
            </p>
          </div>
          {!ready && (
            <p className="mt-4 rounded border border-amber-300/30 bg-black/25 px-3 py-2 text-[12.5px] text-amber-200">
              Wallet SQL pending on project <code>uxlaonztnirlcsbacsyn</code>{reason ? ` (${reason})` : ""}. Run <code>0002_wallet.sql</code> in that project’s SQL Editor + <code>notify pgrst, &apos;reload schema&apos;;</code>.
            </p>
          )}
        </div>

        <form onSubmit={addMoney} className="rounded border border-white/15 bg-black/20 p-5 backdrop-blur-xs">
          <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-white/85">Add money to wallet</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {QUICK_AMOUNTS.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => { setAmountRupees(String(a)); setErr(""); }}
                className={`rounded-[3px] border px-3 py-1.5 text-[13px] font-semibold transition ${
                  Number(amountRupees) === a
                    ? "border-gold-bright bg-gold-bright text-ink"
                    : "border-white/25 bg-white/5 text-white hover:border-white/60"
                }`}
              >
                +₹{a.toLocaleString("en-IN")}
              </button>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <div className="relative flex-1">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[15px] font-semibold text-ink/60">₹</span>
              <input
                type="number"
                min={100}
                max={50000}
                step={1}
                required
                aria-label="Top-up amount in rupees"
                value={amountRupees}
                onChange={(e) => { setAmountRupees(e.target.value); setErr(""); }}
                className="field !h-11 pl-8"
              />
            </div>
            <button disabled={busy} className="btn-gold !h-11 shrink-0 !px-5">
              <Plus size={16} /> {busy ? "Opening…" : "Add money"}
            </button>
          </div>
          {err && <p role="alert" className="mt-2.5 text-[13px] text-[#ffb3bc]">{err}</p>}
        </form>
      </div>

      {transactions.length > 0 && (
        <div className="p-6">
          <h3 className="font-sans text-[13px] font-semibold uppercase tracking-[0.14em] text-muted">Recent wallet activity</h3>
          <ul className="mt-3 divide-y divide-line">
            {transactions.map((t) => {
              const credit = t.amount > 0;
              return (
                <li key={t.id} className="flex items-center justify-between gap-3 py-3 text-[14px]">
                  <span className="flex min-w-0 items-center gap-3">
                    <span className={`grid size-8 shrink-0 place-items-center rounded-full ${credit ? "bg-emerald-50 text-success" : "bg-shell text-ink"}`}>
                      {credit ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{t.note ?? (credit ? "Wallet credit" : "Order payment")}</span>
                      <span className="text-[12px] text-muted">
                        {new Date(t.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                      </span>
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className={`block font-semibold ${credit ? "text-success" : "text-ink"}`}>
                      {credit ? "+" : "−"}{inr(Math.abs(t.amount))}
                    </span>
                    <span className="text-[11.5px] text-muted">Bal {inr(t.balance_after)}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {demoRz && (
        <DemoRazorpayModal
          payload={demoRz}
          onVerify={async (p) => {
            const res = await fetch("/api/wallet/verify", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ razorpay_order_id: p.orderId, amount: p.amount, demo: true }),
            }).catch(() => null);
            const vd = await res?.json().catch(() => null);
            if (res?.ok && typeof vd?.balance === "number") {
              setBalance(vd.balance);
              return true;
            }
            return false;
          }}
          onSimulateFail={async () => {}}
          onSuccess={() => {
            const amt = demoRz.amount;
            setDemoRz(null);
            toast(`Added ${inr(amt)} to your Shopex Wallet`);
            router.refresh();
          }}
          onFail={() => {
            setDemoRz(null);
            setErr("Demo wallet top-up failed. Please try again.");
          }}
          onDismiss={() => setDemoRz(null)}
        />
      )}
    </section>
  );
}
