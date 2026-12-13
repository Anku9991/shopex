import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { ResetPasswordForm } from "@/components/ResetPasswordForm";

export const metadata: Metadata = { title: "Reset password", robots: { index: false } };

export default async function ResetPasswordPage() {
  const user = await getUser().catch(() => null);
  if (!user) redirect("/login?e=1");
  return (
    <div className="container-x grid max-w-md place-items-center pb-10 pt-14 md:pt-16">
      <div className="w-full">
        <p className="eyebrow">Account security</p>
        <h1 className="mt-2 text-[clamp(34px,5vw,48px)]">Set a new password</h1>
        <p className="mt-3 text-muted">Choose a new password for <b>{user.email}</b>.</p>
        <ResetPasswordForm />
      </div>
    </div>
  );
}
