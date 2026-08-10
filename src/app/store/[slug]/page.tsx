import { ExternalLink, Store as StoreIcon } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DealFeed } from "@/components/deal-feed";
import { getStoreBySlug } from "@/lib/db/queries";
import { safeExternalUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const store = await getStoreBySlug(slug);
  if (!store) return { title: "Store not found" };

  return {
    title: `${store.name} deals`,
    description: `Every ${store.name} deal posted to SydneyDeals, ranked by the community.`,
  };
}

export default async function StorePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const [{ slug }, search] = await Promise.all([params, searchParams]);
  const store = await getStoreBySlug(slug);
  if (!store) notFound();

  const website = safeExternalUrl(store.websiteUrl);

  return (
    <DealFeed
      eyebrow="Store"
      title={
        <span className="flex items-center gap-2">
          <StoreIcon className="h-6 w-6 text-brand" />
          {store.name}
        </span>
      }
      basePath={`/store/${store.slug}`}
      searchParams={search}
      filters={{ storeSlug: store.slug }}
      emptyTitle={`No ${store.name} deals right now`}
      emptyDescription="Check back soon, or post one if you spot a special."
      headerExtra={
        website ? (
          <a
            href={website}
            target="_blank"
            rel="nofollow noopener noreferrer"
            className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline"
          >
            Visit {store.domain ?? store.name}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        ) : null
      }
    />
  );
}
