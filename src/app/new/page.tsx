import type { Metadata } from "next";

import { DealFeed } from "@/components/deal-feed";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "New deals",
  description: "Every deal posted to SydneyDeals, newest first.",
};

export default async function NewDealsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;

  return (
    <DealFeed
      eyebrow="Straight off the press"
      title="Newest deals"
      description="Everything just posted, unfiltered. Vote the good ones up so they hit the front page."
      basePath="/new"
      searchParams={params}
      filters={{ sort: "new" }}
      showSortTabs={false}
    />
  );
}
