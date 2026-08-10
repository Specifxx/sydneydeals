import { Hash } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DealFeed } from "@/components/deal-feed";
import { getTagBySlug } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tag = await getTagBySlug(slug);
  if (!tag) return { title: "Tag not found" };
  return { title: `${tag.name} deals`, description: `Sydney deals tagged ${tag.name}.` };
}

export default async function TagPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const [{ slug }, search] = await Promise.all([params, searchParams]);
  const tag = await getTagBySlug(slug);
  if (!tag) notFound();

  return (
    <DealFeed
      eyebrow="Tag"
      title={
        <span className="flex items-center gap-1.5">
          <Hash className="h-6 w-6 text-brand" />
          {tag.name}
        </span>
      }
      basePath={`/tag/${tag.slug}`}
      searchParams={search}
      filters={{ tagSlug: tag.slug }}
      emptyTitle={`Nothing tagged ${tag.name}`}
    />
  );
}
