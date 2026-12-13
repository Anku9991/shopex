import { NextResponse } from "next/server";
import { isConfigured } from "@/lib/env";
import { DEMO_PRODUCTS } from "@/lib/demo-catalog";
import { supabasePublic } from "@/lib/supabase/public";

export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("ids") ?? "").split(",").filter((s) => /^[0-9a-f-]{36}$/i.test(s)).slice(0, 60);
  if (!ids.length) return NextResponse.json([]);
  if (!isConfigured()) {
    return NextResponse.json(DEMO_PRODUCTS.filter((p) => ids.includes(p.id)));
  }
  const { data, error } = await supabasePublic().from("products").select("*, category:categories(slug,name)").in("id", ids).eq("is_active", true);
  if (error) return NextResponse.json(DEMO_PRODUCTS.filter((p) => ids.includes(p.id)));
  return NextResponse.json(data ?? []);
}
