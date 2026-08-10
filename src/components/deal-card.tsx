import {
  CalendarClock,
  Flame,
  MapPin,
  MessageSquare,
  Store as StoreIcon,
  Ticket,
} from "lucide-react";
import Link from "next/link";

import { BookmarkButton } from "@/components/bookmark-button";
import { CategoryIcon } from "@/components/category-icon";
import { DealThumbnail } from "@/components/deal-image";
import { Badge } from "@/components/ui/badge";
import { VoteButtons } from "@/components/vote-buttons";
import type { DealListItem } from "@/lib/db/queries";
import {
  cn,
  compactNumber,
  discountPercent,
  formatPrice,
  hostnameOf,
  timeAgo,
  timeUntil,
} from "@/lib/utils";

export function isDealOver(deal: Pick<DealListItem, "status" | "expiresAt">): boolean {
  if (deal.status === "expired" || deal.status === "soldout") return true;
  return Boolean(deal.expiresAt && deal.expiresAt.getTime() < Date.now());
}

/** A deal is "hot" when it has picked up real momentum in its first day. */
function isHot(deal: DealListItem): boolean {
  const ageHours = (Date.now() - deal.createdAt.getTime()) / 36e5;
  return deal.score >= 25 && ageHours <= 48;
}

function PriceBlock({ deal }: { deal: DealListItem }) {
  const price = formatPrice(deal.priceCents);
  const original = formatPrice(deal.originalPriceCents);
  const off = discountPercent(deal.priceCents, deal.originalPriceCents);

  if (!price && !deal.priceLabel) return null;

  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      {price ? (
        <span
          className={cn(
            "text-lg font-extrabold tracking-tight",
            deal.priceCents === 0 ? "text-success" : "text-ink",
          )}
        >
          {price}
        </span>
      ) : null}
      {original ? (
        <span className="text-sm text-faint line-through">{original}</span>
      ) : null}
      {off ? <Badge tone="accent">{off}% off</Badge> : null}
      {deal.priceLabel ? <Badge tone="brand">{deal.priceLabel}</Badge> : null}
    </div>
  );
}

export function DealCard({
  deal,
  viewerId,
  priority = false,
}: {
  deal: DealListItem;
  viewerId?: string | null;
  priority?: boolean;
}) {
  const over = isDealOver(deal);
  const expiry = timeUntil(deal.expiresAt);
  const storeLabel = deal.store?.name ?? hostnameOf(deal.url);
  const isOwn = viewerId === deal.author.id;

  return (
    <article
      className={cn(
        "card group relative flex gap-3 p-3 transition-all duration-200 sm:gap-4 sm:p-4",
        "hover:border-line-strong hover:shadow-lift",
        over && "opacity-70",
      )}
    >
      <div className="flex flex-col items-center gap-2">
        <VoteButtons
          targetId={deal.id}
          kind="deal"
          initialScore={deal.score}
          initialVote={deal.viewerVote}
          canVote={Boolean(viewerId) && !isOwn}
          disabledReason={isOwn ? "That's your deal" : "Sign in to vote"}
        />
      </div>

      {deal.imageUrl ? (
        <DealThumbnail src={deal.imageUrl} slug={deal.slug} eager={priority} />
      ) : null}

      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
          {isHot(deal) && !over ? (
            <Badge tone="accent">
              <Flame className="h-3 w-3" /> Hot
            </Badge>
          ) : null}
          {deal.isPinned ? <Badge tone="brand">Pinned</Badge> : null}
          {deal.status === "soldout" ? <Badge tone="danger">Sold out</Badge> : null}
          {over && deal.status !== "soldout" ? <Badge tone="neutral">Expired</Badge> : null}
          {deal.couponCode ? (
            <Badge tone="warning">
              <Ticket className="h-3 w-3" /> Code
            </Badge>
          ) : null}
          {deal.dealType !== "online" && deal.area ? (
            <Badge tone="success">
              <MapPin className="h-3 w-3" /> {deal.area.name}
            </Badge>
          ) : null}
        </div>

        <h2 className="text-[15px] font-semibold leading-snug tracking-tight sm:text-base">
          <Link
            href={`/deals/${deal.slug}`}
            className={cn(
              "transition-colors hover:text-brand",
              over && "line-through decoration-faint decoration-1",
            )}
          >
            {deal.title}
          </Link>
        </h2>

        <div className="mt-1.5">
          <PriceBlock deal={deal} />
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
          {deal.store ? (
            <Link
              href={`/store/${deal.store.slug}`}
              className="inline-flex items-center gap-1 font-medium text-ink transition-colors hover:text-brand"
            >
              <StoreIcon className="h-3.5 w-3.5" />
              {deal.store.name}
            </Link>
          ) : storeLabel ? (
            <span className="inline-flex items-center gap-1">
              <StoreIcon className="h-3.5 w-3.5" />
              {storeLabel}
            </span>
          ) : null}

          {deal.category ? (
            <Link
              href={`/category/${deal.category.slug}`}
              className="inline-flex items-center gap-1 transition-colors hover:text-brand"
            >
              <CategoryIcon name={deal.category.icon} className="h-3.5 w-3.5" />
              {deal.category.name}
            </Link>
          ) : null}

          {expiry && !over ? (
            <span
              className={cn(
                "inline-flex items-center gap-1",
                deal.expiresAt && deal.expiresAt.getTime() - Date.now() < 864e5
                  ? "font-medium text-warning"
                  : "",
              )}
            >
              <CalendarClock className="h-3.5 w-3.5" />
              {expiry}
            </span>
          ) : null}
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-line pt-2.5">
          <p className="truncate text-xs text-faint">
            by{" "}
            <Link
              href={`/user/${deal.author.username}`}
              className="font-medium text-muted transition-colors hover:text-brand"
            >
              {deal.author.username}
            </Link>{" "}
            · <time dateTime={deal.createdAt.toISOString()}>{timeAgo(deal.createdAt)}</time>
          </p>

          <div className="flex shrink-0 items-center gap-0.5">
            <Link
              href={`/deals/${deal.slug}#comments`}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-faint transition-colors hover:bg-surface-2 hover:text-ink"
            >
              <MessageSquare className="h-4 w-4" />
              {compactNumber(deal.commentCount)}
            </Link>
            <BookmarkButton dealId={deal.id} initialSaved={deal.viewerBookmarked} />
          </div>
        </div>
      </div>
    </article>
  );
}
