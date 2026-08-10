import { MapPin } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DealFeed } from "@/components/deal-feed";
import { getAreaBySlug } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const area = await getAreaBySlug(slug);
  if (!area) return { title: "Area not found" };

  return {
    title: `Deals in ${area.name}, Sydney`,
    description: `In-store bargains, specials and freebies around ${area.name}${
      area.suburbs ? ` — ${area.suburbs}` : ""
    }.`,
  };
}

export default async function AreaPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const [{ slug }, search] = await Promise.all([params, searchParams]);
  const area = await getAreaBySlug(slug);
  if (!area) notFound();

  return (
    <DealFeed
      eyebrow="Sydney area"
      title={
        <span className="flex items-center gap-2">
          <MapPin className="h-6 w-6 text-brand" />
          {area.name}
        </span>
      }
      description={
        area.suburbs ? `Covering ${area.suburbs}.` : `In-store deals around ${area.name}.`
      }
      basePath={`/area/${area.slug}`}
      searchParams={search}
      filters={{ areaSlug: area.slug }}
      emptyTitle={`Nothing in ${area.name} right now`}
      emptyDescription="Know a local special? Post it and help out the neighbourhood."
    />
  );
}
