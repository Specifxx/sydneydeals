import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CategoryIcon } from "@/components/category-icon";
import { DealFeed } from "@/components/deal-feed";
import { getCategoryBySlug } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) return { title: "Category not found" };

  return {
    title: `${category.name} deals in Sydney`,
    description:
      category.description ?? `The best ${category.name.toLowerCase()} bargains in Sydney.`,
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const [{ slug }, search] = await Promise.all([params, searchParams]);
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  return (
    <DealFeed
      eyebrow="Category"
      title={
        <span className="flex items-center gap-2">
          <CategoryIcon name={category.icon} className="h-6 w-6 text-brand" />
          {category.name}
        </span>
      }
      description={category.description}
      basePath={`/category/${category.slug}`}
      searchParams={search}
      filters={{ categorySlug: category.slug }}
      emptyTitle={`No ${category.name.toLowerCase()} deals yet`}
      emptyDescription="Spotted one? Post it and it'll show up here."
    />
  );
}
