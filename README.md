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
npm run build                  # creates the tables (runs migrations first)
npm run db:seed                # optional: 45 sample deals + demo accounts
npm run dev
```

`npm run build` applies any pending migrations before building, so the tables
are created for you. To do it without a build, run `npm run db:migrate`.

Open http://localhost:3000.

If you seeded, sign in as any of the named demo accounts with the password
`password123` — `bondi_bargains` is an admin, `newtownnick` is a moderator.

### Environment variables

| Variable | Required | What it's for |
| --- | --- | --- |
| `DATABASE_URL` | yes | Postgres connection string. Use Neon's **pooled** connection in production. |
| `NEXT_PUBLIC_SITE_URL` | no | Canonical URL for RSS, sitemap and OG tags. On Vercel it falls back to the deployment URL. Set it once you have a custom domain. |
| `AUTH_SECRET` | no | Extra salt for session-token hashing. Sessions are secure without it — the token itself is 256 bits of entropy — but set it if you like: `openssl rand -base64 48`. |
| `SEED_DEMO_DATA` | no | Set to `true` to load the 45 sample deals on deploy, but only if the database has no deals yet. |
| `DB_DRIVER` | no | Force `neon` or `pg` instead of inferring from the host. |

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build and serve |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run db:migrate` | Apply pending migrations (the build does this too) |
| `npm run db:generate` | Generate a new migration after changing the schema |
| `npm run db:push` | Push the schema directly, skipping migrations (dev only) |
| `npm run db:seed` | Wipe and reload the sample dataset |
| `npm run db:studio` | Drizzle Studio |

---

## Deploying to Vercel + Neon

**1. Create the Neon database.** In the [Neon console](https://console.neon.tech),
create a project — pick the `ap-southeast-2` (Sydney) region so queries don't
cross the Pacific. From **Connection Details**, copy the **pooled** connection
string (the host contains `-pooler`).

**2. Push this repo to GitHub**, then import it in Vercel. The framework preset
and build settings are detected automatically, and `vercel.json` pins the
functions to Sydney (`syd1`).

**3. Add one environment variable** in Vercel under *Settings → Environment
Variables*:

```
DATABASE_URL = postgresql://…-pooler.ap-southeast-2.aws.neon.tech/neondb?sslmode=require
```

That's the only required one. `NEXT_PUBLIC_SITE_URL` falls back to the Vercel
deployment URL, and `AUTH_SECRET` is optional — set both later if you add a
custom domain.

**4. Deploy.** That's it. The build applies the database migrations before
compiling, so the tables and the reference data (16 categories, 14 Sydney
areas) are created on the first deploy. Re-deploys are idempotent, and a
database that already has tables — from an earlier `db:push`, say — is detected
and baselined rather than clobbered.

**5. Claim your admin account.** Register the first account on the live site
and it is made an admin automatically, which unlocks the moderation controls on
every deal and comment.

Check `/api/health` at any point for a plain-English status of the database
connection, the schema and the row counts.

### Want the sample deals on the live site?

Add `SEED_DEMO_DATA=true` to the Vercel environment variables and redeploy. It
only fires when the database has no deals, so it can never overwrite real
content.

Worth knowing before you do: the sample deals and the accounts that "posted"
them are invented. They make a new install look alive, but they are fabricated
posts attributed to people who don't exist — fine for a private demo, misleading
if the site is public. An empty site is a perfectly good starting point; post a
real deal and you're away.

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
the other, or the ranking will shift the first time somebody votes.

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
