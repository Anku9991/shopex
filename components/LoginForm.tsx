"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"otp" | "password">("otp");
  const [step, setStep] = useState<"email" | "code">("email");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      setBusy(false);
      setErr("Email sign-in will activate as soon as Supabase Auth keys are added.");
      return;
    }
    const { error } = await supabaseBrowser().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    setBusy(false);
    if (error) {
      setErr(
        error.message.toLowerCase().includes("rate limit")
          ? "Too many sign-in emails sent recently. Please wait a few minutes, or sign in with password."
          : error.message,
      );
    } else {
      setStep("code");
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const { error } = await supabaseBrowser().auth.verifyOtp({ email, token: code, type: "email" });
    setBusy(false);
    if (error) setErr("That code didn’t work. Check it, tap the link in your email, or request a new one.");
    else {
      router.replace(next);
      router.refresh();
    }
  }

  async function loginWithPassword(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      setBusy(false);
      setErr("Sign-in will activate as soon as Supabase Auth keys are added.");
      return;
    }
    const { error } = await supabaseBrowser().auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) setErr(error.message);
    else {
      router.replace(next);
      router.refresh();
    }
  }

  if (mode === "password") {
    return (
      <form onSubmit={loginWithPassword} className="mt-8 space-y-4">
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="field" />
        </div>
        {err && <p role="alert" className="text-[14px] text-danger">{err}</p>}
        <button disabled={busy} className="btn-dark w-full">{busy ? "Signing in…" : "Sign in"}</button>
        <button type="button" onClick={() => { setMode("otp"); setErr(""); }} className="w-full text-[14px] text-muted underline">
          Use email link / 6-digit code instead
        </button>
      </form>
    );
  }

  return step === "email" ? (
    <form onSubmit={send} className="mt-8 space-y-4">
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
      </div>
      {err && <p role="alert" className="text-[14px] text-danger">{err}</p>}
      <button disabled={busy} className="btn-dark w-full">{busy ? "Sending…" : "Email me a sign-in link"}</button>
      <button type="button" onClick={() => { setMode("password"); setErr(""); }} className="w-full text-[14px] text-muted underline">
        Sign in with password instead
      </button>
    </form>
  ) : (
    <form onSubmit={verify} className="mt-8 space-y-4">
      <p className="text-[15px]">
        Email sent to <b>{email}</b>. Tap the <b>Sign in</b> link in the email, or enter the 6-digit code if shown.
      </p>
      <div>
        <label className="label" htmlFor="code">6-digit code (optional)</label>
        <input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className="field text-center text-xl tracking-[0.5em]" />
      </div>
      {err && <p role="alert" className="text-[14px] text-danger">{err}</p>}
      <button disabled={busy || code.length !== 6} className="btn-dark w-full">{busy ? "Checking…" : "Verify code"}</button>
      <button type="button" onClick={() => setStep("email")} className="w-full text-[14px] text-muted underline">Use a different email</button>
    </form>
  );
}
