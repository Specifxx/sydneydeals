import { Hash, MapPin, Store as StoreIcon, TrendingUp } from "lucide-react";
import Link from "next/link";

import { CategoryIcon } from "@/components/category-icon";
import { ButtonLink } from "@/components/ui/button";
import {
  getAreasWithCounts,
  getCategoriesWithCounts,
  getPopularTags,
  getSiteStats,
  getTopStores,
} from "@/lib/db/queries";

function Panel({
  title,
  icon,
  href,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  href?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card p-3.5">
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-faint">
          {icon}
          {title}
        </h2>
        {href ? (
          <Link href={href} className="text-xs font-medium text-brand hover:underline">
            All
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export async function Sidebar() {
  const [categories, areas, stores, tags, stats] = await Promise.all([
    getCategoriesWithCounts(),
    getAreasWithCounts(),
    getTopStores(8),
    getPopularTags(14),
    getSiteStats(),
  ]);

  return (
    <aside className="flex w-full flex-col gap-3">
      <section className="card overflow-hidden">
        <div className="bg-gradient-to-br from-brand to-accent px-4 py-5 text-white">
          <p className="text-sm font-semibold">Found a bargain?</p>
          <p className="mt-1 text-xs text-white/85">
            Share it with Sydney. It takes about 30 seconds.
          </p>
          <ButtonLink
            href="/submit"
            size="sm"
            variant="secondary"
            className="mt-3 border-transparent bg-white text-brand hover:bg-white/90"
          >
            Post a deal
          </ButtonLink>
        </div>
        <dl className="grid grid-cols-3 divide-x divide-line border-t border-line text-center">
          <div className="px-2 py-3">
            <dt className="text-[10px] uppercase tracking-wide text-faint">Deals</dt>
            <dd className="text-sm font-bold tabular-nums">
              {stats.deals.toLocaleString("en-AU")}
            </dd>
          </div>
          <div className="px-2 py-3">
            <dt className="text-[10px] uppercase tracking-wide text-faint">Today</dt>
            <dd className="text-sm font-bold tabular-nums text-success">+{stats.today}</dd>
          </div>
          <div className="px-2 py-3">
            <dt className="text-[10px] uppercase tracking-wide text-faint">Members</dt>
            <dd className="text-sm font-bold tabular-nums">
              {stats.members.toLocaleString("en-AU")}
            </dd>
          </div>
        </dl>
      </section>

      <Panel title="Categories" icon={<TrendingUp className="h-3.5 w-3.5" />} href="/categories">
        <ul className="flex flex-col">
          {categories.slice(0, 10).map((category) => (
            <li key={category.id}>
              <Link
                href={`/category/${category.slug}`}
                className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-ink"
              >
                <CategoryIcon name={category.icon} className="h-4 w-4 text-faint" />
                <span className="flex-1 truncate">{category.name}</span>
                <span className="text-xs tabular-nums text-faint">{category.dealCount}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="Sydney areas" icon={<MapPin className="h-3.5 w-3.5" />} href="/areas">
        <ul className="flex flex-col">
          {areas
            .filter((area) => area.dealCount > 0)
            .slice(0, 8)
            .map((area) => (
              <li key={area.id}>
                <Link
                  href={`/area/${area.slug}`}
                  className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                >
                  <span className="flex-1 truncate">{area.name}</span>
                  <span className="text-xs tabular-nums text-faint">{area.dealCount}</span>
                </Link>
              </li>
            ))}
        </ul>
      </Panel>

      {stores.length > 0 ? (
        <Panel title="Top stores" icon={<StoreIcon className="h-3.5 w-3.5" />} href="/stores">
          <ul className="flex flex-col">
            {stores.map((store) => (
              <li key={store.id}>
                <Link
                  href={`/store/${store.slug}`}
                  className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                >
                  <span className="flex-1 truncate">{store.name}</span>
                  <span className="text-xs tabular-nums text-faint">{store.dealCount}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      {tags.length > 0 ? (
        <Panel title="Popular tags" icon={<Hash className="h-3.5 w-3.5" />}>
          <div className="flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <Link
                key={tag.slug}
                href={`/tag/${tag.slug}`}
                className="rounded-full border border-line bg-surface-2 px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:border-brand hover:text-brand"
              >
                {tag.name}
              </Link>
            ))}
          </div>
        </Panel>
      ) : null}
    </aside>
  );
}
