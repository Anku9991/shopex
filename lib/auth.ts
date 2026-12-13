import "server-only";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type UserProfile = {
  id: string;
  full_name: string | null;
  phone: string | null;
  role: string;
  wallet_balance?: number;
  email?: string;
};

export async function getUser() {
  const sb = await supabaseServer();
  const { data } = await sb.auth.getUser();
  return data.user;
}

export async function getProfile(): Promise<UserProfile | null> {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;

  const { data } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (data) return { ...data, email: user.email } as UserProfile;

  // Auto-heal if auth user was created before trigger or profile row is missing
  const fallbackName = (user.user_metadata?.full_name as string | undefined) ?? null;
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const { data: created } = await supabaseAdmin()
      .from("profiles")
      .upsert({ id: user.id, full_name: fallbackName, phone: user.phone ?? null }, { onConflict: "id" })
      .select("*")
      .maybeSingle();
    if (created) return { ...created, email: user.email } as UserProfile;
  }

  return { id: user.id, full_name: fallbackName, phone: user.phone ?? null, role: "customer", email: user.email };
}

/** Use at the top of every admin page and admin server action. */
export async function requireAdmin() {
  const profile = await getProfile();
  if (!profile) redirect("/login?next=/admin");
  if (profile.role !== "admin" && profile.role !== "staff") redirect("/account?admin_denied=1");
  return profile;
}
