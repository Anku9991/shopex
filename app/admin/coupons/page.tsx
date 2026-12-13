import { supabaseServer } from "@/lib/supabase/server";
import { inr } from "@/lib/money";
import { PageTitle, Td, Th } from "@/components/admin/ui";
import { CouponForm, CouponToggle } from "@/components/admin/Coupons";
import type { Coupon } from "@/lib/types";

export const metadata = { title: "Coupons" };
export default async function Coupons() {
  const { data } = await (await supabaseServer()).from("coupons").select("*").order("created_at", { ascending: false });
  const list = (data ?? []) as Coupon[];
  return (
    <>
      <PageTitle title="Coupons" />
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="card-admin overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead><tr><Th>Code</Th><Th>Discount</Th><Th>Min. order</Th><Th>Used</Th><Th>Expires</Th><Th>Active</Th></tr></thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.code}>
                  <Td><b>{c.code}</b><div className="text-[12px] text-muted">{c.description}</div></Td>
                  <Td>{c.kind === "percent" ? `${c.value}%${c.max_discount ? ` up to ${inr(c.max_discount)}` : ""}` : inr(c.value)}</Td>
                  <Td>{c.min_order ? inr(c.min_order) : "—"}</Td>
                  <Td>{c.used_count}{c.usage_limit ? ` / ${c.usage_limit}` : ""}</Td>
                  <Td>{c.expires_at ? new Date(c.expires_at).toLocaleDateString("en-IN") : "Never"}</Td>
                  <Td><CouponToggle code={c.code} value={c.is_active} /></Td>
                </tr>
              ))}
              {!list.length && <tr><Td className="py-12 text-center text-muted">No coupons yet</Td></tr>}
            </tbody>
          </table>
        </div>
        <CouponForm />
      </div>
    </>
  );
}
