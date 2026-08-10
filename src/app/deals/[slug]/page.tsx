import {
  CalendarClock,
  ExternalLink,
  Hash,
  MapPin,
  MessageSquare,
  MousePointerClick,
  Store as StoreIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { BookmarkButton } from "@/components/bookmark-button";
import { CategoryIcon } from "@/components/category-icon";
import { CommentForm } from "@/components/comments/comment-form";
import { CommentThread } from "@/components/comments/comment-thread";
import { CopyCode } from "@/components/copy-code";
import { DealActions } from "@/components/deal-actions";
import { DealCard, isDealOver } from "@/components/deal-card";
import { DealHeroImage } from "@/components/deal-image";
import { Markdown } from "@/components/markdown";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { VoteButtons } from "@/components/vote-buttons";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getComments,
  getDealBySlug,
  getDealTags,
  getRelatedDeals,
} from "@/lib/db/queries";
import {
  compactNumber,
  discountPercent,
  formatPrice,
  hostnameOf,
  SITE_URL,
  timeAgo,
  timeUntil,
  truncate,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const deal = await getDealBySlug(slug);
  if (!deal) return { title: "Deal not found" };

  const price = formatPrice(deal.priceCents);
  const description = deal.description
    ? truncate(deal.description.replace(/[#*_`>[\]()]/g, "").replace(/\s+/g, " "), 155)
    : `${price ? `${price} — ` : ""}${deal.store?.name ?? "Deal"} on SydneyDeals.`;

  return {
    title: deal.title,
    description,
    alternates: { canonical: `${SITE_URL}/deals/${deal.slug}` },
    openGraph: {
      type: "article",
      title: deal.title,
      description,
      url: `${SITE_URL}/deals/${deal.slug}`,
      images: deal.imageUrl ? [{ url: deal.imageUrl }] : undefined,
      publishedTime: deal.createdAt.toISOString(),
    },
  };
}

export default async function DealPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getCurrentUser();
  const deal = await getDealBySlug(slug, user?.id ?? null);

  if (!deal || deal.status === "removed") notFound();

  const [comments, dealTags, related] = await Promise.all([
    getComments(deal.id, deal.author.id, user?.id ?? null),
    getDealTags(deal.id),
    getRelatedDeals(deal, user?.id ?? null, 4),
  ]);

  const over = isDealOver(deal);
  const price = formatPrice(deal.priceCents);
  const original = formatPrice(deal.originalPriceCents);
  const off = discountPercent(deal.priceCents, deal.originalPriceCents);
  const expiry = timeUntil(deal.expiresAt);
  const isStaff = user?.role === "moderator" || user?.role === "admin";
  const canManage = user?.id === deal.author.id || Boolean(isStaff);
  const savings =
    deal.originalPriceCents && deal.priceCents !== null
      ? formatPrice(deal.originalPriceCents - deal.priceCents)
      : null;

  // Product structured data helps the deal surface in Google's rich results.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: deal.title,
    image: deal.imageUrl ?? undefined,
    description: deal.description ? truncate(deal.description, 500) : undefined,
    offers:
      deal.priceCents !== null
        ? {
            "@type": "Offer",
            price: (deal.priceCents / 100).toFixed(2),
            priceCurrency: "AUD",
            availability: over
              ? "https://schema.org/OutOfStock"
              : "https://schema.org/InStock",
            url: `${SITE_URL}/deals/${deal.slug}`,
            priceValidUntil: deal.expiresAt?.toISOString().slice(0, 10),
            seller: deal.store ? { "@type": "Organization", name: deal.store.name } : undefined,
          }
        : undefined,
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_304px]">
      <script
        type="application/ld+json"
        // `<` is escaped because the payload contains user-submitted text: a
        // deal titled "</script><script>…" would otherwise close this tag early
        // and execute.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <div className="min-w-0">
        <nav className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-faint">
          <Link href="/" className="transition-colors hover:text-brand">
            Deals
          </Link>
          {deal.category ? (
            <>
              <span>/</span>
              <Link
                href={`/category/${deal.category.slug}`}
                className="transition-colors hover:text-brand"
              >
                {deal.category.name}
              </Link>
            </>
          ) : null}
          {deal.store ? (
            <>
              <span>/</span>
              <Link
                href={`/store/${deal.store.slug}`}
                className="transition-colors hover:text-brand"
              >
                {deal.store.name}
              </Link>
            </>
          ) : null}
        </nav>

        <article className="card overflow-hidden">
          <div className="flex gap-3 p-4 sm:gap-5 sm:p-5">
            <VoteButtons
              targetId={deal.id}
              kind="deal"
              initialScore={deal.score}
              initialVote={deal.viewerVote}
              canVote={Boolean(user) && user?.id !== deal.author.id}
              disabledReason={user?.id === deal.author.id ? "That's your deal" : "Sign in to vote"}
            />

            <div className="min-w-0 flex-1">
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                {deal.status === "soldout" ? <Badge tone="danger">Sold out</Badge> : null}
                {over && deal.status !== "soldout" ? <Badge tone="neutral">Expired</Badge> : null}
                {deal.dealType !== "online" ? (
                  <Badge tone="success">
                    <MapPin className="h-3 w-3" />
                    {deal.dealType === "both" ? "Online & in-store" : "In-store"}
                  </Badge>
                ) : (
                  <Badge tone="brand">Online</Badge>
                )}
                {deal.area ? (
                  <Link href={`/area/${deal.area.slug}`}>
                    <Badge tone="outline">{deal.area.name}</Badge>
                  </Link>
                ) : null}
              </div>

              <h1 className="text-xl font-extrabold leading-tight tracking-tight sm:text-2xl">
                {deal.title}
              </h1>

              <div className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                {price ? (
                  <span
                    className={`text-3xl font-extrabold tracking-tight ${
                      deal.priceCents === 0 ? "text-success" : ""
                    }`}
                  >
                    {price}
                  </span>
                ) : null}
                {original ? (
                  <span className="text-lg text-faint line-through">{original}</span>
                ) : null}
                {off ? <Badge tone="accent">{off}% off</Badge> : null}
                {deal.priceLabel ? <Badge tone="brand">{deal.priceLabel}</Badge> : null}
                {savings ? (
                  <span className="text-sm font-medium text-success">Save {savings}</span>
                ) : null}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Avatar
                    username={deal.author.username}
                    color={deal.author.avatarColor}
                    size="xs"
                  />
                  <Link
                    href={`/user/${deal.author.username}`}
                    className="font-medium text-ink transition-colors hover:text-brand"
                  >
                    {deal.author.username}
                  </Link>
                  <time dateTime={deal.createdAt.toISOString()} className="text-faint">
                    {timeAgo(deal.createdAt)}
                  </time>
                </span>

                {deal.store ? (
                  <Link
                    href={`/store/${deal.store.slug}`}
                    className="inline-flex items-center gap-1.5 transition-colors hover:text-brand"
                  >
                    <StoreIcon className="h-4 w-4" />
                    {deal.store.name}
                  </Link>
                ) : null}

                {deal.category ? (
                  <Link
                    href={`/category/${deal.category.slug}`}
                    className="inline-flex items-center gap-1.5 transition-colors hover:text-brand"
                  >
                    <CategoryIcon name={deal.category.icon} className="h-4 w-4" />
                    {deal.category.name}
                  </Link>
                ) : null}

                {deal.clickCount > 0 ? (
                  <span className="inline-flex items-center gap-1.5 text-faint">
                    <MousePointerClick className="h-4 w-4" />
                    {compactNumber(deal.clickCount)} clicks
                  </span>
                ) : null}
              </div>

              {deal.location ? (
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-surface-2 px-2.5 py-1.5 text-sm text-muted">
                  <MapPin className="h-4 w-4 text-brand" />
                  {deal.location}
                </p>
              ) : null}
            </div>
          </div>

          {deal.imageUrl ? <DealHeroImage src={deal.imageUrl} alt={deal.title} /> : null}

          <div className="flex flex-wrap items-center gap-3 border-t border-line bg-surface-2 px-4 py-3.5 sm:px-5">
            {deal.url ? (
              <a
                href={`/api/out/${deal.id}`}
                target="_blank"
                rel="nofollow noopener noreferrer"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-brand-fg shadow-soft transition-all hover:bg-brand-hover active:translate-y-px"
              >
                Go to deal
                <ExternalLink className="h-4 w-4" />
              </a>
            ) : null}

            {deal.couponCode ? <CopyCode code={deal.couponCode} /> : null}

            {expiry ? (
              <span
                className={`inline-flex items-center gap-1.5 text-sm ${
                  over ? "text-faint" : "font-medium text-warning"
                }`}
              >
                <CalendarClock className="h-4 w-4" />
                {over ? "Expired" : expiry}
              </span>
            ) : null}

            <div className="ml-auto flex items-center gap-1">
              <BookmarkButton
                dealId={deal.id}
                initialSaved={deal.viewerBookmarked}
                withLabel
              />
              <DealActions
                dealId={deal.id}
                slug={deal.slug}
                title={deal.title}
                canManage={canManage}
                isSignedIn={Boolean(user)}
                status={deal.status}
              />
            </div>
          </div>

          {deal.url ? (
            <p className="border-t border-line px-4 py-2 text-xs text-faint sm:px-5">
              Link goes to <span className="font-medium">{hostnameOf(deal.url)}</span>
            </p>
          ) : null}
        </article>

        {deal.description ? (
          <section className="card mt-4 p-4 sm:p-5">
            <Markdown>{deal.description}</Markdown>
          </section>
        ) : null}

        {dealTags.length > 0 ? (
          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            <Hash className="h-4 w-4 text-faint" />
            {dealTags.map((tag) => (
              <Link
                key={tag.slug}
                href={`/tag/${tag.slug}`}
                className="rounded-full border border-line bg-surface-2 px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:border-brand hover:text-brand"
              >
                {tag.name}
              </Link>
            ))}
          </div>
        ) : null}

        <section id="comments" className="mt-6 scroll-mt-20">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold tracking-tight">
            <MessageSquare className="h-5 w-5 text-brand" />
            {deal.commentCount} {deal.commentCount === 1 ? "comment" : "comments"}
          </h2>

          <div className="mb-5">
            <CommentForm dealId={deal.id} isSignedIn={Boolean(user)} />
          </div>

          {comments.length > 0 ? (
            <CommentThread
              nodes={comments}
              dealId={deal.id}
              viewerId={user?.id ?? null}
              isStaff={Boolean(isStaff)}
            />
          ) : (
            <p className="py-6 text-center text-sm text-faint">
              No comments yet — be the first to weigh in.
            </p>
          )}
        </section>
      </div>

      <aside className="flex flex-col gap-3 lg:sticky lg:top-[72px] lg:self-start">
        <section className="card p-3.5">
          <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-faint">
            Posted by
          </h2>
          <Link
            href={`/user/${deal.author.username}`}
            className="flex items-center gap-3 rounded-lg p-1.5 transition-colors hover:bg-surface-2"
          >
            <Avatar username={deal.author.username} color={deal.author.avatarColor} size="md" />
            <span>
              <span className="block text-sm font-semibold">{deal.author.username}</span>
              <span className="block text-xs text-faint">
                {deal.author.karma.toLocaleString("en-AU")} karma
              </span>
            </span>
          </Link>
        </section>

        <section className="card p-3.5">
          <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-faint">
            Deal stats
          </h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Votes</dt>
              <dd className="font-semibold tabular-nums">
                <span className="text-success">+{deal.upvotes}</span>{" "}
                <span className="text-faint">/</span>{" "}
                <span className="text-danger">−{deal.downvotes}</span>
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Comments</dt>
              <dd className="font-semibold tabular-nums">{deal.commentCount}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Clicks</dt>
              <dd className="font-semibold tabular-nums">{deal.clickCount}</dd>
            </div>
            {deal.expiresAt ? (
              <div className="flex justify-between">
                <dt className="text-muted">Expires</dt>
                <dd className="font-semibold">
                  {deal.expiresAt.toLocaleDateString("en-AU", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </dd>
              </div>
            ) : null}
          </dl>
        </section>

        {related.length > 0 ? (
          <section>
            <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-faint">
              Related deals
            </h2>
            <div className="flex flex-col gap-2.5">
              {related.map((item) => (
                <DealCard key={item.id} deal={item} viewerId={user?.id ?? null} />
              ))}
            </div>
          </section>
        ) : null}
      </aside>
    </div>
  );
}
