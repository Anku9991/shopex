import { supabaseServer } from "@/lib/supabase/server";
import { ProductForm } from "@/components/admin/ProductForm";
import { PageTitle } from "@/components/admin/ui";
import type { Category } from "@/lib/types";

export const metadata = { title: "Add product" };
export default async function NewProduct() {
  const { data } = await (await supabaseServer()).from("categories").select("*").order("sort_order");
  return <><PageTitle title="Add product" /><ProductForm categories={(data ?? []) as Category[]} /></>;
}
