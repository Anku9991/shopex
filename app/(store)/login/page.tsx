import type { Metadata } from "next";
import { LoginForm } from "@/components/LoginForm";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; e?: string }> }) {
  const { next, e } = await searchParams;
  const safeNext = next?.startsWith("/") && !next.startsWith("//") ? next : "/account";
  return (
    <div className="container-x grid max-w-md place-items-center pb-10 pt-14 md:pt-16">
      <div className="w-full">
        <h1 className="text-[clamp(36px,5vw,52px)]">Welcome to Shopex</h1>
        <p className="mt-3 text-muted">Continue with Google, or sign in with your email and password.</p>
        {e && <p role="alert" className="mt-4 text-[14px] text-danger">That sign-in link expired. Please sign in with your email and password.</p>}
        <LoginForm next={safeNext} />
      </div>
    </div>
  );
}
