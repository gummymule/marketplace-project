import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { getStripe } from "@/lib/stripe";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { recordPaidCheckout } from "@/lib/payments";

export const metadata: Metadata = { title: "Order confirmed" };

export default function OrderSuccessPage({ searchParams }: PageProps<"/orders/success">) {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-10">
      <div className="rounded-lg bg-white p-6 shadow-sm">
        <Suspense fallback={<p className="text-sm text-zinc-500">Confirming your payment…</p>}>
          <OrderConfirmation searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function OrderConfirmation({ searchParams }: { searchParams: PageProps<"/orders/success">["searchParams"] }) {
  // Calls Stripe (which reads the clock) and writes to the database: only ever run
  // for a real request, never while prerendering or prefetching.
  await connection();
  const sp = await searchParams;
  const sessionId = typeof sp.session_id === "string" ? sp.session_id : "";
  const accountId = typeof sp.account === "string" ? sp.account : "";
  const stripe = getStripe();
  const admin = getSupabaseAdmin();

  if (!stripe || !admin || !/^cs_[A-Za-z0-9_]+$/.test(sessionId) || !/^acct_[A-Za-z0-9]+$/.test(accountId)) {
    return <NotFound />;
  }

  let session;
  try {
    session = await stripe.checkout.sessions.retrieve(sessionId, {}, { stripeContext: accountId });
  } catch {
    return <NotFound />;
  }

  if (session.payment_status !== "paid") {
    return (
      <>
        <h1 className="text-2xl font-bold">Payment not completed</h1>
        <p className="mt-2 text-sm text-zinc-600">We haven&apos;t received this payment. You have not been charged.</p>
        <Link href="/" className="mt-4 inline-block text-blue-600 hover:underline">Back to Marketplace</Link>
      </>
    );
  }

  // The webhook is the source of truth; this makes the page correct even if it hasn't arrived yet.
  let result: Awaited<ReturnType<typeof recordPaidCheckout>> | null = null;
  try {
    result = await recordPaidCheckout(session, accountId);
  } catch (err) {
    // The payment succeeded and the webhook will save the order, so keep the buyer's page working.
    console.error("Recording order from success page failed", err);
  }
  if (result && !result.ok) return <NotFound />;
  const listingId = result?.listingId ?? session.metadata?.listing_id ?? "";

  const [{ data: listing }, { data: order }] = await Promise.all([
    admin.from("listings").select("id, title, image_url").eq("id", listingId).maybeSingle(),
    admin.from("orders").select("id, created_at").eq("stripe_session_id", session.id).maybeSingle(),
  ]);

  const total = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: (session.currency ?? "usd").toUpperCase(),
  }).format((session.amount_total ?? 0) / 100);

  return (
    <>
      <p className="text-4xl">✅</p>
      <h1 className="mt-2 text-2xl font-bold">Thanks for your purchase!</h1>
      <p className="mt-2 text-sm text-zinc-600">
        Your payment was successful
        {session.customer_details?.email ? `. A receipt goes to ${session.customer_details.email}` : ""}.
      </p>

      {listing && (
        <div className="mt-6 flex items-center gap-4 rounded-lg border border-zinc-200 p-3">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-md bg-zinc-100">
            <Image src={listing.image_url} alt={listing.title} fill sizes="80px" className="object-cover" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-semibold">{listing.title}</p>
            <p className="text-sm text-zinc-600">Paid {total}</p>
          </div>
        </div>
      )}

      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        {order && (
          <>
            <dt className="text-zinc-500">Order</dt>
            <dd className="truncate font-mono text-xs leading-5">{order.id}</dd>
          </>
        )}
        <dt className="text-zinc-500">Payment</dt>
        <dd className="truncate font-mono text-xs leading-5">{session.id}</dd>
      </dl>

      <p className="mt-4 text-sm text-zinc-600">Message the seller from the listing page to arrange pickup or delivery.</p>

      <div className="mt-6 flex gap-3">
        {listing && (
          <Link href={`/listings/${listing.id}`} className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
            View listing
          </Link>
        )}
        <Link href="/" className="rounded-md bg-zinc-100 px-4 py-2 text-sm font-semibold hover:bg-zinc-200">
          Keep shopping
        </Link>
      </div>
    </>
  );
}

function NotFound() {
  return (
    <>
      <h1 className="text-2xl font-bold">Order not found</h1>
      <p className="mt-2 text-sm text-zinc-600">We couldn&apos;t find this payment.</p>
      <Link href="/" className="mt-4 inline-block text-blue-600 hover:underline">Back to Marketplace</Link>
    </>
  );
}
