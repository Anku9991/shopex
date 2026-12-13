import type { Metadata } from "next";
import { Checkout } from "@/components/checkout/Checkout";
import { getProfile } from "@/lib/auth";
import { isConfigured } from "@/lib/env";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const profile = isConfigured() ? await getProfile().catch(() => null) : null;
  return (
    <div className="container-x pt-10">
      <h1 className="mb-8 text-[clamp(34px,4.5vw,52px)]">Checkout</h1>
      <Checkout
        prefill={{ name: profile?.full_name ?? "", email: profile?.email ?? "", phone: profile?.phone?.replace(/^\+?91/, "") ?? "" }}
        walletBalance={profile?.wallet_balance ?? 0}
        signedIn={Boolean(profile)}
      />
    </div>
  );
}
