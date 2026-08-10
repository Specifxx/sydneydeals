import { relations, sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  pgTable,
  primaryKey,
  real,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

/* -------------------------------------------------------------------------- */
/*                                    Users                                   */
/* -------------------------------------------------------------------------- */

export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(),
    username: varchar("username", { length: 32 }).notNull(),
    usernameLower: varchar("username_lower", { length: 32 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    passwordHash: text("password_hash").notNull(),
    bio: varchar("bio", { length: 280 }),
    avatarColor: varchar("avatar_color", { length: 16 }).notNull().default("blue"),
    /** Sum of net votes across the user's deals + comments. Denormalised. */
    karma: integer("karma").notNull().default(0),
    role: varchar("role", { length: 16 }).notNull().default("member"), // member | moderator | admin
    homeSuburb: varchar("home_suburb", { length: 64 }),
    isBanned: boolean("is_banned").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("users_username_lower_idx").on(t.usernameLower),
    uniqueIndex("users_email_idx").on(t.email),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    /** SHA-256 hash of the opaque token handed to the browser. */
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("sessions_user_id_idx").on(t.userId)],
);

/* -------------------------------------------------------------------------- */
/*                            Taxonomy: categories                            */
/* -------------------------------------------------------------------------- */

export const categories = pgTable(
  "categories",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    slug: varchar("slug", { length: 64 }).notNull(),
    name: varchar("name", { length: 64 }).notNull(),
    /** lucide-react icon name rendered by the Icon component. */
    icon: varchar("icon", { length: 32 }).notNull().default("Tag"),
    description: varchar("description", { length: 200 }),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [uniqueIndex("categories_slug_idx").on(t.slug)],
);

/* -------------------------------------------------------------------------- */
/*                              Taxonomy: stores                              */
/* -------------------------------------------------------------------------- */

export const stores = pgTable(
  "stores",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    slug: varchar("slug", { length: 64 }).notNull(),
    name: varchar("name", { length: 96 }).notNull(),
    websiteUrl: text("website_url"),
    /** Domain used to resolve a favicon for the store chip. */
    domain: varchar("domain", { length: 128 }),
    dealCount: integer("deal_count").notNull().default(0),
  },
  (t) => [uniqueIndex("stores_slug_idx").on(t.slug)],
);

/* -------------------------------------------------------------------------- */
/*                     Taxonomy: Sydney areas (the local bit)                 */
/* -------------------------------------------------------------------------- */

/**
 * Sydney regions — the thing that makes this not-OzBargain. Every in-store deal
 * is pinned to a region so people can filter to bargains they can actually get to.
 */
export const areas = pgTable(
  "areas",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    slug: varchar("slug", { length: 64 }).notNull(),
    name: varchar("name", { length: 64 }).notNull(),
    /** Comma separated example suburbs, shown as a subtitle. */
    suburbs: text("suburbs"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [uniqueIndex("areas_slug_idx").on(t.slug)],
);

/* -------------------------------------------------------------------------- */
/*                                    Deals                                   */
/* -------------------------------------------------------------------------- */

export const deals = pgTable(
  "deals",
  {
    id: text("id").primaryKey(),
    slug: varchar("slug", { length: 140 }).notNull(),
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description"),
    url: text("url"),
    imageUrl: text("image_url"),

    /** Prices stored in cents to avoid float drift. */
    priceCents: integer("price_cents"),
    originalPriceCents: integer("original_price_cents"),
    /** Free-form label used when a price does not apply, e.g. "50% off sitewide". */
    priceLabel: varchar("price_label", { length: 48 }),
    couponCode: varchar("coupon_code", { length: 64 }),

    /** online | instore | both */
    dealType: varchar("deal_type", { length: 16 }).notNull().default("online"),

    authorId: text("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    categoryId: integer("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    storeId: integer("store_id").references(() => stores.id, { onDelete: "set null" }),
    areaId: integer("area_id").references(() => areas.id, { onDelete: "set null" }),
    /** Specific venue/suburb for in-store deals, e.g. "Broadway Shopping Centre". */
    location: varchar("location", { length: 120 }),

    upvotes: integer("upvotes").notNull().default(0),
    downvotes: integer("downvotes").notNull().default(0),
    /** upvotes - downvotes, denormalised for cheap sorting. */
    score: integer("score").notNull().default(0),
    commentCount: integer("comment_count").notNull().default(0),
    clickCount: integer("click_count").notNull().default(0),
    /** Reddit-style time-decayed ranking, recomputed on every vote. */
    hotScore: real("hot_score").notNull().default(0),

    startsAt: timestamp("starts_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    /** active | expired | soldout | removed */
    status: varchar("status", { length: 16 }).notNull().default("active"),
    isPinned: boolean("is_pinned").notNull().default(false),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("deals_slug_idx").on(t.slug),
    index("deals_hot_idx").on(t.hotScore.desc()),
    index("deals_created_idx").on(t.createdAt.desc()),
    index("deals_score_idx").on(t.score.desc()),
    index("deals_author_idx").on(t.authorId),
    index("deals_category_idx").on(t.categoryId),
    index("deals_store_idx").on(t.storeId),
    index("deals_area_idx").on(t.areaId),
    index("deals_status_idx").on(t.status),
    index("deals_search_idx").using(
      "gin",
      sql`to_tsvector('english', ${t.title} || ' ' || coalesce(${t.description}, ''))`,
    ),
  ],
);

export const dealVotes = pgTable(
  "deal_votes",
  {
    dealId: text("deal_id")
      .notNull()
      .references(() => deals.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** 1 or -1 */
    value: smallint("value").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.dealId, t.userId] }),
    index("deal_votes_user_idx").on(t.userId),
  ],
);

/* -------------------------------------------------------------------------- */
/*                                    Tags                                    */
/* -------------------------------------------------------------------------- */

export const tags = pgTable(
  "tags",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    slug: varchar("slug", { length: 48 }).notNull(),
    name: varchar("name", { length: 48 }).notNull(),
  },
  (t) => [uniqueIndex("tags_slug_idx").on(t.slug)],
);

export const dealTags = pgTable(
  "deal_tags",
  {
    dealId: text("deal_id")
      .notNull()
      .references(() => deals.id, { onDelete: "cascade" }),
    tagId: integer("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.dealId, t.tagId] }), index("deal_tags_tag_idx").on(t.tagId)],
);

/* -------------------------------------------------------------------------- */
/*                                  Comments                                  */
/* -------------------------------------------------------------------------- */

export const comments = pgTable(
  "comments",
  {
    id: text("id").primaryKey(),
    dealId: text("deal_id")
      .notNull()
      .references(() => deals.id, { onDelete: "cascade" }),
    authorId: text("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    parentId: text("parent_id"),
    body: text("body").notNull(),
    upvotes: integer("upvotes").notNull().default(0),
    downvotes: integer("downvotes").notNull().default(0),
    score: integer("score").notNull().default(0),
    depth: smallint("depth").notNull().default(0),
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("comments_deal_idx").on(t.dealId),
    index("comments_author_idx").on(t.authorId),
    index("comments_parent_idx").on(t.parentId),
  ],
);

export const commentVotes = pgTable(
  "comment_votes",
  {
    commentId: text("comment_id")
      .notNull()
      .references(() => comments.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    value: smallint("value").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.commentId, t.userId] })],
);

/* -------------------------------------------------------------------------- */
/*                          Bookmarks / notifications                         */
/* -------------------------------------------------------------------------- */

export const bookmarks = pgTable(
  "bookmarks",
  {
    dealId: text("deal_id")
      .notNull()
      .references(() => deals.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.dealId, t.userId] }),
    index("bookmarks_user_idx").on(t.userId, t.createdAt.desc()),
  ],
);

export const notifications = pgTable(
  "notifications",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** comment_reply | deal_comment */
    type: varchar("type", { length: 32 }).notNull(),
    actorId: text("actor_id").references(() => users.id, { onDelete: "set null" }),
    dealId: text("deal_id").references(() => deals.id, { onDelete: "cascade" }),
    commentId: text("comment_id"),
    excerpt: varchar("excerpt", { length: 200 }),
    isRead: boolean("is_read").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("notifications_user_idx").on(t.userId, t.createdAt.desc())],
);

export const reports = pgTable(
  "reports",
  {
    id: text("id").primaryKey(),
    dealId: text("deal_id").references(() => deals.id, { onDelete: "cascade" }),
    commentId: text("comment_id"),
    reporterId: text("reporter_id").references(() => users.id, { onDelete: "set null" }),
    reason: varchar("reason", { length: 32 }).notNull(),
    detail: varchar("detail", { length: 500 }),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("reports_deal_idx").on(t.dealId)],
);

/* -------------------------------------------------------------------------- */
/*                                  Relations                                 */
/* -------------------------------------------------------------------------- */

export const usersRelations = relations(users, ({ many }) => ({
  deals: many(deals),
  comments: many(comments),
  bookmarks: many(bookmarks),
}));

export const dealsRelations = relations(deals, ({ one, many }) => ({
  author: one(users, { fields: [deals.authorId], references: [users.id] }),
  category: one(categories, { fields: [deals.categoryId], references: [categories.id] }),
  store: one(stores, { fields: [deals.storeId], references: [stores.id] }),
  area: one(areas, { fields: [deals.areaId], references: [areas.id] }),
  comments: many(comments),
  dealTags: many(dealTags),
}));

export const commentsRelations = relations(comments, ({ one }) => ({
  deal: one(deals, { fields: [comments.dealId], references: [deals.id] }),
  author: one(users, { fields: [comments.authorId], references: [users.id] }),
}));

export const dealTagsRelations = relations(dealTags, ({ one }) => ({
  deal: one(deals, { fields: [dealTags.dealId], references: [deals.id] }),
  tag: one(tags, { fields: [dealTags.tagId], references: [tags.id] }),
}));

/* -------------------------------------------------------------------------- */
/*                                Inferred types                              */
/* -------------------------------------------------------------------------- */

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Deal = typeof deals.$inferSelect;
export type NewDeal = typeof deals.$inferInsert;
export type Comment = typeof comments.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Store = typeof stores.$inferSelect;
export type Area = typeof areas.$inferSelect;
export type Tag = typeof tags.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
