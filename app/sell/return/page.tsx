import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { getStripe } from "@/lib/stripe";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { syncSellerAccount } from "@/lib/payments";

export default function SellReturnPage({ searchParams }: PageProps<"/sell/return">) {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-10">
      <div className="rounded-lg bg-white p-6 shadow-sm">
        <Suspense fallback={<p className="text-sm text-zinc-500">Checking your Stripe account…</p>}>
          <OnboardingStatus searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function OnboardingStatus({ searchParams }: { searchParams: PageProps<"/sell/return">["searchParams"] }) {
  // Calls Stripe (which reads the clock) and writes to the database: only ever run
  // for a real request, never while prerendering or prefetching.
  await connection();
  const sp = await searchParams;
  const accountId = typeof sp.account === "string" ? sp.account : "";
  const stripe = getStripe();
  const admin = getSupabaseAdmin();
  if (!stripe || !admin || !/^acct_[A-Za-z0-9]+$/.test(accountId)) return <Unknown />;

  const { data: seller } = await admin
    .from("sellers")
    .select("email")
    .eq("stripe_account_id", accountId)
    .maybeSingle();
  if (!seller) return <Unknown />;

  const account = await stripe.accounts.retrieve(accountId);
  await syncSellerAccount(account);

  const { count } = await admin
    .from("listings")
    .select("id", { count: "exact", head: true })
    .ilike("email", seller.email);

  if (account.charges_enabled) {
    return (
      <>
        <p className="text-4xl">🎉</p>
        <h1 className="mt-2 text-2xl font-bold">You&apos;re ready to get paid</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Stripe is set up for <strong>{seller.email}</strong>.{" "}
          {count
            ? `Your ${count} listing${count > 1 ? "s" : ""} now show${count > 1 ? "" : "s"} a Buy Now button.`
            : "Any listing you create with this email will show a Buy Now button."}
        </p>
        <div className="mt-6 flex gap-3">
          <Link href="/create" className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
            Create a listing
          </Link>
          <Link href="/" className="rounded-md bg-zinc-100 px-4 py-2 text-sm font-semibold hover:bg-zinc-200">
            Browse Marketplace
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-bold">Onboarding isn&apos;t finished yet</h1>
      <p className="mt-2 text-sm text-zinc-600">
        {account.details_submitted
          ? "Stripe is still reviewing your details. This usually takes a moment in test mode. Refresh this page shortly."
          : "Stripe still needs some information before you can accept payments."}
      </p>
      <div className="mt-6 flex gap-3">
        {/* Route handler that redirects to Stripe, so a plain anchor is correct here. */}
        <a
          href={`/sell/refresh?account=${encodeURIComponent(accountId)}`}
          className="rounded-md bg-[#635bff] px-4 py-2 text-sm font-semibold text-white hover:bg-[#5249e0]"
        >
          Continue onboarding
        </a>
        <Link href="/" className="rounded-md bg-zinc-100 px-4 py-2 text-sm font-semibold hover:bg-zinc-200">
          Back to Marketplace
        </Link>
      </div>
    </>
  );
}

function Unknown() {
  return (
    <>
      <h1 className="text-2xl font-bold">We couldn&apos;t find that Stripe account</h1>
      <Link href="/sell" className="mt-4 inline-block text-blue-600 hover:underline">
        Start again
      </Link>
    </>
  );
}
