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
  const [info, setInfo] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setInfo("");

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      setBusy(false);
      setErr("Sign-in will activate as soon as Supabase Auth keys are added.");
      return;
    }

    const sb = supabaseBrowser();

    if (mode === "signin") {
      const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
      if (error) {
        setBusy(false);
        const m = error.message.toLowerCase();
        setErr(
          m.includes("invalid login")
            ? "Incorrect email or password. Please check and try again."
            : m.includes("not confirmed")
              ? "Your email is not confirmed yet. In Supabase → Authentication → Users, confirm this user (or turn off 'Confirm email' under Email Provider)."
              : error.message,
        );
        return;
      }
      window.location.assign(next);
      return;
    }

    if (password.length < 6) {
      setBusy(false);
      setErr("Password must be at least 6 characters.");
      return;
    }

    const { data, error } = await sb.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: name.trim() ? { full_name: name.trim() } : undefined,
        emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });

    if (error) {
      setBusy(false);
      setErr(
        error.message.toLowerCase().includes("rate limit")
          ? "Too many verification emails sent right now. Please try again in a few minutes."
          : error.message,
      );
      return;
    }

    if (data.session) {
      window.location.assign(next);
    } else {
      setBusy(false);
      setInfo(`Account created for ${email.trim()}. Check your inbox to confirm your email, then sign in.`);
      setMode("signin");
    }
  }

  return (
    <div className="mt-8">
      <div role="tablist" aria-label="Account access" className="grid grid-cols-2 border border-line bg-shell/60 p-1">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signin"}
          onClick={() => { setMode("signin"); setErr(""); setInfo(""); }}
          className={`h-10 text-[14px] font-semibold transition ${mode === "signin" ? "bg-paper text-ink shadow-xs" : "text-muted hover:text-ink"}`}
        >
          Sign in
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signup"}
          onClick={() => { setMode("signup"); setErr(""); setInfo(""); }}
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
        {info && <p role="status" className="border border-line bg-shell/60 p-3 text-[14px] text-ink">{info}</p>}
        <button disabled={busy} className="btn-dark w-full">
          {busy ? (mode === "signin" ? "Signing in…" : "Creating account…") : mode === "signin" ? "Sign in" : "Create account"}
        </button>
      </form>
    </div>
  );
}
