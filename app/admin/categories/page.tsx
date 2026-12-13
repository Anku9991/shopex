import { supabaseServer } from "@/lib/supabase/server";
import { PageTitle } from "@/components/admin/ui";
import { CategoryForm } from "@/components/admin/CategoryForm";
import type { Category } from "@/lib/types";

export const metadata = { title: "Categories" };
export default async function Categories() {
  const { data } = await (await supabaseServer()).from("categories").select("*").order("sort_order");
  const list = (data ?? []) as Category[];
  return (
    <>
      <PageTitle title="Categories" sub="Shown in the menu, home page and footer in this order" />
      <div className="grid gap-4 lg:grid-cols-2">
        {list.map((c) => <CategoryForm key={c.id} c={c} />)}
        <CategoryForm />
      </div>
    </>
  );
}
