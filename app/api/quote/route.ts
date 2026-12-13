import { NextResponse } from "next/server";
import { z } from "zod";
import { isConfigured } from "@/lib/env";
import { demoQuote } from "@/lib/demo-catalog";
import { cartItemsSchema, quote } from "@/lib/pricing";

const body = z.object({ items: cartItemsSchema, coupon: z.string().max(40).nullable().optional(), method: z.enum(["online", "cod", "wallet"]).default("online") });

export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid cart" }, { status: 400 });
  if (!isConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(demoQuote(parsed.data.items, parsed.data.coupon ?? null, parsed.data.method));
  }
  const q = await quote(parsed.data.items, parsed.data.coupon ?? null, parsed.data.method);
  return NextResponse.json(q);
}
