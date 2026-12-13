import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import type { EmailOtpType } from "@supabase/supabase-js";
import { isConfigured } from "@/lib/env";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";

const CERTS_URL = "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
let certCache: { certs: Record<string, string>; expiresAt: number } | null = null;

async function getGoogleCerts(): Promise<Record<string, string>> {
  if (certCache && Date.now() < certCache.expiresAt) return certCache.certs;
  const res = await fetch(CERTS_URL, { cache: "no-store" });
  if (!res.ok) throw new Error("Could not fetch Firebase signing keys");
  const cc = res.headers.get("cache-control") ?? "";
  const maxAge = Number(cc.match(/max-age=(\d+)/)?.[1] ?? 3600);
  const certs = (await res.json()) as Record<string, string>;
  certCache = { certs, expiresAt: Date.now() + maxAge * 1000 };
  return certs;
}

type FirebaseClaims = {
  aud: string;
  iss: string;
  sub: string;
  exp: number;
  iat: number;
  auth_time?: number;
  email?: string;
  email_verified?: boolean;
  name?: string;
};

async function verifyFirebaseIdToken(idToken: string, projectId: string): Promise<FirebaseClaims> {
  const parts = idToken.split(".");
  if (parts.length !== 3) throw new Error("Invalid token format");
  const [hB64, pB64, sB64] = parts;
  const header = JSON.parse(Buffer.from(hB64, "base64url").toString("utf8")) as { alg?: string; kid?: string };
  if (header.alg !== "RS256" || !header.kid) throw new Error("Unsupported token header");

  const certs = await getGoogleCerts();
  const pem = certs[header.kid];
  if (!pem) throw new Error("Unknown signing key");

  const valid = crypto.createVerify("RSA-SHA256").update(`${hB64}.${pB64}`).verify(pem, Buffer.from(sB64, "base64url"));
  if (!valid) throw new Error("Invalid token signature");

  const claims = JSON.parse(Buffer.from(pB64, "base64url").toString("utf8")) as FirebaseClaims;
  const now = Math.floor(Date.now() / 1000);
  if (claims.aud !== projectId) throw new Error("Token project mismatch");
  if (claims.iss !== `https://securetoken.google.com/${projectId}`) throw new Error("Invalid token issuer");
  if (!claims.sub || claims.sub.length > 128) throw new Error("Invalid subject");
  if (claims.exp <= now) throw new Error("Token expired");
  if (claims.iat > now + 300) throw new Error("Token issued in future");
  if (claims.auth_time && claims.auth_time > now + 300) throw new Error("Invalid auth time");
  if (!claims.email || !claims.email_verified) throw new Error("Google email must be verified");
  return claims;
}

export async function POST(req: Request) {
  const parsed = z.object({ idToken: z.string().min(20) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid token" }, { status: 400 });

  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "";
  if (!projectId) {
    return NextResponse.json({ error: "Firebase Google Sign-In is not configured on this server yet." }, { status: 503 });
  }
  if (!isConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Supabase service keys are not configured." }, { status: 503 });
  }

  let claims: FirebaseClaims;
  try {
    claims = await verifyFirebaseIdToken(parsed.data.idToken, projectId);
  } catch (e) {
    console.error("[auth/firebase] verify", e);
    return NextResponse.json({ error: "Google sign-in could not be verified." }, { status: 401 });
  }

  const email = claims.email!.trim().toLowerCase();
  const admin = supabaseAdmin();

  let linkRes = await admin.auth.admin.generateLink({ type: "magiclink", email });
  if (linkRes.error || !linkRes.data?.properties?.hashed_token) {
    const created = await admin.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: claims.name ? { full_name: claims.name } : undefined,
    });
    if (created.error && !created.error.message.toLowerCase().includes("already")) {
      return NextResponse.json({ error: created.error.message }, { status: 500 });
    }
    linkRes = await admin.auth.admin.generateLink({ type: "magiclink", email });
  }

  const hashedToken = linkRes.data?.properties?.hashed_token;
  if (!hashedToken) {
    return NextResponse.json({ error: "Could not start user session." }, { status: 500 });
  }

  const sb = await supabaseServer();
  const { error: otpErr } = await sb.auth.verifyOtp({
    token_hash: hashedToken,
    type: "magiclink" as EmailOtpType,
  });

  if (otpErr) {
    console.error("[auth/firebase] session", otpErr);
    return NextResponse.json({ error: "Could not establish session." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
