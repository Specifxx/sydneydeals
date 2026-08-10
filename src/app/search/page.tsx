import { Search as SearchIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { DealFeed } from "@/components/deal-feed";
import { SearchBar } from "@/components/search-bar";
import { getPopularTags } from "@/lib/db/queries";
import Link from "next/link";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Search deals",
  description: "Search every deal posted to SydneyDeals.",
  robots: { index: false, follow: true },
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const term = params.q?.trim() ?? "";

  if (!term) {
    const tags = await getPopularTags(16);
    return (
      <div className="mx-auto max-w-2xl py-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-brand-soft text-brand">
            <SearchIcon className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">Search SydneyDeals</h1>
          <p className="mt-1 text-sm text-muted">
            Try a product, a store, or a suburb — &ldquo;PS5&rdquo;, &ldquo;Woolworths&rdquo;,
            &ldquo;Newtown&rdquo;.
          </p>
        </div>

        <Suspense fallback={<div className="h-10 rounded-xl border border-line bg-surface-2" />}>
          <SearchBar autoFocus />
        </Suspense>

        {tags.length > 0 ? (
          <div className="mt-8">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-faint">
              Popular right now
            </p>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <Link
                  key={tag.slug}
                  href={`/tag/${tag.slug}`}
                  className="rounded-full border border-line bg-surface-2 px-3 py-1.5 text-sm font-medium text-muted transition-colors hover:border-brand hover:text-brand"
                >
                  {tag.name}
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <DealFeed
      eyebrow="Search results"
      title={`“${term}”`}
      basePath="/search"
      searchParams={params}
      filters={{ search: term, sort: params.sort ? undefined : "new" }}
      emptyTitle={`Nothing found for “${term}”`}
      emptyDescription="Try a shorter search, or check the spelling."
    />
  );
}
