import { PackageOpen } from "lucide-react";
import type { ReactNode } from "react";

import { DealCard } from "@/components/deal-card";
import type { DealListItem } from "@/lib/db/queries";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-full bg-surface-2 text-faint">
        <PackageOpen className="h-6 w-6" />
      </div>
      <div>
        <p className="font-semibold">{title}</p>
        {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function DealList({
  deals,
  viewerId,
  emptyTitle = "No deals here yet",
  emptyDescription = "Be the first to post one — the front page moves fast.",
  emptyAction,
}: {
  deals: DealListItem[];
  viewerId?: string | null;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
}) {
  if (deals.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />;
  }

  return (
    <div className="flex flex-col gap-3">
      {deals.map((deal, index) => (
        <DealCard key={deal.id} deal={deal} viewerId={viewerId} priority={index < 3} />
      ))}
    </div>
  );
}
