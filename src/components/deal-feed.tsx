import type { ReactNode } from "react";

import { DealList } from "@/components/deal-list";
import { Pagination } from "@/components/pagination";
import { Sidebar } from "@/components/sidebar";
import { SortTabs } from "@/components/sort-tabs";
import { ButtonLink } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { countDeals, getDeals, type DealFilters, type DealSort } from "@/lib/db/queries";

const SORTS: DealSort[] = ["hot", "new", "top", "discussed", "expiring"];
const PER_PAGE = 20;

export function parseSort(value: string | undefined, fallback: DealSort = "hot"): DealSort {
  return SORTS.includes(value as DealSort) ? (value as DealSort) : fallback;
}

export function parsePage(value: string | undefined): number {
  const page = Number.parseInt(value ?? "1", 10);
  return Number.isFinite(page) && page > 0 ? page : 1;
}

/**
 * The shared listing shell: header, sort tabs, results, pagination, sidebar.
 * Every browse page (home, category, store, area, tag, search) renders through
 * this so filters behave identically everywhere.
 */
export async function DealFeed({
  title,
  description,
  eyebrow,
  filters,
  basePath,
  searchParams,
  showSortTabs = true,
  emptyTitle,
  emptyDescription,
  aside,
  headerExtra,
}: {
  title: ReactNode;
  description?: ReactNode;
  eyebrow?: ReactNode;
  filters: Omit<DealFilters, "page" | "perPage" | "viewerId">;
  basePath: string;
  searchParams: Record<string, string | undefined>;
  showSortTabs?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  aside?: ReactNode;
  headerExtra?: ReactNode;
}) {
  const user = await getCurrentUser();
  const sort = filters.sort ?? parseSort(searchParams.sort);
  const page = parsePage(searchParams.page);

  const query: DealFilters = {
    ...filters,
    sort,
    page,
    perPage: PER_PAGE,
    viewerId: user?.id ?? null,
  };

  const [deals, total] = await Promise.all([getDeals(query), countDeals(query)]);
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_304px]">
      <div className="min-w-0">
        <header className="mb-3">
          {eyebrow ? (
            <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-brand">
              {eyebrow}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">{title}</h1>
            {total > 0 ? (
              <span className="text-xs text-faint">
                {total.toLocaleString("en-AU")} {total === 1 ? "deal" : "deals"}
              </span>
            ) : null}
          </div>
          {description ? (
            <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>
          ) : null}
          {headerExtra}
        </header>

        {showSortTabs ? (
          <div className="mb-3 border-b border-line pb-2">
            <SortTabs active={sort} basePath={basePath} params={searchParams} />
          </div>
        ) : null}

        <DealList
          deals={deals}
          viewerId={user?.id ?? null}
          emptyTitle={emptyTitle ?? "No deals here yet"}
          emptyDescription={
            emptyDescription ?? "Be the first to post one — the front page moves fast."
          }
          emptyAction={
            <ButtonLink href="/submit" size="sm">
              Post a deal
            </ButtonLink>
          }
        />

        <Pagination
          page={page}
          totalPages={totalPages}
          basePath={basePath}
          params={searchParams}
        />
      </div>

      <div className="lg:sticky lg:top-[72px] lg:self-start">{aside ?? <Sidebar />}</div>
    </div>
  );
}
