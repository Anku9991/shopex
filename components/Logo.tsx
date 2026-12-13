import Link from "next/link";

export function Logo({ className = "", href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} aria-label="Shopex home" className={`font-script leading-none text-gold ${className}`}>
      Shopex
    </Link>
  );
}
