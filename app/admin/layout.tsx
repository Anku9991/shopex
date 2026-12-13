import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { AdminNav } from "@/components/admin/AdminNav";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Shopex Admin" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = await requireAdmin();
  return (
    <div className="min-h-screen bg-[#faf7f5] lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="bg-ink text-[#e8d6db] lg:sticky lg:top-0 lg:h-screen">
        <div className="flex items-center justify-between px-5 py-4 lg:block lg:px-6 lg:py-7">
          <Link href="/admin" className="font-script text-[42px] leading-none text-gold-bright">Shopex</Link>
          <p className="hidden text-[12px] uppercase tracking-[0.14em] text-[#a88f97] lg:mt-1 lg:block">Admin</p>
          <Link href="/" className="text-[13px] underline lg:hidden">View store</Link>
        </div>
        <AdminNav />
        <div className="hidden px-6 py-6 text-[13px] text-[#a88f97] lg:absolute lg:bottom-0 lg:block">
          <p className="truncate">{me.email}</p>
          <Link href="/" className="mt-2 inline-block underline hover:text-white">View store →</Link>
        </div>
      </aside>
      <main className="min-w-0 p-5 md:p-8 lg:p-10">{children}</main>
    </div>
  );
}
