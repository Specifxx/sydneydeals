import { Store as StoreIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/deal-list";
import { getTopStores } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Stores",
  description: "Every retailer with deals posted on SydneyDeals.",
};

export default async function StoresPage() {
  const stores = await getTopStores(200);

  return (
    <div>
      <header className="mb-5">
        <h1 className="text-2xl font-extrabold tracking-tight">Stores</h1>
        <p className="mt-1 text-sm text-muted">
          Retailers with live deals, busiest first. The list builds itself as people post.
        </p>
      </header>

      {stores.length === 0 ? (
        <EmptyState
          title="No stores yet"
          description="Stores appear here automatically once deals are posted."
        />
      ) : (
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {stores.map((store) => (
            <Link
              key={store.id}
              href={`/store/${store.slug}`}
              className="card group flex items-center gap-3 p-3.5 transition-all hover:border-line-strong hover:shadow-lift"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface-2 text-faint transition-colors group-hover:bg-brand-soft group-hover:text-brand">
                <StoreIcon className="h-4.5 w-4.5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{store.name}</span>
                <span className="text-xs text-faint">
                  {store.dealCount} {store.dealCount === 1 ? "deal" : "deals"}
                </span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
