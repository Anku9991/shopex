import Image from "next/image";

const tints = ["#f6dde1", "#efe3d3", "#e4e1ea", "#f3e6d6", "#e7ece4"];

/** Product photo, or a branded placeholder until a photo is uploaded. */
export function ProductImage({ src, alt, sizes, priority, className = "" }: { src?: string | null; alt: string; sizes: string; priority?: boolean; className?: string }) {
  if (src) return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={`object-cover ${className}`} />;
  const tint = tints[[...alt].reduce((s, c) => s + c.charCodeAt(0), 0) % tints.length];
  return (
    <div className={`absolute inset-0 flex flex-col items-center justify-center ${className}`} style={{ background: tint }} role="img" aria-label={alt}>
      <span className="font-script text-[clamp(56px,9vw,110px)] leading-none text-gold/80">{alt.trim()[0]}</span>
      <span className="mt-2 max-w-[80%] text-center text-[11px] font-semibold uppercase tracking-[0.16em] text-ink/40">Photo coming soon</span>
    </div>
  );
}
