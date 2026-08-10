"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { dealTags, deals, stores, tags } from "@/lib/db/schema";
import { recomputeKarma } from "@/lib/db/sql-helpers";
import { hotScore } from "@/lib/ranking";
import { createId, hostnameOf, slugify } from "@/lib/utils";
import { dealSchema, fieldErrors, reportSchema } from "@/lib/validation";

import type { FormState } from "./types";

/** New posters can't flood the front page. */
const RATE_LIMIT_WINDOW_MINUTES = 10;
const RATE_LIMIT_MAX_DEALS = 3;

async function uniqueSlug(title: string): Promise<string> {
  const base = slugify(title, 110);
  const existing = await db
    .select({ slug: deals.slug })
    .from(deals)
    .where(sql`${deals.slug} = ${base} or ${deals.slug} like ${`${base}-%`}`);

  if (existing.length === 0) return base;

  const taken = new Set(existing.map((row) => row.slug));
  if (!taken.has(base)) return base;

  for (let i = 2; i < 500; i++) {
    const candidate = `${base}-${i}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${base}-${createId(4)}`;
}

/** Finds a store by name, creating it on first use so the directory self-builds. */
async function resolveStoreId(
  storeName: string | undefined,
  url: string | undefined,
): Promise<number | null> {
  const name = storeName?.trim();
  if (!name) return null;

  const slug = slugify(name, 60);
  const existing = await db
    .select({ id: stores.id })
    .from(stores)
    .where(eq(stores.slug, slug))
    .limit(1);

  if (existing[0]) return existing[0].id;

  const inserted = await db
    .insert(stores)
    .values({ slug, name, domain: hostnameOf(url), websiteUrl: url ? `https://${hostnameOf(url)}` : null })
    .returning({ id: stores.id });

  return inserted[0]?.id ?? null;
}

async function resolveTagIds(input: string | undefined): Promise<number[]> {
  if (!input) return [];
  const names = Array.from(
    new Set(
      input
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 6),
    ),
  );
  if (names.length === 0) return [];

  const ids: number[] = [];
  for (const name of names) {
    const slug = slugify(name, 40);
    if (!slug) continue;
    const existing = await db
      .select({ id: tags.id })
      .from(tags)
      .where(eq(tags.slug, slug))
      .limit(1);
    if (existing[0]) {
      ids.push(existing[0].id);
      continue;
    }
    const inserted = await db
      .insert(tags)
      .values({ slug, name: name.slice(0, 48) })
      .returning({ id: tags.id });
    if (inserted[0]) ids.push(inserted[0].id);
  }
  return ids;
}

export async function createDealAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, errors: { form: "Sign in to post a deal" } };

  const raw = Object.fromEntries(formData.entries());
  const parsed = dealSchema.safeParse({
    title: raw.title,
    url: raw.url,
    imageUrl: raw.imageUrl,
    description: raw.description,
    price: raw.price,
    originalPrice: raw.originalPrice,
    priceLabel: raw.priceLabel,
    couponCode: raw.couponCode,
    dealType: raw.dealType,
    categoryId: raw.categoryId,
    storeName: raw.storeName,
    areaId: raw.areaId === "" ? undefined : raw.areaId,
    location: raw.location,
    expiresAt: raw.expiresAt,
    tags: raw.tags,
  });

  const values = Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [k, typeof v === "string" ? v : ""]),
  );

  if (!parsed.success) {
    return { ok: false, errors: fieldErrors(parsed.error), values };
  }

  const [recent] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(deals)
    .where(
      and(
        eq(deals.authorId, user.id),
        sql`${deals.createdAt} > now() - ${`${RATE_LIMIT_WINDOW_MINUTES} minutes`}::interval`,
      ),
    );

  if ((recent?.count ?? 0) >= RATE_LIMIT_MAX_DEALS) {
    return {
      ok: false,
      errors: {
        form: `You've posted ${RATE_LIMIT_MAX_DEALS} deals in the last ${RATE_LIMIT_WINDOW_MINUTES} minutes. Give it a moment.`,
      },
      values,
    };
  }

  const data = parsed.data;
  const slug = await uniqueSlug(data.title);
  const dealId = createId();
  const now = new Date();
  const storeId = await resolveStoreId(data.storeName, data.url);

  await db.insert(deals).values({
    id: dealId,
    slug,
    title: data.title,
    description: data.description ?? null,
    url: data.url ?? null,
    imageUrl: data.imageUrl ?? null,
    priceCents: data.price ?? null,
    originalPriceCents: data.originalPrice ?? null,
    priceLabel: data.priceLabel || null,
    couponCode: data.couponCode || null,
    dealType: data.dealType,
    authorId: user.id,
    categoryId: data.categoryId,
    storeId,
    areaId: data.areaId ?? null,
    location: data.location || null,
    expiresAt: data.expiresAt ?? null,
    // The poster's own deal starts at +1, same as OzBargain.
    upvotes: 1,
    score: 1,
    hotScore: hotScore(1, now),
    createdAt: now,
    updatedAt: now,
  });

  await db.execute(
    sql`insert into deal_votes (deal_id, user_id, value) values (${dealId}, ${user.id}, 1)
        on conflict do nothing`,
  );

  const tagIds = await resolveTagIds(data.tags);
  if (tagIds.length > 0) {
    await db.insert(dealTags).values(tagIds.map((tagId) => ({ dealId, tagId })));
  }

  if (storeId) {
    await db
      .update(stores)
      .set({ dealCount: sql`${stores.dealCount} + 1` })
      .where(eq(stores.id, storeId));
  }

  await db.execute(recomputeKarma(user.id));

  revalidatePath("/");
  revalidatePath("/new");
  redirect(`/deals/${slug}`);
}

/** Owner (or a moderator) marks a deal expired / sold out / back to active. */
export async function setDealStatusAction(
  dealId: string,
  status: "active" | "expired" | "soldout",
): Promise<{ ok: boolean; message?: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Sign in first" };

  const rows = await db
    .select({ authorId: deals.authorId, slug: deals.slug })
    .from(deals)
    .where(eq(deals.id, dealId))
    .limit(1);

  const deal = rows[0];
  if (!deal) return { ok: false, message: "Deal not found" };

  const isStaff = user.role === "moderator" || user.role === "admin";
  if (deal.authorId !== user.id && !isStaff) {
    return { ok: false, message: "Only the poster can change this" };
  }

  await db
    .update(deals)
    .set({ status, updatedAt: new Date() })
    .where(eq(deals.id, dealId));

  revalidatePath(`/deals/${deal.slug}`);
  revalidatePath("/");
  return { ok: true, message: `Deal marked ${status}` };
}

export async function deleteDealAction(dealId: string): Promise<{ ok: boolean; message?: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Sign in first" };

  const rows = await db
    .select({ authorId: deals.authorId, slug: deals.slug })
    .from(deals)
    .where(eq(deals.id, dealId))
    .limit(1);

  const deal = rows[0];
  if (!deal) return { ok: false, message: "Deal not found" };

  const isStaff = user.role === "moderator" || user.role === "admin";
  if (deal.authorId !== user.id && !isStaff) {
    return { ok: false, message: "Only the poster can remove this" };
  }

  await db.update(deals).set({ status: "removed" }).where(eq(deals.id, dealId));
  await db.execute(recomputeKarma(deal.authorId));

  revalidatePath("/");
  revalidatePath(`/deals/${deal.slug}`);
  return { ok: true, message: "Deal removed" };
}

/** Fire-and-forget counter behind the "Go to deal" button. */
export async function trackDealClickAction(dealId: string): Promise<void> {
  await db
    .update(deals)
    .set({ clickCount: sql`${deals.clickCount} + 1` })
    .where(eq(deals.id, dealId));
}

export async function reportAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, errors: { form: "Sign in to report a deal" } };

  const parsed = reportSchema.safeParse({
    dealId: String(formData.get("dealId") ?? "") || undefined,
    commentId: String(formData.get("commentId") ?? "") || undefined,
    reason: String(formData.get("reason") ?? ""),
    detail: String(formData.get("detail") ?? ""),
  });

  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };

  await db.execute(
    sql`insert into reports (id, deal_id, comment_id, reporter_id, reason, detail)
        values (${createId()}, ${parsed.data.dealId ?? null}, ${parsed.data.commentId ?? null},
                ${user.id}, ${parsed.data.reason}, ${parsed.data.detail ?? null})`,
  );

  return { ok: true, message: "Thanks — a moderator will take a look." };
}
