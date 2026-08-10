# SydneyDeals

A community-driven bargain board for Sydney — post a deal, everyone votes, the
best stuff rises. Think OzBargain, but scoped to Sydney and with every in-store
deal pinned to a part of the city, so you only see bargains you can actually get
to.

Built with Next.js 15 (App Router), React 19, Tailwind CSS v4, Drizzle ORM and
Neon Postgres. Deploys to Vercel.

---

## What's in it

**Deals**

- Post a deal with price, "was" price, coupon code, image, expiry and tags
- Automatic discount calculation and savings display
- Online / in-store / both, with in-store deals pinned to a Sydney area
- Deal statuses: active, expired, sold out — expiry countdowns on every card
- Outbound click tracking via a redirect endpoint
- Owner and moderator controls: mark expired, mark sold out, remove

**Ranking and browsing**

- Reddit-style time-decayed **hot** ranking, recomputed in SQL on every vote
- Sort by hot, new, top, most discussed, or ending soon
- Browse by category, Sydney area, store, tag or author
- Postgres full-text search (with stemming) plus a partial-match fallback so
  model numbers like `WH-1000` still hit
- Paginated everywhere

**Community**

- Register / sign in with scrypt-hashed passwords and httpOnly session cookies
- Up/downvote deals and comments; one vote each, no voting on your own posts
- Threaded comments with collapsing, replies, soft delete and a 15-minute edit
  window
- Karma derived from the net votes on everything you've posted
- Bookmarks, notifications for replies, and deal reporting

**The rest**

- Light / dark / system theming with no flash on load
- Responsive down to 390px with a thumb-reachable mobile nav
- RSS feed, dynamic sitemap, robots.txt, Open Graph metadata and
  `Product` structured data on every deal

---

## Running it locally

You need Node 20+ and a Postgres database. Either a
[Neon](https://neon.tech) project (what production uses) or a plain local
Postgres — the app picks the right driver automatically from the connection
string.

```bash
npm install
cp .env.example .env.local     # then fill in DATABASE_URL
npm run db:push                # create the tables
npm run db:seed                # optional: 45 sample deals + demo accounts
npm run dev
```

Open http://localhost:3000.

If you seeded, sign in as any of the named demo accounts with the password
`password123` — `bondi_bargains` is an admin, `newtownnick` is a moderator.

### Environment variables

| Variable | Required | What it's for |
| --- | --- | --- |
| `DATABASE_URL` | yes | Postgres connection string. Use Neon's **pooled** connection in production. |
| `NEXT_PUBLIC_SITE_URL` | yes in prod | Canonical URL, used for RSS, sitemap and OG tags. |
| `AUTH_SECRET` | recommended | Extra salt for session-token hashing. Generate with `openssl rand -base64 48`. |
| `DB_DRIVER` | no | Force `neon` or `pg` instead of inferring from the host. |

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build and serve |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run db:push` | Push the schema straight to the database |
| `npm run db:generate` / `db:migrate` | Versioned SQL migrations instead |
| `npm run db:seed` | Wipe and reload the sample dataset |
| `npm run db:studio` | Drizzle Studio |

---

## Deploying to Vercel + Neon

**1. Create the Neon database.** In the [Neon console](https://console.neon.tech),
create a project — pick the `ap-southeast-2` (Sydney) region so queries don't
cross the Pacific. From **Connection Details**, copy the **pooled** connection
string (the host contains `-pooler`).

**2. Push this repo to GitHub**, then import it in Vercel. The framework preset,
build command and output settings are all detected automatically.

**3. Add environment variables** in Vercel under *Settings → Environment
Variables*, for Production, Preview and Development:

```
DATABASE_URL        = postgresql://…-pooler.ap-southeast-2.aws.neon.tech/neondb?sslmode=require
NEXT_PUBLIC_SITE_URL= https://your-domain.com
AUTH_SECRET         = <openssl rand -base64 48>
```

> If you'd rather not copy the string by hand, add the **Neon integration** from
> the Vercel marketplace and it will set `DATABASE_URL` for you.

**4. Create the tables.** Run this once from your machine with the production
connection string in `.env.local`:

```bash
npm run db:push
```

**5. Deploy.** Vercel builds on push. The build itself never touches the
database — the Drizzle client connects lazily on the first query — so a missing
`DATABASE_URL` fails at request time with a clear message rather than breaking
the build.

Optionally run `npm run db:seed` against production if you want the sample deals
to start with. **It truncates every table first**, so don't run it on a database
with real data.

---

## How it's put together

```
src/
  app/                     App Router pages, route handlers, sitemap/robots/RSS
  components/              UI — server components except where interaction needs a client
  lib/
    actions/               Server Actions: auth, deals, votes, comments
    auth/                  scrypt password hashing + session cookies
    db/                    Drizzle schema, queries, SQL helpers, seed data
    ranking.ts             Hot score and Wilson score
    validation.ts          Zod schemas shared by every form
  middleware.ts            Cheap cookie check in front of signed-in-only routes
```

A few decisions worth knowing about:

**Votes are recomputed, not incremented.** Every vote re-derives a deal's
`upvotes`/`downvotes`/`score` from the `deal_votes` table in a single statement,
which also refreshes `hot_score`. Two people voting simultaneously can't drift
the total, and re-running it is a no-op.

**The hot ranking lives in two places, deliberately.** `hotScore()` in
`src/lib/ranking.ts` and the SQL in `src/lib/db/sql-helpers.ts` implement the
same formula — JS for inserts, SQL for vote updates. If you change one, change
the other; there's a test that asserts they agree.

**Voting never re-renders the feed.** The vote buttons hold optimistic state and
reconcile against the score the server returns. Calling `router.refresh()` would
re-run the hot ranking and reshuffle the list under the reader's cursor
mid-click.

**Markdown is rendered without raw HTML.** `react-markdown` skips HTML by
default and links are protocol-checked, so user-submitted descriptions and
comments can't inject script.

**Auth is checked twice.** `middleware.ts` looks for a session cookie and issues
a fast 307 for signed-out visitors; every guarded page then calls
`getCurrentUser()` and redirects on its own, because the middleware can't reach
the database to validate the session.

---

## Licence

MIT.
