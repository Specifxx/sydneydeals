import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { drizzle as drizzleNode } from "drizzle-orm/node-postgres";

import * as schema from "./schema";

type Database = NeonHttpDatabase<typeof schema>;

let instance: Database | null = null;

/**
 * Neon in production; plain node-postgres when the connection string points at
 * a local server. That means `docker run postgres` (or a local install) is a
 * complete dev environment — no Neon account needed to run the site.
 *
 * Set DB_DRIVER=neon or DB_DRIVER=pg to override the guess.
 */
function pickDriver(connectionString: string): "neon" | "pg" {
  const override = process.env.DB_DRIVER;
  if (override === "neon" || override === "pg") return override;

  try {
    const host = new URL(connectionString).hostname;
    const isLocal = host === "localhost" || host === "127.0.0.1" || host === "::1";
    return isLocal ? "pg" : "neon";
  } catch {
    return "neon";
  }
}

function getDb(): Database {
  if (instance) return instance;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Add your Neon connection string to .env.local (see .env.example).",
    );
  }

  if (pickDriver(connectionString) === "pg") {
    // The two drivers expose the same query-builder surface for everything this
    // app does; the cast keeps a single `Database` type at every call site.
    instance = drizzleNode(connectionString, { schema }) as unknown as Database;
  } else {
    instance = drizzleNeon(neon(connectionString), { schema });
  }

  return instance;
}

/**
 * Lazy proxy around the Drizzle client. Connecting on first *query* rather than
 * on import means `next build` can compile pages without a database attached —
 * only a request that actually touches data needs DATABASE_URL.
 */
export const db = new Proxy({} as Database, {
  get(_target, property, receiver) {
    const client = getDb();
    const value = Reflect.get(client as object, property, receiver);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

export { schema };
