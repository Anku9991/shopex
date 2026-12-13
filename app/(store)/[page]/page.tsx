import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { POLICIES } from "@/lib/policies";
import { site } from "@/lib/site";

type Props = { params: Promise<{ page: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(POLICIES).map((page) => ({ page }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = POLICIES[(await params).page];
  return p ? { title: p.title, description: p.intro } : {};
}

export default async function PolicyPage({ params }: Props) {
  const { page } = await params;
  const p = POLICIES[page];
  if (!p) notFound();
  return (
    <article className="container-x max-w-3xl pt-14">
      <h1 className="text-[clamp(38px,5vw,60px)]">{p.title}</h1>
      <p className="mt-5 text-[18px] text-ink/80">{p.intro}</p>
      {page === "contact" && (
        <a href={`https://wa.me/${site.whatsapp}`} className="btn-dark mt-8" rel="noopener">Chat on WhatsApp</a>
      )}
      {p.sections.map((s) => (
        <section key={s.h} className="mt-10 border-t border-line pt-8">
          <h2 className="text-2xl">{s.h}</h2>
          {s.p.map((x, i) => <p key={i} className="mt-3 text-[16px] leading-relaxed text-ink/85">{x}</p>)}
        </section>
      ))}
      <p className="mt-12 text-[13px] text-muted">Last updated {new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</p>
    </article>
  );
}
