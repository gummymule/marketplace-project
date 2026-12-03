export type BrowseState = { category?: string; q?: string; view?: "grid" | "list" };

export function browseHref({ category, q, view }: BrowseState): string {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (q) params.set("q", q);
  if (view === "list") params.set("view", "list");
  const qs = params.toString();
  return qs ? `/?${qs}` : "/";
}
