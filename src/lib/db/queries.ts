import "server-only";

import { and, asc, desc, eq, gt, gte, inArray, isNotNull, ne, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { db } from "@/lib/db";
import {
  areas,
  bookmarks,
  categories,
  commentVotes,
  comments,
  dealTags,
  dealVotes,
  deals,
  notifications,
  stores,
  tags,
  users,
} from "@/lib/db/schema";

export type DealSort = "hot" | "new" | "top" | "discussed" | "expiring";

export interface DealFilters {
  sort?: DealSort;
  page?: number;
  perPage?: number;
  categorySlug?: string;
  storeSlug?: string;
  areaSlug?: string;
  tagSlug?: string;
  authorId?: string;
  bookmarkedBy?: string;
  search?: string;
  dealType?: "online" | "instore" | "both";
  /** Hide deals that have expired or sold out. */
  activeOnly?: boolean;
  /** Restrict to deals created within the last N days (used by Top/Popular). */
  withinDays?: number;
  /** The signed-in viewer, used to hydrate vote + bookmark state. */
  viewerId?: string | null;
}

export interface DealListItem {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  url: string | null;
  imageUrl: string | null;
  priceCents: number | null;
  originalPriceCents: number | null;
  priceLabel: string | null;
  couponCode: string | null;
  dealType: string;
  location: string | null;
  status: string;
  isPinned: boolean;
  upvotes: number;
  downvotes: number;
  score: number;
  commentCount: number;
  clickCount: number;
  startsAt: Date | null;
  expiresAt: Date | null;
  createdAt: Date;
  author: { id: string; username: string; avatarColor: string; karma: number };
  category: { slug: string; name: string; icon: string } | null;
  store: { slug: string; name: string; domain: string | null } | null;
  area: { slug: string; name: string } | null;
  viewerVote: number;
  viewerBookmarked: boolean;
}

const DEFAULT_PER_PAGE = 20;

/** Columns shared by every deal listing query. */
function dealSelection(viewerId?: string | null) {
  return {
    id: deals.id,
    slug: deals.slug,
    title: deals.title,
    description: deals.description,
    url: deals.url,
    imageUrl: deals.imageUrl,
    priceCents: deals.priceCents,
    originalPriceCents: deals.originalPriceCents,
    priceLabel: deals.priceLabel,
    couponCode: deals.couponCode,
    dealType: deals.dealType,
    location: deals.location,
    status: deals.status,
    isPinned: deals.isPinned,
    upvotes: deals.upvotes,
    downvotes: deals.downvotes,
    score: deals.score,
    commentCount: deals.commentCount,
    clickCount: deals.clickCount,
    startsAt: deals.startsAt,
    expiresAt: deals.expiresAt,
    createdAt: deals.createdAt,
    authorId: users.id,
    authorUsername: users.username,
    authorColor: users.avatarColor,
    authorKarma: users.karma,
    categorySlug: categories.slug,
    categoryName: categories.name,
    categoryIcon: categories.icon,
    storeSlug: stores.slug,
    storeName: stores.name,
    storeDomain: stores.domain,
    areaSlug: areas.slug,
    areaName: areas.name,
    viewerVote: viewerId
      ? sql<number>`coalesce((
          select v.value from ${dealVotes} v
          where v.deal_id = ${deals.id} and v.user_id = ${viewerId}
        ), 0)`.as("viewer_vote")
      : sql<number>`0`.as("viewer_vote"),
    viewerBookmarked: viewerId
      ? sql<boolean>`exists(
          select 1 from ${bookmarks} b
          where b.deal_id = ${deals.id} and b.user_id = ${viewerId}
        )`.as("viewer_bookmarked")
      : sql<boolean>`false`.as("viewer_bookmarked"),
  };
}

type DealRow = Awaited<ReturnType<typeof runDealQuery>>[number];

function mapDeal(row: DealRow): DealListItem {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    url: row.url,
    imageUrl: row.imageUrl,
    priceCents: row.priceCents,
    originalPriceCents: row.originalPriceCents,
    priceLabel: row.priceLabel,
    couponCode: row.couponCode,
    dealType: row.dealType,
    location: row.location,
    status: row.status,
    isPinned: row.isPinned,
    upvotes: row.upvotes,
    downvotes: row.downvotes,
    score: row.score,
    commentCount: row.commentCount,
    clickCount: row.clickCount,
    startsAt: row.startsAt,
    expiresAt: row.expiresAt,
    createdAt: row.createdAt,
    author: {
      id: row.authorId,
      username: row.authorUsername,
      avatarColor: row.authorColor,
      karma: row.authorKarma,
    },
    category: row.categorySlug
      ? { slug: row.categorySlug, name: row.categoryName!, icon: row.categoryIcon! }
      : null,
    store: row.storeSlug
      ? { slug: row.storeSlug, name: row.storeName!, domain: row.storeDomain }
      : null,
    area: row.areaSlug ? { slug: row.areaSlug, name: row.areaName! } : null,
    viewerVote: Number(row.viewerVote ?? 0),
    viewerBookmarked: Boolean(row.viewerBookmarked),
  };
}

function buildConditions(filters: DealFilters) {
  const conditions = [ne(deals.status, "removed")];

  if (filters.activeOnly) {
    conditions.push(eq(deals.status, "active"));
    conditions.push(
      or(sql`${deals.expiresAt} is null`, gt(deals.expiresAt, sql`now()`))!,
    );
  }
  if (filters.categorySlug) conditions.push(eq(categories.slug, filters.categorySlug));
  if (filters.storeSlug) conditions.push(eq(stores.slug, filters.storeSlug));
  if (filters.areaSlug) conditions.push(eq(areas.slug, filters.areaSlug));
  if (filters.authorId) conditions.push(eq(deals.authorId, filters.authorId));
  if (filters.dealType) {
    conditions.push(
      filters.dealType === "online"
        ? inArray(deals.dealType, ["online", "both"])
        : filters.dealType === "instore"
          ? inArray(deals.dealType, ["instore", "both"])
          : eq(deals.dealType, filters.dealType),
    );
  }
  if (filters.withinDays) {
    conditions.push(
      gte(deals.createdAt, sql`now() - ${`${filters.withinDays} days`}::interval`),
    );
  }
  if (filters.tagSlug) {
    conditions.push(
      sql`exists(
        select 1 from ${dealTags} dt
        join ${tags} t on t.id = dt.tag_id
        where dt.deal_id = ${deals.id} and t.slug = ${filters.tagSlug}
      )`,
    );
  }
  if (filters.bookmarkedBy) {
    conditions.push(
      sql`exists(
        select 1 from ${bookmarks} b
        where b.deal_id = ${deals.id} and b.user_id = ${filters.bookmarkedBy}
      )`,
    );
  }
  if (filters.search) {
    const term = filters.search.trim();
    if (term) {
      // Full-text first (handles stemming + ranking), with a trailing ILIKE so
      // partial product codes like "RTX 40" still match.
      conditions.push(
        or(
          sql`to_tsvector('english', ${deals.title} || ' ' || coalesce(${deals.description}, ''))
              @@ websearch_to_tsquery('english', ${term})`,
          sql`${deals.title} ilike ${`%${term}%`}`,
        )!,
      );
    }
  }

  return and(...conditions);
}

function orderFor(sort: DealSort) {
  switch (sort) {
    case "new":
      return [desc(deals.createdAt)];
    case "top":
      return [desc(deals.score), desc(deals.createdAt)];
    case "discussed":
      return [desc(deals.commentCount), desc(deals.createdAt)];
    case "expiring":
      return [asc(deals.expiresAt)];
    case "hot":
    default:
      return [desc(deals.isPinned), desc(deals.hotScore)];
  }
}

async function runDealQuery(filters: DealFilters) {
  const sort = filters.sort ?? "hot";
  const perPage = filters.perPage ?? DEFAULT_PER_PAGE;
  const page = Math.max(1, filters.page ?? 1);

  const conditions = buildConditions(filters);
  const extra =
    sort === "expiring"
      ? and(conditions, isNotNull(deals.expiresAt), gt(deals.expiresAt, sql`now()`))
      : conditions;

  return db
    .select(dealSelection(filters.viewerId))
    .from(deals)
    .innerJoin(users, eq(deals.authorId, users.id))
    .leftJoin(categories, eq(deals.categoryId, categories.id))
    .leftJoin(stores, eq(deals.storeId, stores.id))
    .leftJoin(areas, eq(deals.areaId, areas.id))
    .where(extra)
    .orderBy(...orderFor(sort))
    .limit(perPage)
    .offset((page - 1) * perPage);
}

export async function getDeals(filters: DealFilters): Promise<DealListItem[]> {
  const rows = await runDealQuery(filters);
  return rows.map(mapDeal);
}

export async function countDeals(filters: DealFilters): Promise<number> {
  const conditions = buildConditions(filters);
  const extra =
    filters.sort === "expiring"
      ? and(conditions, isNotNull(deals.expiresAt), gt(deals.expiresAt, sql`now()`))
      : conditions;

  const rows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(deals)
    .innerJoin(users, eq(deals.authorId, users.id))
    .leftJoin(categories, eq(deals.categoryId, categories.id))
    .leftJoin(stores, eq(deals.storeId, stores.id))
    .leftJoin(areas, eq(deals.areaId, areas.id))
    .where(extra);

  return rows[0]?.count ?? 0;
}

export async function getDealBySlug(
  slug: string,
  viewerId?: string | null,
): Promise<DealListItem | null> {
  const rows = await db
    .select(dealSelection(viewerId))
    .from(deals)
    .innerJoin(users, eq(deals.authorId, users.id))
    .leftJoin(categories, eq(deals.categoryId, categories.id))
    .leftJoin(stores, eq(deals.storeId, stores.id))
    .leftJoin(areas, eq(deals.areaId, areas.id))
    .where(eq(deals.slug, slug))
    .limit(1);

  const row = rows[0];
  return row ? mapDeal(row) : null;
}

export async function getDealTags(dealId: string) {
  return db
    .select({ slug: tags.slug, name: tags.name })
    .from(dealTags)
    .innerJoin(tags, eq(dealTags.tagId, tags.id))
    .where(eq(dealTags.dealId, dealId));
}

export async function getRelatedDeals(
  deal: Pick<DealListItem, "id" | "category" | "store">,
  viewerId?: string | null,
  limit = 5,
): Promise<DealListItem[]> {
  const rows = await db
    .select(dealSelection(viewerId))
    .from(deals)
    .innerJoin(users, eq(deals.authorId, users.id))
    .leftJoin(categories, eq(deals.categoryId, categories.id))
    .leftJoin(stores, eq(deals.storeId, stores.id))
    .leftJoin(areas, eq(deals.areaId, areas.id))
    .where(
      and(
        ne(deals.id, deal.id),
        ne(deals.status, "removed"),
        or(
          deal.category ? eq(categories.slug, deal.category.slug) : sql`false`,
          deal.store ? eq(stores.slug, deal.store.slug) : sql`false`,
        )!,
      ),
    )
    .orderBy(desc(deals.hotScore))
    .limit(limit);

  return rows.map(mapDeal);
}

/* -------------------------------------------------------------------------- */
/*                                  Comments                                  */
/* -------------------------------------------------------------------------- */

export interface CommentNode {
  id: string;
  body: string;
  score: number;
  upvotes: number;
  downvotes: number;
  depth: number;
  isDeleted: boolean;
  createdAt: Date;
  parentId: string | null;
  author: { id: string; username: string; avatarColor: string; karma: number };
  viewerVote: number;
  isOp: boolean;
  children: CommentNode[];
}

export async function getComments(
  dealId: string,
  dealAuthorId: string,
  viewerId?: string | null,
): Promise<CommentNode[]> {
  const rows = await db
    .select({
      id: comments.id,
      body: comments.body,
      score: comments.score,
      upvotes: comments.upvotes,
      downvotes: comments.downvotes,
      depth: comments.depth,
      isDeleted: comments.isDeleted,
      createdAt: comments.createdAt,
      parentId: comments.parentId,
      authorId: users.id,
      authorUsername: users.username,
      authorColor: users.avatarColor,
      authorKarma: users.karma,
      viewerVote: viewerId
        ? sql<number>`coalesce((
            select cv.value from ${commentVotes} cv
            where cv.comment_id = ${comments.id} and cv.user_id = ${viewerId}
          ), 0)`.as("viewer_vote")
        : sql<number>`0`.as("viewer_vote"),
    })
    .from(comments)
    .innerJoin(users, eq(comments.authorId, users.id))
    .where(eq(comments.dealId, dealId))
    .orderBy(desc(comments.score), asc(comments.createdAt));

  const nodes = new Map<string, CommentNode>();
  for (const row of rows) {
    nodes.set(row.id, {
      id: row.id,
      body: row.body,
      score: row.score,
      upvotes: row.upvotes,
      downvotes: row.downvotes,
      depth: row.depth,
      isDeleted: row.isDeleted,
      createdAt: row.createdAt,
      parentId: row.parentId,
      author: {
        id: row.authorId,
        username: row.authorUsername,
        avatarColor: row.authorColor,
        karma: row.authorKarma,
      },
      viewerVote: Number(row.viewerVote ?? 0),
      isOp: row.authorId === dealAuthorId,
      children: [],
    });
  }

  const roots: CommentNode[] = [];
  for (const node of nodes.values()) {
    const parent = node.parentId ? nodes.get(node.parentId) : null;
    if (parent) parent.children.push(node);
    else roots.push(node);
  }
  return roots;
}

/* -------------------------------------------------------------------------- */
/*                                  Taxonomy                                  */
/* -------------------------------------------------------------------------- */

export async function getCategories() {
  return db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.name));
}

export async function getCategoriesWithCounts() {
  return db
    .select({
      id: categories.id,
      slug: categories.slug,
      name: categories.name,
      icon: categories.icon,
      description: categories.description,
      dealCount: sql<number>`count(${deals.id})::int`,
    })
    .from(categories)
    .leftJoin(
      deals,
      and(eq(deals.categoryId, categories.id), ne(deals.status, "removed")),
    )
    .groupBy(categories.id)
    .orderBy(asc(categories.sortOrder), asc(categories.name));
}

export async function getAreas() {
  return db.select().from(areas).orderBy(asc(areas.sortOrder), asc(areas.name));
}

export async function getAreasWithCounts() {
  return db
    .select({
      id: areas.id,
      slug: areas.slug,
      name: areas.name,
      suburbs: areas.suburbs,
      dealCount: sql<number>`count(${deals.id})::int`,
    })
    .from(areas)
    .leftJoin(deals, and(eq(deals.areaId, areas.id), ne(deals.status, "removed")))
    .groupBy(areas.id)
    .orderBy(asc(areas.sortOrder), asc(areas.name));
}

export async function getTopStores(limit = 24) {
  return db
    .select({
      id: stores.id,
      slug: stores.slug,
      name: stores.name,
      domain: stores.domain,
      websiteUrl: stores.websiteUrl,
      dealCount: sql<number>`count(${deals.id})::int`,
    })
    .from(stores)
    .leftJoin(deals, and(eq(deals.storeId, stores.id), ne(deals.status, "removed")))
    .groupBy(stores.id)
    .having(sql`count(${deals.id}) > 0`)
    .orderBy(desc(sql`count(${deals.id})`), asc(stores.name))
    .limit(limit);
}

export async function getStoreBySlug(slug: string) {
  const rows = await db.select().from(stores).where(eq(stores.slug, slug)).limit(1);
  return rows[0] ?? null;
}

export async function getCategoryBySlug(slug: string) {
  const rows = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1);
  return rows[0] ?? null;
}

export async function getAreaBySlug(slug: string) {
  const rows = await db.select().from(areas).where(eq(areas.slug, slug)).limit(1);
  return rows[0] ?? null;
}

export async function getTagBySlug(slug: string) {
  const rows = await db.select().from(tags).where(eq(tags.slug, slug)).limit(1);
  return rows[0] ?? null;
}

export async function getPopularTags(limit = 30) {
  return db
    .select({
      slug: tags.slug,
      name: tags.name,
      dealCount: sql<number>`count(${dealTags.dealId})::int`,
    })
    .from(tags)
    .innerJoin(dealTags, eq(dealTags.tagId, tags.id))
    .groupBy(tags.id)
    .orderBy(desc(sql`count(${dealTags.dealId})`))
    .limit(limit);
}

/* -------------------------------------------------------------------------- */
/*                                    Users                                   */
/* -------------------------------------------------------------------------- */

export async function getUserByUsername(username: string) {
  const rows = await db
    .select({
      id: users.id,
      username: users.username,
      bio: users.bio,
      avatarColor: users.avatarColor,
      karma: users.karma,
      role: users.role,
      homeSuburb: users.homeSuburb,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.usernameLower, username.toLowerCase()))
    .limit(1);
  return rows[0] ?? null;
}

export async function getUserStats(userId: string) {
  const [dealRow] = await db
    .select({
      count: sql<number>`count(*)::int`,
      votes: sql<number>`coalesce(sum(${deals.score}), 0)::int`,
    })
    .from(deals)
    .where(and(eq(deals.authorId, userId), ne(deals.status, "removed")));

  const [commentRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(comments)
    .where(eq(comments.authorId, userId));

  return {
    dealCount: dealRow?.count ?? 0,
    dealVotes: dealRow?.votes ?? 0,
    commentCount: commentRow?.count ?? 0,
  };
}

export async function getUserComments(userId: string, limit = 20) {
  return db
    .select({
      id: comments.id,
      body: comments.body,
      score: comments.score,
      createdAt: comments.createdAt,
      dealSlug: deals.slug,
      dealTitle: deals.title,
    })
    .from(comments)
    .innerJoin(deals, eq(comments.dealId, deals.id))
    .where(and(eq(comments.authorId, userId), eq(comments.isDeleted, false)))
    .orderBy(desc(comments.createdAt))
    .limit(limit);
}

/* -------------------------------------------------------------------------- */
/*                                Notifications                               */
/* -------------------------------------------------------------------------- */

export async function getNotifications(userId: string, limit = 30) {
  // `users` is joined twice conceptually (recipient + actor), so the actor side
  // needs a proper alias rather than a hand-rolled SQL fragment.
  const actor = alias(users, "actor");

  return db
    .select({
      id: notifications.id,
      type: notifications.type,
      excerpt: notifications.excerpt,
      isRead: notifications.isRead,
      createdAt: notifications.createdAt,
      commentId: notifications.commentId,
      dealSlug: deals.slug,
      dealTitle: deals.title,
      actorUsername: actor.username,
      actorColor: actor.avatarColor,
    })
    .from(notifications)
    .leftJoin(deals, eq(notifications.dealId, deals.id))
    .leftJoin(actor, eq(notifications.actorId, actor.id))
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(limit);
}

export async function countUnreadNotifications(userId: string): Promise<number> {
  const rows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
  return rows[0]?.count ?? 0;
}

/* -------------------------------------------------------------------------- */
/*                              Homepage extras                               */
/* -------------------------------------------------------------------------- */

export async function getSiteStats() {
  const [row] = await db
    .select({
      deals: sql<number>`count(*) filter (where ${deals.status} <> 'removed')::int`,
      today: sql<number>`count(*) filter (where ${deals.createdAt} > now() - interval '24 hours')::int`,
    })
    .from(deals);

  const [userRow] = await db.select({ count: sql<number>`count(*)::int` }).from(users);

  return {
    deals: row?.deals ?? 0,
    today: row?.today ?? 0,
    members: userRow?.count ?? 0,
  };
}
