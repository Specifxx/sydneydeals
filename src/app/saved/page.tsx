import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { DealFeed } from "@/components/deal-feed";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Saved deals",
  robots: { index: false, follow: false },
};

export default async function SavedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?redirectTo=/saved");

  const params = await searchParams;

  return (
    <DealFeed
      eyebrow="Your list"
      title="Saved deals"
      description="Everything you've bookmarked, newest first."
      basePath="/saved"
      searchParams={params}
      filters={{ bookmarkedBy: user.id, sort: "new" }}
      showSortTabs={false}
      emptyTitle="Nothing saved yet"
      emptyDescription="Tap the bookmark icon on any deal to keep it here."
    />
  );
}
