"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [email, setEmail] = useState(""); const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");

  async function send(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      setBusy(false);
      setErr("Email sign-in will activate as soon as Supabase Auth keys are added.");
      return;
    }
    const { error } = await supabaseBrowser().auth.signInWithOtp({ email, options: { emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` } });
    setBusy(false);
    if (error) setErr(error.message); else setStep("code");
  }
  async function verify(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const { error } = await supabaseBrowser().auth.verifyOtp({ email, token: code, type: "email" });
    setBusy(false);
    if (error) setErr("That code didn’t work. Check it or request a new one."); else { router.replace(next); router.refresh(); }
  }

  return step === "email" ? (
    <form onSubmit={send} className="mt-8 space-y-4">
      <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" /></div>
      {err && <p role="alert" className="text-[14px] text-danger">{err}</p>}
      <button disabled={busy} className="btn-dark w-full">{busy ? "Sending…" : "Email me a code"}</button>
    </form>
  ) : (
    <form onSubmit={verify} className="mt-8 space-y-4">
      <p className="text-[15px]">Code sent to <b>{email}</b>. You can also tap the link in the email.</p>
      <div><label className="label" htmlFor="code">6-digit code</label><input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className="field text-center text-xl tracking-[0.5em]" /></div>
      {err && <p role="alert" className="text-[14px] text-danger">{err}</p>}
      <button disabled={busy || code.length !== 6} className="btn-dark w-full">{busy ? "Checking…" : "Sign in"}</button>
      <button type="button" onClick={() => setStep("email")} className="w-full text-[14px] text-muted underline">Use a different email</button>
    </form>
  );
}
