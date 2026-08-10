import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Deployment smoke check. Deliberately reports only counts and flags — never
 * the connection string, the driver host, or anything else worth leaking.
 */
export async function GET() {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      {
        status: "error",
        database: "unconfigured",
        hint: "Set DATABASE_URL in your Vercel project settings, then redeploy.",
      },
      { status: 503 },
    );
  }

  try {
    const [row] = await db
      .select({
        deals: sql<number>`(select count(*) from deals)::int`,
        users: sql<number>`(select count(*) from users)::int`,
        categories: sql<number>`(select count(*) from categories)::int`,
        areas: sql<number>`(select count(*) from areas)::int`,
      })
      .from(sql`(select 1) as probe`);

    const seeded = (row?.categories ?? 0) > 0;

    return NextResponse.json({
      status: "ok",
      database: "connected",
      schema: "ready",
      counts: row,
      // A schema with no categories means migrations ran but nothing has been
      // loaded — the site works, it just has nothing to show yet.
      hint: seeded
        ? undefined
        : "Schema is in place but empty. Post a deal, or redeploy with SEED_DEMO_DATA=true for sample content.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const missingTables = /relation .* does not exist/i.test(message);

    return NextResponse.json(
      {
        status: "error",
        database: missingTables ? "connected" : "unreachable",
        schema: missingTables ? "missing" : "unknown",
        hint: missingTables
          ? "Tables have not been created. Redeploy — the build applies migrations — or run `npm run db:push` locally against this database."
          : "Could not reach the database. Check DATABASE_URL and that the Neon project is not suspended.",
      },
      { status: 503 },
    );
  }
}
