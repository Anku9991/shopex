"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Building2, CreditCard, Lock, QrCode, ShieldCheck, Smartphone, Wallet, X } from "lucide-react";
import { inr } from "@/lib/money";
import { site } from "@/lib/site";

export type DemoRazorpayPayload = {
  orderId: string;
  orderNumber: string;
  amount: number;
  prefill: { name: string; email: string; contact: string };
};

type Props = {
  payload: DemoRazorpayPayload;
  onSuccess: () => void;
  onFail: () => void;
  onDismiss: () => void;
  onVerify?: (payload: DemoRazorpayPayload) => Promise<boolean>;
  onSimulateFail?: (payload: DemoRazorpayPayload) => Promise<void>;
};

type Tab = "upi" | "card" | "netbanking" | "wallet";

export function DemoRazorpayModal({ payload, onSuccess, onFail, onDismiss, onVerify, onSimulateFail }: Props) {
  const [mounted, setMounted] = useState(false);
  const [tab, setTab] = useState<Tab>("upi");
  const [upiId, setUpiId] = useState("success@razorpay");
  const [bank, setBank] = useState("HDFC Bank");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !busy) onDismiss(); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [busy, onDismiss]);

  async function simulatePay() {
    setBusy(true);
    setErr("");
    if (onVerify) {
      const ok = await onVerify(payload);
      if (!ok) {
        setBusy(false);
        setErr("Could not verify demo payment. Please try again.");
        return;
      }
      onSuccess();
      return;
    }
    const res = await fetch("/api/payment/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ razorpay_order_id: payload.orderId, demo: true }),
    }).catch(() => null);
    if (!res?.ok) {
      setBusy(false);
      setErr("Could not verify demo payment. Please try again.");
      return;
    }
    onSuccess();
  }

  async function simulateFailure() {
    setBusy(true);
    if (onSimulateFail) {
      await onSimulateFail(payload);
      setBusy(false);
      onFail();
      return;
    }
    await fetch("/api/payment/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ razorpay_order_id: payload.orderId, failed: true }),
    }).catch(() => null);
    setBusy(false);
    onFail();
  }

  if (!mounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Razorpay Demo Checkout"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/65 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-[420px] overflow-hidden rounded-lg bg-white text-ink shadow-2xl">
        {/* Razorpay-inspired dark header */}
        <div className="bg-[#0d1f3c] px-5 py-4 text-white">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="grid size-10 shrink-0 place-items-center rounded bg-white/10 font-display text-xl italic text-[#e8c94a]">
                S
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold tracking-wide">{site.name}</span>
                  <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    Demo Mode
                  </span>
                </div>
                <p className="text-[12px] text-white/70">Order {payload.orderNumber} · {payload.prefill.contact}</p>
              </div>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={onDismiss}
              aria-label="Close payment window"
              className="grid size-8 place-items-center rounded-full text-white/75 hover:bg-white/10 hover:text-white"
            >
              <X size={18} />
            </button>
          </div>
          <div className="mt-4 flex items-baseline justify-between border-t border-white/10 pt-3">
            <span className="text-[12px] text-white/70">Payable amount</span>
            <span className="text-[22px] font-bold">{inr(payload.amount)}</span>
          </div>
        </div>

        {/* Method Tabs */}
        <div className="grid grid-cols-4 border-b border-line bg-[#f7f8fa] text-[12px] font-medium">
          {([
            ["upi", "UPI / QR", Smartphone],
            ["card", "Card", CreditCard],
            ["netbanking", "Netbanking", Building2],
            ["wallet", "Wallets", Wallet],
          ] as const).map(([k, label, Icon]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`flex flex-col items-center gap-1 border-b-2 py-3 transition ${tab === k ? "border-[#2b84ea] bg-white text-[#0d1f3c]" : "border-transparent text-muted hover:text-ink"}`}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>

        {/* Method Body */}
        <div className="space-y-4 p-5">
          {tab === "upi" && (
            <div className="space-y-3">
              <div className="flex items-center gap-4 rounded border border-line bg-[#fafbfc] p-3">
                <div className="grid size-16 shrink-0 place-items-center rounded border border-line bg-white text-[#0d1f3c]">
                  <QrCode size={44} strokeWidth={1.3} />
                </div>
                <div className="text-[13px]">
                  <p className="font-semibold text-[#0d1f3c]">Instant UPI QR (Demo)</p>
                  <p className="text-muted">GPay, PhonePe, Paytm, BHIM</p>
                </div>
              </div>
              <div>
                <label className="label text-[12.5px]" htmlFor="demo_upi">Or pay via UPI ID</label>
                <input
                  id="demo_upi"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  className="field !h-10 text-[14px]"
                />
              </div>
            </div>
          )}

          {tab === "card" && (
            <div className="space-y-3 text-[13.5px]">
              <div>
                <label className="label text-[12.5px]">Test Card Number</label>
                <input readOnly value="4111 •••• •••• 1111" className="field !h-10 bg-[#fafbfc] font-mono text-[14px]" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label text-[12.5px]">Expiry</label>
                  <input readOnly value="12 / 29" className="field !h-10 bg-[#fafbfc] font-mono text-[14px]" />
                </div>
                <div>
                  <label className="label text-[12.5px]">CVV</label>
                  <input readOnly value="123" className="field !h-10 bg-[#fafbfc] font-mono text-[14px]" />
                </div>
              </div>
            </div>
          )}

          {tab === "netbanking" && (
            <div className="grid grid-cols-2 gap-2">
              {["HDFC Bank", "ICICI Bank", "SBI", "Axis Bank"].map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBank(b)}
                  className={`rounded border px-3 py-2.5 text-left text-[13px] font-medium transition ${bank === b ? "border-[#2b84ea] bg-sky-50 text-[#0d1f3c]" : "border-line hover:border-ink/40"}`}
                >
                  {b}
                </button>
              ))}
            </div>
          )}

          {tab === "wallet" && (
            <div className="grid grid-cols-2 gap-2 text-[13px]">
              {["Amazon Pay", "PhonePe Wallet", "Mobikwik", "PayZapp"].map((w) => (
                <div key={w} className="rounded border border-line bg-[#fafbfc] px-3 py-2.5 font-medium">{w}</div>
              ))}
            </div>
          )}

          {err && <p role="alert" className="text-[13px] text-danger">{err}</p>}

          <button
            type="button"
            disabled={busy}
            onClick={simulatePay}
            className="flex h-12 w-full items-center justify-center gap-2 rounded bg-[#2b84ea] px-4 text-[14.5px] font-semibold text-white transition hover:bg-[#1f6fd0] disabled:opacity-60"
          >
            <Lock size={15} /> {busy ? "Processing…" : `Pay ${inr(payload.amount)} (Simulate Success)`}
          </button>

          <div className="flex items-center justify-between pt-1 text-[12px] text-muted">
            <span className="flex items-center gap-1"><ShieldCheck size={14} className="text-success" /> Secured by Razorpay Flow</span>
            <button type="button" disabled={busy} onClick={simulateFailure} className="underline hover:text-danger">
              Simulate failure
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
