import { config } from "dotenv";
import { sql } from "drizzle-orm";

config({ path: ".env.local" });
config({ path: ".env" });

import { db } from "./index";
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
} from "./schema";
import { AREAS, CATEGORIES, STORES, USERS } from "./seed-data";
import { SEED_DEALS } from "./seed-deals";
import { hashPassword } from "../auth/password";
import { createId, pickAvatarColor, slugify } from "../utils";

/** Deterministic PRNG so re-seeding produces the same demo site every time. */
function makeRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

const random = makeRandom(20240817);

function pick<T>(items: T[]): T {
  return items[Math.floor(random() * items.length)];
}

const COMMENT_TEMPLATES = [
  "Been waiting for this to drop below ${price}. Ordered.",
  "Just picked one up at {area}. Still plenty on the shelf as of 10 minutes ago.",
  "Careful — the “was” price here is a bit generous. It was {originalHint} in the last sale.",
  "Thanks OP, exactly what I needed this week.",
  "Anyone know if this works with click and collect? Delivery slots are booked out near me.",
  "Went in at lunch, sold out at the CBD store. Try the bigger ones out west.",
  "For anyone deciding: I've had this for two years and it's held up fine. Worth it at this price.",
  "Price beat at The Good Guys worked for me — got it another 5% under.",
  "Not a bad deal but it's been cheaper. I'd wait for the next EOFY sale personally.",
  "Bought two. One for me, one for my mum. Excellent.",
  "Does anyone know how long this runs for? The site doesn't say.",
  "Confirmed working at {area} this morning. Staff didn't blink.",
  "This is the third time it's been at this price this year, so don't panic-buy.",
  "Cheers OP. Grabbed one on the way home from work.",
  "Note that the online price is different to in-store — check before you drive over.",
  "Solid. Got mine delivered next day, no issues.",
  "Careful with sizing on these, they run small. I went up one and it was right.",
  "Been using this for a month. No complaints at all for the money.",
  "Is this a national thing or Sydney only? Asking for a friend in Melbourne.",
  "Perfect timing, mine just died last week.",
];

const REPLY_TEMPLATES = [
  "Same, was about to pay full price yesterday.",
  "Yep, can confirm. Was there an hour ago.",
  "Depends on the store — mine wouldn't do it.",
  "Good tip, thanks.",
  "It's national, but the in-store stock varies a lot by area.",
  "Mine arrived this morning, all good.",
  "Fair point, I'd forgotten about that sale.",
  "Worked for me too.",
  "How long did delivery take for you?",
  "Cheers, saved me a trip.",
];

function fill(template: string, deal: { price?: number; originalPrice?: number }, area: string) {
  return template
    .replace("${price}", deal.price !== undefined ? `$${deal.price}` : "this price")
    .replace(
      "{originalHint}",
      deal.originalPrice ? `about $${Math.round(deal.originalPrice * 0.85)}` : "a bit less",
    )
    .replace("{area}", area);
}

async function main() {
  console.log("→ Clearing existing data…");
  await db.execute(sql`
    truncate table
      ${notifications}, ${commentVotes}, ${comments}, ${bookmarks},
      ${dealVotes}, ${dealTags}, ${deals}, ${tags},
      ${stores}, ${categories}, ${areas}, ${users}
    restart identity cascade
  `);

  console.log("→ Seeding categories, areas and stores…");
  const categoryRows = await db.insert(categories).values(CATEGORIES).returning();
  const areaRows = await db.insert(areas).values(AREAS).returning();
  const storeRows = await db
    .insert(stores)
    .values(
      STORES.map((store) => ({
        ...store,
        websiteUrl: `https://www.${store.domain}`,
      })),
    )
    .returning();

  const categoryBySlug = new Map(categoryRows.map((row) => [row.slug, row]));
  const areaBySlug = new Map(areaRows.map((row) => [row.slug, row]));
  const storeByName = new Map(storeRows.map((row) => [row.name, row]));

  console.log("→ Seeding users…");
  // One shared hash for every demo account — hashing each one is slow and this
  // is throwaway data. The password is `password123`.
  const demoHash = await hashPassword("password123");

  // Every vote below is backed by a real row in deal_votes, so the member pool
  // has to be at least as large as the busiest deal's vote count. Otherwise the
  // first genuine vote would recompute a deal's tally from source and its score
  // would visibly collapse.
  const peakVotes = Math.max(...SEED_DEALS.map((d) => d.votes + (d.downs ?? 0)));
  const fillerCount = Math.max(0, peakVotes + 6 - USERS.length);

  const FILLER_PREFIXES = [
    "harbour", "bondi", "newtown", "parra", "manly", "shire", "chatswood",
    "glebe", "surry", "annandale", "ryde", "penrith", "coogee", "balmain",
    "marrickville", "hurstville", "cronulla", "epping", "rozelle", "erskineville",
  ];
  const FILLER_SUFFIXES = [
    "shopper", "saver", "hunter", "deals", "bargains", "local", "finds", "picks",
  ];

  const fillerUsers = Array.from({ length: fillerCount }, (_, i) => {
    const username = `${FILLER_PREFIXES[i % FILLER_PREFIXES.length]}_${
      FILLER_SUFFIXES[Math.floor(i / FILLER_PREFIXES.length) % FILLER_SUFFIXES.length]
    }${i}`;
    return {
      id: createId(),
      username,
      usernameLower: username.toLowerCase(),
      email: `${username}@example.com`,
      passwordHash: demoHash,
      bio: null,
      homeSuburb: null,
      avatarColor: pickAvatarColor(username),
      role: "member",
      createdAt: new Date(Date.now() - (1 + (i % 300)) * 864e5),
    };
  });

  const curatedUsers = USERS.map((user, index) => ({
    id: createId(),
    username: user.username,
    usernameLower: user.username.toLowerCase(),
    email: `${user.username}@example.com`,
    passwordHash: demoHash,
    bio: user.bio as string | null,
    homeSuburb: user.suburb as string | null,
    avatarColor: pickAvatarColor(user.username),
    role: index === 0 ? "admin" : index === 1 ? "moderator" : "member",
    createdAt: new Date(Date.now() - (400 - index * 17) * 864e5),
  }));

  const allUsers = [...curatedUsers, ...fillerUsers];
  for (let i = 0; i < allUsers.length; i += 200) {
    await db.insert(users).values(allUsers.slice(i, i + 200));
  }

  // Deals and comments only ever come from the hand-written accounts; the
  // filler accounts exist purely so the vote counts are real.
  const userRows = curatedUsers;

  console.log(`→ Seeding ${SEED_DEALS.length} deals…`);
  const now = Date.now();
  const usedSlugs = new Set<string>();

  const dealValues = SEED_DEALS.map((seed, index) => {
    const author = userRows[index % userRows.length];
    const createdAt = new Date(now - seed.ageHours * 3600 * 1000);

    let slug = slugify(seed.title, 110);
    let suffix = 2;
    while (usedSlugs.has(slug)) slug = `${slugify(seed.title, 105)}-${suffix++}`;
    usedSlugs.add(slug);

    return {
      id: createId(),
      slug,
      title: seed.title,
      description: seed.description,
      url: seed.url ?? null,
      // Placeholder imagery — swap for real product shots in production.
      imageUrl: seed.image ? `https://picsum.photos/seed/sydneydeals${index}/600/600` : null,
      priceCents: seed.price !== undefined ? Math.round(seed.price * 100) : null,
      originalPriceCents:
        seed.originalPrice !== undefined ? Math.round(seed.originalPrice * 100) : null,
      priceLabel: seed.priceLabel ?? null,
      couponCode: seed.couponCode ?? null,
      dealType: seed.dealType ?? "online",
      authorId: author.id,
      categoryId: categoryBySlug.get(seed.category)?.id ?? null,
      // Independent venues (a Newtown pub, a Marrickville bakery) have no chain
      // store attached — the area and location carry the "where" instead.
      storeId: seed.store ? (storeByName.get(seed.store)?.id ?? null) : null,
      areaId: seed.area ? (areaBySlug.get(seed.area)?.id ?? null) : null,
      location: seed.location ?? null,
      expiresAt:
        seed.expiresInHours !== undefined
          ? new Date(now + seed.expiresInHours * 3600 * 1000)
          : null,
      status: seed.status ?? "active",
      clickCount: Math.floor(random() * 800),
      createdAt,
      updatedAt: createdAt,
      _seed: seed,
    };
  });

  const dealRows = await db
    .insert(deals)
    .values(dealValues.map(({ _seed, ...rest }) => rest))
    .returning({ id: deals.id, createdAt: deals.createdAt, authorId: deals.authorId });

  console.log("→ Seeding tags…");
  const tagSlugs = new Map<string, string>();
  for (const seed of SEED_DEALS) {
    for (const tag of seed.tags ?? []) {
      const slug = slugify(tag, 40);
      if (slug) tagSlugs.set(slug, tag);
    }
  }
  const tagRows = await db
    .insert(tags)
    .values(Array.from(tagSlugs, ([slug, name]) => ({ slug, name })))
    .returning();
  const tagBySlug = new Map(tagRows.map((row) => [row.slug, row]));

  const dealTagValues: { dealId: string; tagId: number }[] = [];
  dealValues.forEach((deal, index) => {
    for (const tag of deal._seed.tags ?? []) {
      const tagRow = tagBySlug.get(slugify(tag, 40));
      if (tagRow) dealTagValues.push({ dealId: dealRows[index].id, tagId: tagRow.id });
    }
  });
  if (dealTagValues.length > 0) await db.insert(dealTags).values(dealTagValues);

  console.log("→ Seeding votes…");
  const voteValues: { dealId: string; userId: string; value: number }[] = [];
  dealValues.forEach((deal, index) => {
    const dealId = dealRows[index].id;
    const authorId = dealRows[index].authorId;

    // The poster's own upvote is one of the `votes` total, matching what
    // createDealAction does for a real submission.
    const targetUp = Math.max(1, deal._seed.votes) - 1;
    const targetDown = deal._seed.downs ?? 0;

    const eligible = allUsers.filter((u) => u.id !== authorId).sort(() => random() - 0.5);
    voteValues.push({ dealId, userId: authorId, value: 1 });

    for (let i = 0; i < targetUp && i < eligible.length; i++) {
      voteValues.push({ dealId, userId: eligible[i].id, value: 1 });
    }
    for (let i = targetUp; i < targetUp + targetDown && i < eligible.length; i++) {
      voteValues.push({ dealId, userId: eligible[i].id, value: -1 });
    }
  });

  for (let i = 0; i < voteValues.length; i += 500) {
    await db.insert(dealVotes).values(voteValues.slice(i, i + 500));
  }

  console.log("→ Seeding comments…");
  const commentValues: {
    id: string;
    dealId: string;
    authorId: string;
    parentId: string | null;
    body: string;
    depth: number;
    createdAt: Date;
  }[] = [];

  dealValues.forEach((deal, index) => {
    const dealRow = dealRows[index];
    const areaName = deal._seed.area
      ? (areaBySlug.get(deal._seed.area)?.name ?? "Sydney")
      : "Sydney";
    const commentCount = Math.floor(random() * 7) + (deal._seed.votes > 70 ? 3 : 0);

    // Comments have to land between the deal being posted and right now —
    // otherwise a deal posted 3 hours ago ends up with comments dated into the
    // future, which the relative-time formatter renders as "just now".
    const windowMinutes = Math.max(5, (now - dealRow.createdAt.getTime()) / 60000);

    for (let i = 0; i < commentCount; i++) {
      const author = pick(userRows);
      const id = createId();
      const minutesAfter = Math.floor(random() * windowMinutes * 0.9);
      commentValues.push({
        id,
        dealId: dealRow.id,
        authorId: author.id,
        parentId: null,
        body: fill(pick(COMMENT_TEMPLATES), deal._seed, areaName),
        depth: 0,
        createdAt: new Date(dealRow.createdAt.getTime() + minutesAfter * 60000),
      });

      // About a third of top-level comments pick up a reply.
      if (random() < 0.35) {
        const replyAuthor = pick(userRows);
        const replyMinutes = Math.min(
          windowMinutes,
          minutesAfter + 5 + Math.floor(random() * 120),
        );
        commentValues.push({
          id: createId(),
          dealId: dealRow.id,
          authorId: replyAuthor.id,
          parentId: id,
          body: pick(REPLY_TEMPLATES),
          depth: 1,
          createdAt: new Date(dealRow.createdAt.getTime() + replyMinutes * 60000),
        });
      }
    }
  });

  for (let i = 0; i < commentValues.length; i += 500) {
    await db.insert(comments).values(commentValues.slice(i, i + 500));
  }

  console.log("→ Seeding comment votes and bookmarks…");
  const commentVoteValues: { commentId: string; userId: string; value: number }[] = [];
  for (const comment of commentValues) {
    const voterCount = Math.floor(random() * 6);
    const shuffled = [...userRows].sort(() => random() - 0.5).slice(0, voterCount);
    for (const voter of shuffled) {
      if (voter.id === comment.authorId) continue;
      commentVoteValues.push({
        commentId: comment.id,
        userId: voter.id,
        value: random() < 0.85 ? 1 : -1,
      });
    }
  }
  for (let i = 0; i < commentVoteValues.length; i += 500) {
    await db.insert(commentVotes).values(commentVoteValues.slice(i, i + 500));
  }

  const bookmarkValues: { dealId: string; userId: string }[] = [];
  for (const dealRow of dealRows) {
    for (const user of userRows) {
      if (random() < 0.12) bookmarkValues.push({ dealId: dealRow.id, userId: user.id });
    }
  }
  if (bookmarkValues.length > 0) {
    await db.insert(bookmarks).values(bookmarkValues).onConflictDoNothing();
  }

  console.log("→ Recomputing tallies and rankings…");

  // Tallies come straight from the vote rows — the same statement the app runs
  // on every vote — so a real vote later can never make a score jump or collapse.
  await db.execute(sql`
    update deals d set
      upvotes = t.up, downvotes = t.down, score = t.up - t.down
    from (
      select deal_id,
        count(*) filter (where value = 1)::int as up,
        count(*) filter (where value = -1)::int as down
      from deal_votes group by deal_id
    ) t
    where d.id = t.deal_id
  `);

  await db.execute(sql`
    update deals set hot_score =
      (case when score > 0 then 1 when score < 0 then -1 else 0 end)
        * log(greatest(abs(score), 1))
      + (extract(epoch from created_at) - ${Date.UTC(2024, 0, 1) / 1000}) / 45000
  `);

  await db.execute(sql`
    update comments c set
      upvotes = t.up, downvotes = t.down, score = t.up - t.down
    from (
      select comment_id,
        count(*) filter (where value = 1)::int as up,
        count(*) filter (where value = -1)::int as down
      from comment_votes group by comment_id
    ) t
    where c.id = t.comment_id
  `);

  await db.execute(sql`
    update deals set comment_count = (
      select count(*)::int from comments where comments.deal_id = deals.id and is_deleted = false
    )
  `);

  await db.execute(sql`
    update stores s set deal_count = (
      select count(*)::int from deals where deals.store_id = s.id and deals.status <> 'removed'
    )
  `);

  await db.execute(sql`
    update users u set karma =
      coalesce((select sum(score)::int from deals where author_id = u.id and status <> 'removed'), 0)
      + coalesce((select sum(score)::int from comments where author_id = u.id and is_deleted = false), 0)
  `);

  console.log("→ Seeding notifications…");
  const notificationValues = commentValues.slice(0, 12).map((comment) => {
    const dealIndex = dealRows.findIndex((row) => row.id === comment.dealId);
    return {
      id: createId(),
      userId: dealRows[dealIndex].authorId,
      type: comment.parentId ? "comment_reply" : "deal_comment",
      actorId: comment.authorId,
      dealId: comment.dealId,
      commentId: comment.id,
      excerpt: comment.body.slice(0, 160),
      isRead: random() < 0.5,
      createdAt: comment.createdAt,
    };
  });
  // Skip self-notifications — nobody gets told about their own comment.
  const realNotifications = notificationValues.filter((n) => n.userId !== n.actorId);
  if (realNotifications.length > 0) {
    await db.insert(notifications).values(realNotifications);
  }

  console.log("");
  console.log("✓ Seed complete");
  console.log(`  ${categoryRows.length} categories, ${areaRows.length} Sydney areas`);
  console.log(`  ${storeRows.length} stores, ${tagRows.length} tags`);
  console.log(
    `  ${allUsers.length} users (${userRows.length} active posters), ${dealRows.length} deals`,
  );
  console.log(`  ${commentValues.length} comments, ${voteValues.length} deal votes`);
  console.log("");
  console.log("  Demo sign-in: any of the named accounts / password123");
  console.log(`  e.g. ${userRows[0].username} / password123 (admin)`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  });
