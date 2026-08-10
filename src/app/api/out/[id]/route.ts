import { eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/lib/db";
import { deals } from "@/lib/db/schema";
import { safeExternalUrl } from "@/lib/utils";

/**
 * Outbound click tracker. Counts the click, then redirects to the retailer.
 * The target is re-validated here so a stored value can never redirect a user
 * to a `javascript:` or other non-http scheme.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const rows = await db
    .select({ url: deals.url, slug: deals.slug })
    .from(deals)
    .where(eq(deals.id, id))
    .limit(1);

  const deal = rows[0];

  // Fall back relative to the incoming request rather than a configured base —
  // that keeps preview deployments and custom domains pointing at themselves
  // even when NEXT_PUBLIC_SITE_URL is not set.
  if (!deal) return NextResponse.redirect(new URL("/", request.url));

  const target = safeExternalUrl(deal.url);
  if (!target) return NextResponse.redirect(new URL(`/deals/${deal.slug}`, request.url));

  await db
    .update(deals)
    .set({ clickCount: sql`${deals.clickCount} + 1` })
    .where(eq(deals.id, id));

  return NextResponse.redirect(target, { status: 302 });
}
