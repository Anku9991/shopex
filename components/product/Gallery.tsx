"use client";
import { useEffect, useState } from "react";
import { Maximize2, X } from "lucide-react";
import { ProductImage } from "@/components/ProductImage";

export function Gallery({ images, name }: { images: string[]; name: string }) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(false);
  const list = images.length ? images : [null];

  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setZoom(false); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [zoom]);

  return (
    <>
      <div className="grid gap-3 md:grid-cols-[76px_1fr]">
        {list.length > 1 && (
          <div className="order-2 flex gap-2 overflow-x-auto md:order-1 md:flex-col">
            {list.map((src, n) => (
              <button key={n} type="button" onClick={() => setI(n)} aria-label={`Photo ${n + 1}`} aria-current={n === i}
                className={`relative aspect-[4/5] w-[68px] shrink-0 overflow-hidden bg-shell ring-offset-2 transition md:w-full ${n === i ? "ring-1 ring-ink" : "opacity-70 hover:opacity-100"}`}>
                <ProductImage src={src} alt="" sizes="76px" />
              </button>
            ))}
          </div>
        )}
        <div className={`group relative order-1 aspect-[4/5] overflow-hidden bg-shell md:order-2 ${list.length > 1 ? "" : "md:col-span-2"}`}>
          <ProductImage src={list[i]} alt={name} sizes="(max-width:1024px) 100vw, 55vw" priority className="transition-transform duration-700 ease-out-soft group-hover:scale-[1.02]" />
          {list[i] && (
            <button
              type="button"
              onClick={() => setZoom(true)}
              aria-label="Zoom product photo"
              className="absolute bottom-4 right-4 grid size-10 place-items-center rounded-full bg-paper/90 text-ink shadow-sm backdrop-blur transition hover:bg-paper md:opacity-0 md:group-hover:opacity-100"
            >
              <Maximize2 size={16} strokeWidth={1.6} />
            </button>
          )}
        </div>
      </div>

      {zoom && list[i] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${name} enlarged view`}
          onClick={() => setZoom(false)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/85 p-4 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => setZoom(false)}
            aria-label="Close zoom"
            className="absolute right-5 top-5 grid size-11 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
          >
            <X size={20} />
          </button>
          <div onClick={(e) => e.stopPropagation()} className="relative aspect-[4/5] max-h-[88vh] w-full max-w-[720px] overflow-hidden bg-shell shadow-2xl">
            <ProductImage src={list[i]} alt={name} sizes="(max-width:768px) 100vw, 720px" />
          </div>
        </div>
      )}
    </>
  );
}
