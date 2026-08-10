import { DealFeed } from "@/components/deal-feed";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;

  return (
    <DealFeed
      eyebrow="Live from Sydney"
      title="Hot deals right now"
      description="Ranked by votes and how fresh they are — the same way a good bargain spreads by word of mouth."
      basePath="/"
      searchParams={params}
      filters={{ sort: undefined }}
    />
  );
}
