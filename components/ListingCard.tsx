import Image from "next/image";
import Link from "next/link";
import type { Listing } from "@/lib/supabase";
import { formatPrice, formatDate } from "@/lib/format";

export function ListingCard({ listing }: { listing: Listing }) {
  return (
    <Link href={`/listings/${listing.id}`} className="group block">
      <div className="relative aspect-square overflow-hidden rounded-lg bg-zinc-200">
        <Image
          src={listing.image_url}
          alt={listing.title}
          fill
          sizes="(min-width: 1280px) 20vw, (min-width: 768px) 30vw, 50vw"
          className="object-cover transition-transform group-hover:scale-105"
        />
        {listing.sold && <SoldBadge />}
      </div>
      <p className="mt-2 font-semibold">{listing.sold ? "Sold" : formatPrice(listing.price)}</p>
      <p className="line-clamp-2 text-sm">{listing.title}</p>
      {listing.location && <p className="text-xs text-zinc-500">{listing.location}</p>}
    </Link>
  );
}

export function ListingRow({ listing }: { listing: Listing }) {
  return (
    <Link
      href={`/listings/${listing.id}`}
      className="flex gap-4 rounded-lg bg-white p-3 shadow-sm hover:shadow-md"
    >
      <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-md bg-zinc-200 sm:h-32 sm:w-32">
        <Image
          src={listing.image_url}
          alt={listing.title}
          fill
          sizes="128px"
          className="object-cover"
        />
        {listing.sold && <SoldBadge />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{listing.sold ? "Sold" : formatPrice(listing.price)}</p>
        <p className="truncate font-medium">{listing.title}</p>
        <p className="mt-1 line-clamp-2 text-sm text-zinc-600">{listing.description}</p>
        <p className="mt-2 text-xs text-zinc-500">
          {listing.category}
          {listing.location ? ` · ${listing.location}` : ""} · {formatDate(listing.created_at)}
        </p>
      </div>
    </Link>
  );
}

function SoldBadge() {
  return (
    <span className="absolute left-2 top-2 rounded bg-red-600 px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-white">
      Sold
    </span>
  );
}
