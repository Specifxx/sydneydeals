import type { Metadata } from "next";
import Link from "next/link";

import { CategoryIcon } from "@/components/category-icon";
import { getCategoriesWithCounts } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "All categories",
  description: "Browse Sydney deals by category — tech, groceries, dining, travel and more.",
};

export default async function CategoriesPage() {
  const categories = await getCategoriesWithCounts();

  return (
    <div>
      <header className="mb-5">
        <h1 className="text-2xl font-extrabold tracking-tight">Categories</h1>
        <p className="mt-1 text-sm text-muted">
          Everything on SydneyDeals, sorted into the aisles you&apos;d actually shop.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`/category/${category.slug}`}
            className="card group flex items-start gap-3 p-4 transition-all hover:border-line-strong hover:shadow-lift"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand transition-transform group-hover:scale-105">
              <CategoryIcon name={category.icon} className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2">
                <span className="truncate font-semibold">{category.name}</span>
                <span className="shrink-0 text-xs tabular-nums text-faint">
                  {category.dealCount}
                </span>
              </span>
              {category.description ? (
                <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                  {category.description}
                </span>
              ) : null}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
