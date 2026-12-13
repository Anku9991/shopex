"use client";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { isFirebaseConfigured, signInWithGoogleFirebase } from "@/lib/firebase";

export function LoginForm({ next }: { next: string }) {
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [err, setErr] = useState("");
  const [info, setInfo] = useState("");

  async function googleLogin() {
    setErr("");
    setInfo("");
    if (!isFirebaseConfigured()) {
      setErr("Google Sign-In is ready — add NEXT_PUBLIC_FIREBASE_API_KEY, AUTH_DOMAIN, and PROJECT_ID in Vercel Environment Variables to activate.");
      return;
    }
    setGoogleBusy(true);
    try {
      const { idToken } = await signInWithGoogleFirebase();
      const res = await fetch("/api/auth/firebase", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setErr(data?.error ?? "Google sign-in failed. Please try again.");
        setGoogleBusy(false);
        return;
      }
      window.location.assign(next);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      if (msg.includes("popup-closed-by-user") || msg.includes("cancelled-popup-request")) {
        setErr("Google sign-in was cancelled.");
      } else if (msg === "FIREBASE_NOT_CONFIGURED") {
        setErr("Google Sign-In is not configured yet.");
      } else {
        setErr("Could not sign in with Google. Please try again or use email & password.");
      }
      setGoogleBusy(false);
    }
  }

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
    const cleanEmail = email.trim().toLowerCase();

    if (mode === "forgot") {
      const { error } = await sb.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent("/account/reset-password")}`,
      });
      setBusy(false);
      if (error) {
        setErr(
          error.message.toLowerCase().includes("rate limit")
            ? "Too many reset emails sent right now. Please wait a few minutes and try again."
            : error.message,
        );
        return;
      }
      setInfo(`Password reset link sent to ${cleanEmail}. Check your inbox (and spam folder).`);
      return;
    }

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
      <button
        type="button"
        disabled={googleBusy || busy}
        onClick={googleLogin}
        className="btn w-full border border-line bg-white text-ink shadow-2xs hover:border-ink hover:bg-shell/40"
      >
        <GoogleIcon />
        {googleBusy ? "Connecting to Google…" : "Continue with Google"}
      </button>

      <div className="my-6 flex items-center gap-3 text-[12.5px] uppercase tracking-[0.14em] text-muted">
        <span className="h-px flex-1 bg-line" />
        <span>or</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      {mode === "forgot" ? (
        <form onSubmit={submit} className="space-y-4">
          <p className="text-[14.5px] text-muted">Enter your account email and we’ll send you a link to set a new password.</p>
          <div>
            <label className="label" htmlFor="reset_email">Email</label>
            <input
              id="reset_email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field"
            />
          </div>
          {err && <p role="alert" className="text-[14px] text-danger">{err}</p>}
          {info && <p role="status" className="border border-line bg-shell/60 p-3 text-[14px] text-ink">{info}</p>}
          <button disabled={busy} className="btn-dark w-full">{busy ? "Sending…" : "Send reset link"}</button>
          <button
            type="button"
            onClick={() => { setMode("signin"); setErr(""); setInfo(""); }}
            className="w-full text-[14px] text-muted underline"
          >
            Back to sign in
          </button>
        </form>
      ) : (
        <>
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
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label className="label !mb-0" htmlFor="password">Password</label>
                {mode === "signin" && (
                  <button
                    type="button"
                    onClick={() => { setMode("forgot"); setErr(""); setInfo(""); }}
                    className="text-[13px] text-muted underline underline-offset-4 hover:text-ink"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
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
            <button disabled={busy || googleBusy} className="btn-dark w-full">
              {busy ? (mode === "signin" ? "Signing in…" : "Creating account…") : mode === "signin" ? "Sign in" : "Create account"}
            </button>
          </form>
        </>
      )}
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-3l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.9-2.1-6.9-5H1.1v3.1C3.1 21.3 7.2 24 12 24Z" />
      <path fill="#FBBC05" d="M5.1 14.2c-.2-.7-.4-1.4-.4-2.2s.1-1.5.4-2.2V6.7H1.1C.4 8.2 0 10 0 12s.4 3.8 1.1 5.3l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C18 1.2 15.2 0 12 0 7.2 0 3.1 2.7 1.1 6.7l4 3.1c1-2.9 3.7-5 6.9-5Z" />
    </svg>
  );
}
