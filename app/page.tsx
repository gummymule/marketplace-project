import { Suspense } from "react";
import Form from "next/form";
import Link from "next/link";
import { CATEGORIES, isCategory } from "@/lib/categories";
import { getSupabase, type Listing } from "@/lib/supabase";
import { browseHref, type BrowseState } from "@/lib/href";
import { ListingCard, ListingRow } from "@/components/ListingCard";
import { SetupNotice } from "@/components/SetupNotice";

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<BrowseSkeleton />}>
      <Browse searchParams={searchParams} />
    </Suspense>
  );
}

async function Browse({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const sp = await searchParams;
  const rawCategory = first(sp.category);
  const category = isCategory(rawCategory) ? rawCategory : undefined;
  const q = first(sp.q)?.trim().slice(0, 100) || undefined;
  const view = first(sp.view) === "list" ? "list" : "grid";
  const state: BrowseState = { category, q, view };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-6">
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-20 rounded-lg bg-white p-3 shadow-sm">
          <h2 className="px-2 pb-2 text-xl font-bold">Marketplace</h2>
          <SearchForm state={state} />
          <h3 className="mt-4 px-2 pb-1 text-sm font-semibold text-zinc-500">Categories</h3>
          <nav className="flex flex-col">
            <CategoryLink state={state} label="All listings" />
            {CATEGORIES.map((c) => (
              <CategoryLink key={c} state={state} value={c} label={c} />
            ))}
          </nav>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <div className="mb-4 lg:hidden">
          <SearchForm state={state} />
        </div>

        {/* Category tabs (horizontal, scrollable) */}
        <nav className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 lg:hidden" aria-label="Categories">
          <CategoryTab state={state} label="All" />
          {CATEGORIES.map((c) => (
            <CategoryTab key={c} state={state} value={c} label={c} />
          ))}
        </nav>

        <div className="mb-4 flex items-center justify-between gap-4">
          <h1 className="text-xl font-bold">
            {q ? `Results for “${q}”` : "Today's picks"}
            {category && <span className="text-zinc-500"> in {category}</span>}
          </h1>
          <div className="flex rounded-md bg-white p-1 shadow-sm" role="group" aria-label="View">
            <ViewToggle state={state} value="grid" label="Grid" />
            <ViewToggle state={state} value="list" label="List" />
          </div>
        </div>

        <ListingResults category={category} q={q} view={view} />
      </main>
    </div>
  );
}

async function ListingResults({
  category,
  q,
  view,
}: {
  category?: string;
  q?: string;
  view: "grid" | "list";
}) {
  const supabase = getSupabase();
  if (!supabase) return <SetupNotice />;

  let query = supabase
    .from("listings")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (category) query = query.eq("category", category);
  if (q) {
    // Strip characters that have meaning in PostgREST filter syntax.
    const term = q.replace(/[%_,.()*\\:"']/g, " ").trim();
    if (term) query = query.or(`title.ilike.%${term}%,description.ilike.%${term}%`);
  }

  const { data, error } = await query;
  if (error) {
    return (
      <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
        Could not load listings: {error.message}
      </p>
    );
  }

  const listings = (data ?? []) as Listing[];
  if (listings.length === 0) {
    return (
      <div className="rounded-lg bg-white p-10 text-center shadow-sm">
        <p className="font-semibold">No listings found.</p>
        <p className="mt-1 text-sm text-zinc-500">
          {q || category ? "Try a different search or category, or " : "Be the first to "}
          <Link href="/create" className="text-blue-600 hover:underline">
            create a listing
          </Link>
          .
        </p>
      </div>
    );
  }

  if (view === "list") {
    return (
      <div className="flex flex-col gap-3">
        {listings.map((l) => (
          <ListingRow key={l.id} listing={l} />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 xl:grid-cols-4">
      {listings.map((l) => (
        <ListingCard key={l.id} listing={l} />
      ))}
    </div>
  );
}

function SearchForm({ state }: { state: BrowseState }) {
  return (
    <Form action="/" className="relative" role="search">
      {state.category && <input type="hidden" name="category" value={state.category} />}
      {state.view === "list" && <input type="hidden" name="view" value="list" />}
      <input
        type="search"
        name="q"
        defaultValue={state.q}
        placeholder="Search Marketplace"
        aria-label="Search listings"
        className="w-full rounded-full bg-zinc-100 px-4 py-2 text-sm outline-none ring-blue-500 focus:ring-2"
      />
    </Form>
  );
}

function CategoryLink({ state, value, label }: { state: BrowseState; value?: string; label: string }) {
  const active = state.category === value;
  return (
    <Link
      href={browseHref({ ...state, category: value })}
      aria-current={active ? "page" : undefined}
      className={`rounded-md px-2 py-1.5 text-sm ${
        active ? "bg-blue-50 font-semibold text-blue-700" : "hover:bg-zinc-100"
      }`}
    >
      {label}
    </Link>
  );
}

function CategoryTab({ state, value, label }: { state: BrowseState; value?: string; label: string }) {
  const active = state.category === value;
  return (
    <Link
      href={browseHref({ ...state, category: value })}
      aria-current={active ? "page" : undefined}
      className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium ${
        active ? "bg-blue-600 text-white" : "bg-white text-zinc-700 shadow-sm hover:bg-zinc-50"
      }`}
    >
      {label}
    </Link>
  );
}

function ViewToggle({ state, value, label }: { state: BrowseState; value: "grid" | "list"; label: string }) {
  const active = (state.view ?? "grid") === value;
  return (
    <Link
      href={browseHref({ ...state, view: value })}
      aria-pressed={active}
      className={`rounded px-3 py-1 text-sm font-medium ${
        active ? "bg-zinc-900 text-white" : "text-zinc-600 hover:bg-zinc-100"
      }`}
    >
      {label}
    </Link>
  );
}

function BrowseSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="aspect-square animate-pulse rounded-lg bg-zinc-200" />
        ))}
      </div>
    </div>
  );
}
