"use client";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";

export function LoginForm({ next }: { next: string }) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      setBusy(false);
      setErr("Sign-in will activate as soon as Supabase Auth keys are added.");
      return;
    }

    const sb = supabaseBrowser();
    const cleanEmail = email.trim().toLowerCase();

    if (mode === "signin") {
      const { error } = await sb.auth.signInWithPassword({ email: cleanEmail, password });
      if (error) {
        setBusy(false);
        const m = error.message.toLowerCase();
        setErr(
          m.includes("invalid login")
            ? "Incorrect email or password. Please check and try again."
            : m.includes("not confirmed")
              ? "This account's email isn't confirmed yet. Confirm it in Supabase Authentication → Users (or delete it and create again)."
              : error.message,
        );
        return;
      }
      window.location.assign(next);
      return;
    }

    if (name.trim().length < 2) {
      setBusy(false);
      setErr("Enter your full name.");
      return;
    }
    if (password.length < 6) {
      setBusy(false);
      setErr("Password must be at least 6 characters.");
      return;
    }

    const res = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: name.trim(), email: cleanEmail, password }),
    }).catch(() => null);

    const data = await res?.json().catch(() => null);
    if (!res?.ok) {
      setBusy(false);
      setErr(data?.error ?? "Could not create account. Please try again.");
      return;
    }

    const { error: signInErr } = await sb.auth.signInWithPassword({ email: cleanEmail, password });
    if (signInErr) {
      setBusy(false);
      setErr(signInErr.message);
      return;
    }

    window.location.assign(next);
  }

  return (
    <div className="mt-8">
      <div role="tablist" aria-label="Account access" className="grid grid-cols-2 border border-line bg-shell/60 p-1">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signin"}
          onClick={() => { setMode("signin"); setErr(""); }}
          className={`h-10 text-[14px] font-semibold transition ${mode === "signin" ? "bg-paper text-ink shadow-xs" : "text-muted hover:text-ink"}`}
        >
          Sign in
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signup"}
          onClick={() => { setMode("signup"); setErr(""); }}
          className={`h-10 text-[14px] font-semibold transition ${mode === "signup" ? "bg-paper text-ink shadow-xs" : "text-muted hover:text-ink"}`}
        >
          Create account
        </button>
      </div>

      <form onSubmit={submit} className="mt-6 space-y-4">
        {mode === "signup" && (
          <div>
            <label className="label" htmlFor="full_name">Full name</label>
            <input
              id="full_name"
              type="text"
              required
              autoComplete="name"
              placeholder="Your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="field"
            />
          </div>
        )}
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field"
          />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <div className="relative">
            <input
              id="password"
              type={showPw ? "text" : "password"}
              required
              minLength={6}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              placeholder={mode === "signup" ? "At least 6 characters" : "Enter your password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field pr-12"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              aria-label={showPw ? "Hide password" : "Show password"}
              className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center text-muted hover:text-ink"
            >
              {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
        {err && <p role="alert" className="text-[14px] text-danger">{err}</p>}
        <button disabled={busy} className="btn-dark w-full">
          {busy ? (mode === "signin" ? "Signing in…" : "Creating account…") : mode === "signin" ? "Sign in" : "Create account"}
        </button>
      </form>
    </div>
  );
}
