import type { Metadata } from "next";
import { PLATFORM_FEE_PERCENT } from "@/lib/stripe";
import { ConnectForm } from "./ConnectForm";

export const metadata: Metadata = { title: "Get paid with Stripe" };

export default function SellPage() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-10">
      <div className="rounded-lg bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold">Get paid for your listings</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Connect a Stripe account to let buyers pay for your items with <strong>Buy Now</strong>. Enter
          the same email you use on your listings. Every listing with that email becomes purchasable once
          Stripe finishes setting up your account.
        </p>
        <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-zinc-600">
          <li>Payments go straight to your Stripe account.</li>
          <li>The marketplace keeps a {PLATFORM_FEE_PERCENT}% platform fee on each sale.</li>
          <li>
            This is Stripe&apos;s <strong>test mode</strong>: use Stripe&apos;s test data during onboarding, and
            no real money moves.
          </li>
        </ul>
        <div className="mt-6">
          <ConnectForm />
        </div>
      </div>
    </main>
  );
}
