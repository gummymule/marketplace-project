import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSupabase, type Listing } from "@/lib/supabase";
import { formatPrice, formatDate } from "@/lib/format";
import { browseHref } from "@/lib/href";
import { SetupNotice } from "@/components/SetupNotice";
import { MessageSellerForm } from "./MessageSellerForm";
import { BuyNowButton } from "./BuyNowButton";
import { getSellerByEmail } from "@/lib/supabase-admin";
import { MIN_CHARGE_CENTS, PLATFORM_FEE_PERCENT, toCents } from "@/lib/stripe";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function getListing(id: string): Promise<Listing | null> {
  const supabase = getSupabase();
  if (!supabase || !UUID_RE.test(id)) return null;
  const { data } = await supabase.from("listings").select("*").eq("id", id).maybeSingle();
  return (data as Listing | null) ?? null;
}

export async function generateMetadata({ params }: PageProps<"/listings/[id]">) {
  const { id } = await params;
  const listing = await getListing(id);
  return { title: listing?.title ?? "Listing" };
}

export default function ListingPage({ params }: PageProps<"/listings/[id]">) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
      <Suspense fallback={<DetailSkeleton />}>
        <ListingDetail params={params} />
      </Suspense>
    </main>
  );
}

async function ListingDetail({ params }: { params: PageProps<"/listings/[id]">["params"] }) {
  const { id } = await params;
  if (!getSupabase()) return <SetupNotice />;
  const listing = await getListing(id);
  if (!listing) notFound();
  const seller = listing.sold ? null : await getSellerByEmail(listing.email);
  const purchasable =
    !listing.sold && Boolean(seller?.charges_enabled) && toCents(listing.price) >= MIN_CHARGE_CENTS;

  return (
    <>
      <Link href="/" className="mb-4 inline-block text-sm text-blue-600 hover:underline">
        ← Back to Marketplace
      </Link>
      <div className="grid overflow-hidden rounded-lg bg-white shadow-sm lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="relative aspect-square bg-zinc-900 lg:aspect-auto lg:min-h-[560px]">
          <Image
            src={listing.image_url}
            alt={listing.title}
            fill
            priority
            sizes="(min-width: 1024px) 60vw, 100vw"
            className="object-contain"
          />
          {listing.sold && (
            <span className="absolute left-4 top-4 rounded-md bg-red-600 px-3 py-1 text-sm font-bold uppercase tracking-wide text-white">
              Sold
            </span>
          )}
        </div>
        <div className="flex flex-col gap-4 p-6">
          <div>
            <h1 className="text-2xl font-bold">{listing.title}</h1>
            <p className="mt-1 text-xl">
              {listing.sold ? (
                <>
                  <span className="text-zinc-400 line-through">{formatPrice(listing.price)}</span>{" "}
                  <span className="font-semibold text-red-600">Sold</span>
                </>
              ) : (
                formatPrice(listing.price)
              )}
            </p>
            <p className="mt-1 text-sm text-zinc-500">
              Listed on {formatDate(listing.created_at)}
              {listing.location ? ` in ${listing.location}` : ""}
            </p>
          </div>

          <div>
            <h2 className="font-semibold">Details</h2>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="text-zinc-500">Category</dt>
              <dd>
                <Link href={browseHref({ category: listing.category })} className="text-blue-600 hover:underline">
                  {listing.category}
                </Link>
              </dd>
              {listing.location && (
                <>
                  <dt className="text-zinc-500">Location</dt>
                  <dd>{listing.location}</dd>
                </>
              )}
            </dl>
            {listing.description && (
              <p className="mt-3 whitespace-pre-wrap text-sm text-zinc-700">{listing.description}</p>
            )}
          </div>

          <div>
            <h2 className="font-semibold">Seller information</h2>
            <p className="text-sm text-zinc-700">{listing.email}</p>
          </div>

          <div className="mt-auto flex flex-col gap-3 border-t border-zinc-200 pt-4">
            {purchasable && (
              <>
                <BuyNowButton listingId={listing.id} label={`Buy Now · ${formatPrice(listing.price)}`} />
                <p className="-mt-1 text-center text-xs text-zinc-500">
                  Secure checkout by Stripe (test mode). The seller is paid directly; the marketplace keeps a{" "}
                  {PLATFORM_FEE_PERCENT}% fee.
                </p>
              </>
            )}
            {listing.sold && (
              <p className="rounded-md bg-zinc-100 p-3 text-center text-sm font-medium text-zinc-600">
                This item has been sold.
              </p>
            )}
            {!listing.sold && !purchasable && (
              <p className="text-center text-xs text-zinc-500">
                This seller hasn&apos;t set up online payments. Message them to arrange a purchase.
              </p>
            )}
            <MessageSellerForm listingId={listing.id} />
          </div>
        </div>
      </div>
    </>
  );
}

function DetailSkeleton() {
  return <div className="h-[560px] animate-pulse rounded-lg bg-zinc-200" />;
}
