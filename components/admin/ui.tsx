import type { OrderStatus } from "@/lib/types";
import { STATUS_LABEL } from "@/lib/orderView";

export const PageTitle = ({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) => (
  <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
    <div><h1 className="text-[34px]">{title}</h1>{sub && <p className="mt-1 text-[14.5px] text-muted">{sub}</p>}</div>
    {children && <div className="flex flex-wrap gap-2">{children}</div>}
  </div>
);

const tone: Record<string, string> = {
  pending: "bg-amber-100 text-amber-900", confirmed: "bg-sky-100 text-sky-900", packed: "bg-indigo-100 text-indigo-900",
  shipped: "bg-violet-100 text-violet-900", delivered: "bg-emerald-100 text-emerald-900", cancelled: "bg-stone-200 text-stone-700",
  returned: "bg-rose-100 text-rose-900", paid: "bg-emerald-100 text-emerald-900", failed: "bg-rose-100 text-rose-900", refunded: "bg-stone-200 text-stone-700",
};
export const StatusPill = ({ s }: { s: OrderStatus | string }) => (
  <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${tone[s] ?? "bg-stone-100"}`}>{STATUS_LABEL[s as OrderStatus] ?? s[0].toUpperCase() + s.slice(1)}</span>
);

export const Th = ({ children, className = "" }: { children?: React.ReactNode; className?: string }) =>
  <th className={`border-b border-line px-4 py-3 text-left text-[12px] font-semibold uppercase tracking-wider text-muted ${className}`}>{children}</th>;
export const Td = ({ children, className = "" }: { children?: React.ReactNode; className?: string }) =>
  <td className={`border-b border-line px-4 py-3 align-middle text-[14px] ${className}`}>{children}</td>;
