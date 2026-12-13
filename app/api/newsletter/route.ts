import { NextResponse } from "next/server";
import { z } from "zod";
import { isConfigured } from "@/lib/env";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function POST(req: Request) {
  const parsed = z.object({ email: z.string().trim().toLowerCase().email() }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email" }, { status: 400 });
  if (!isConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Newsletter signup will go live once database keys are configured." }, { status: 503 });
  }
  await supabaseAdmin().from("newsletter_subscribers").upsert({ email: parsed.data.email }, { onConflict: "email", ignoreDuplicates: true });
  return NextResponse.json({ ok: true });
}
