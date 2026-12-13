"use client";
import { useState } from "react";

export function Newsletter() {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setState("busy");
    const email = new FormData(e.currentTarget).get("email");
    const r = await fetch("/api/newsletter", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email }) }).catch(() => null);
    if (r?.ok) { setState("done"); setMsg("You’re in. Watch your inbox."); } else { setState("error"); setMsg("That didn’t work — check the email and try again."); }
  }
  return (
    <form onSubmit={submit} className="w-full">
      <div className="flex gap-2">
        <input name="email" type="email" required placeholder="Email address" aria-label="Email address" className="h-12 min-w-0 flex-1 rounded-[3px] border border-white/20 bg-white/5 px-4 text-white outline-none placeholder:text-white/50 focus:border-gold-bright" />
        <button disabled={state === "busy"} className="btn-gold shrink-0">{state === "busy" ? "Joining…" : "Join"}</button>
      </div>
      {msg && <p className={`mt-2 text-sm ${state === "done" ? "text-gold-bright" : "text-[#f3a3ad]"}`} role="status">{msg}</p>}
    </form>
  );
}
