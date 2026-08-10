import type { Metadata } from "next";

import { DealFeed } from "@/components/deal-feed";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Popular deals",
  description: "The highest-voted Sydney deals from the past week.",
};

export default async function PopularPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const days = params.range === "month" ? 30 : params.range === "year" ? 365 : 7;

  return (
    <DealFeed
      eyebrow="Community favourites"
      title="Most popular deals"
      description={
        days === 7
          ? "The highest-voted deals from the last 7 days."
          : `The highest-voted deals from the last ${days} days.`
      }
      basePath="/popular"
      searchParams={params}
      filters={{ sort: "top", withinDays: days }}
      showSortTabs={false}
    />
  );
}
