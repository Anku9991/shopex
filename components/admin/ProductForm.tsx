"use client";
import Image from "next/image";
import { useActionState, useState } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, Trash2, X } from "lucide-react";
import { saveProduct, deleteProduct, type ActionState } from "@/app/admin/actions";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Category, Product } from "@/lib/types";

const MAX_MB = 5;

export function ProductForm({ categories, product: p }: { categories: Category[]; product?: Product }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveProduct, null);
  const [images, setImages] = useState<string[]>(p?.images ?? []);
  const [details, setDetails] = useState(p?.details?.length ? p.details : [{ label: "", value: "" }]);
  const [uploading, setUploading] = useState(0);
  const [upErr, setUpErr] = useState("");

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setUpErr("");
    const sb = supabaseBrowser();
    for (const f of Array.from(files)) {
      if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { setUpErr("Use JPG, PNG or WebP photos."); continue; }
      if (f.size > MAX_MB * 1024 * 1024) { setUpErr(`Each photo must be under ${MAX_MB} MB.`); continue; }
      setUploading((n) => n + 1);
      const path = `products/${crypto.randomUUID()}.${f.type.split("/")[1]}`;
      const { error } = await sb.storage.from("product-images").upload(path, f, { cacheControl: "31536000", contentType: f.type });
      setUploading((n) => n - 1);
      if (error) { setUpErr(error.message); continue; }
      setImages((x) => [...x, sb.storage.from("product-images").getPublicUrl(path).data.publicUrl]);
    }
  }
  const move = (i: number, d: number) => setImages((x) => { const y = [...x]; [y[i], y[i + d]] = [y[i + d], y[i]]; return y; });

  const rupees = (paise?: number) => (paise ? String(paise / 100) : "");
  const L = ({ children, htmlFor }: { children: React.ReactNode; htmlFor: string }) => <label htmlFor={htmlFor} className="label">{children}</label>;

  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[1fr_360px]">
      <input type="hidden" name="id" value={p?.id ?? ""} />
      <input type="hidden" name="images" value={JSON.stringify(images)} />
      <input type="hidden" name="details" value={JSON.stringify(details)} />

      <div className="space-y-6">
        <section className="card-admin space-y-4 p-6">
          <div><L htmlFor="name">Product name</L><input id="name" name="name" required defaultValue={p?.name} className="field" /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><L htmlFor="brand">Brand</L><input id="brand" name="brand" defaultValue={p?.brand ?? ""} className="field" /></div>
            <div><L htmlFor="slug">URL slug</L><input id="slug" name="slug" defaultValue={p?.slug} placeholder="Made from the name if empty" className="field" /></div>
          </div>
          <div><L htmlFor="description">Description</L><textarea id="description" name="description" rows={6} defaultValue={p?.description} className="field !h-auto py-3" /></div>
        </section>

        <section className="card-admin p-6">
          <div className="mb-4 flex items-center justify-between"><h2 className="font-sans text-[15px] font-semibold">Photos</h2><span className="text-[13px] text-muted">First photo is the cover. 4:5 portrait works best.</span></div>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5">
            {images.map((src, i) => (
              <div key={src} className="group relative aspect-[4/5] overflow-hidden rounded bg-shell">
                <Image src={src} alt="" fill sizes="160px" className="object-cover" />
                {i === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-ink px-1.5 py-0.5 text-[11px] text-white">Cover</span>}
                <div className="absolute inset-x-0 bottom-0 flex justify-between bg-ink/70 p-1 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
                  <button type="button" aria-label="Move left" disabled={i === 0} onClick={() => move(i, -1)} className="grid size-8 place-items-center text-white disabled:opacity-30"><ArrowLeft size={15} /></button>
                  <button type="button" aria-label="Remove photo" onClick={() => setImages((x) => x.filter((s) => s !== src))} className="grid size-8 place-items-center text-white"><X size={15} /></button>
                  <button type="button" aria-label="Move right" disabled={i === images.length - 1} onClick={() => move(i, 1)} className="grid size-8 place-items-center text-white disabled:opacity-30"><ArrowRight size={15} /></button>
                </div>
              </div>
            ))}
            <label className="flex aspect-[4/5] cursor-pointer flex-col items-center justify-center gap-2 rounded border border-dashed border-ink/30 text-[13px] text-muted hover:border-ink hover:text-ink">
              <ImagePlus size={22} strokeWidth={1.4} />{uploading ? `Uploading ${uploading}…` : "Add photos"}
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
            </label>
          </div>
          {upErr && <p className="mt-3 text-[13px] text-danger">{upErr}</p>}
        </section>

        <section className="card-admin p-6">
          <h2 className="mb-4 font-sans text-[15px] font-semibold">Details</h2>
          <div className="space-y-2">
            {details.map((d, i) => (
              <div key={i} className="flex gap-2">
                <input aria-label="Label" placeholder="e.g. Fabric" value={d.label} onChange={(e) => setDetails(details.map((x, j) => j === i ? { ...x, label: e.target.value } : x))} className="field !h-11 max-w-[200px]" />
                <input aria-label="Value" placeholder="e.g. Pure silk" value={d.value} onChange={(e) => setDetails(details.map((x, j) => j === i ? { ...x, value: e.target.value } : x))} className="field !h-11" />
                <button type="button" aria-label="Remove row" onClick={() => setDetails(details.filter((_, j) => j !== i))} className="grid size-11 shrink-0 place-items-center text-muted hover:text-danger"><X size={16} /></button>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => setDetails([...details, { label: "", value: "" }])} className="mt-3 text-[14px] font-medium underline underline-offset-4">Add a row</button>
        </section>
      </div>

      <div className="space-y-6">
        <section className="card-admin space-y-4 p-6">
          <label className="flex items-center justify-between text-[14.5px] font-medium">Show in store<input type="checkbox" name="is_active" defaultChecked={p?.is_active ?? true} className="size-5 accent-[#22121a]" /></label>
          <label className="flex items-center justify-between text-[14.5px] font-medium">Feature on home page<input type="checkbox" name="is_featured" defaultChecked={p?.is_featured} className="size-5 accent-[#22121a]" /></label>
          <div><L htmlFor="category_id">Category</L>
            <select id="category_id" name="category_id" required defaultValue={p?.category_id ?? ""} className="field"><option value="" disabled>Choose…</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          </div>
          <div><L htmlFor="badge">Badge</L><input id="badge" name="badge" defaultValue={p?.badge ?? ""} placeholder="Bestseller, New…" className="field" /></div>
        </section>

        <section className="card-admin space-y-4 p-6">
          <div className="grid grid-cols-2 gap-3">
            <div><L htmlFor="price">Selling price (₹)</L><input id="price" name="price" type="number" step="0.01" min="1" required defaultValue={rupees(p?.price)} className="field" /></div>
            <div><L htmlFor="mrp">MRP (₹)</L><input id="mrp" name="mrp" type="number" step="0.01" min="1" required defaultValue={rupees(p?.mrp)} className="field" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><L htmlFor="sku">SKU</L><input id="sku" name="sku" defaultValue={p?.sku ?? ""} className="field" /></div>
            {p ? (
              <div><span className="label">Stock</span><div className="field flex items-center bg-shell">{p.stock}</div></div>
            ) : (
              <div><L htmlFor="stock">Opening stock</L><input id="stock" name="stock" type="number" min="0" defaultValue="0" className="field" /></div>
            )}
          </div>
          <div><L htmlFor="low">Low-stock alert at</L><input id="low" name="low_stock_threshold" type="number" min="0" defaultValue={p?.low_stock_threshold ?? 5} className="field" /></div>
          {p && <p className="text-[12.5px] text-muted">Change stock from Inventory so every change is logged.</p>}
        </section>

        <section className="card-admin space-y-4 p-6">
          <div><L htmlFor="option_label">Option name</L><input id="option_label" name="option_label" defaultValue={p?.option_label ?? ""} placeholder="Size, Shade, Colour…" className="field" /></div>
          <div><L htmlFor="options">Choices, separated by commas</L><input id="options" name="options" defaultValue={p?.options?.join(", ")} placeholder="S, M, L, XL" className="field" /></div>
        </section>

        <div className="sticky bottom-4 z-20 space-y-3 rounded-md border border-line bg-white p-4 shadow-lg">
          {state?.error && <p role="alert" className="text-[14px] text-danger">{state.error}</p>}
          {state?.ok && <p role="status" className="text-[14px] text-success">{state.message}</p>}
          <button disabled={pending || uploading > 0} className="btn-dark w-full">{pending ? "Saving…" : p ? "Save changes" : "Create product"}</button>
          {p && (
            <button type="button" onClick={() => { if (window.confirm("Delete this product? If it has orders it will be hidden instead.")) deleteProduct(p.id); }}
              className="flex w-full items-center justify-center gap-2 py-2 text-[13.5px] text-danger hover:underline"><Trash2 size={14} /> Delete product</button>
          )}
        </div>
      </div>
    </form>
  );
}
