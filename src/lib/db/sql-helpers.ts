import { sql, type SQL } from "drizzle-orm";

/** Matches the JS epoch in src/lib/ranking.ts so both formulas agree. */
export const HOT_SCORE_EPOCH = Date.UTC(2024, 0, 1) / 1000;

/**
 * Recompute a deal's vote tallies *from the votes table itself*, rather than
 * incrementing a counter. Two people voting at the same moment can't drift the
 * total, and the ranking is refreshed in the same statement.
 *
 * Mirrors `hotScore()` in src/lib/ranking.ts — keep the two in step.
 */
export function recomputeDealTallies(dealId: string): SQL {
  return sql`
    update deals set
      upvotes = t.up,
      downvotes = t.down,
      score = t.up - t.down,
      hot_score =
        (case when (t.up - t.down) > 0 then 1 when (t.up - t.down) < 0 then -1 else 0 end)
          * log(greatest(abs(t.up - t.down), 1))
        + (extract(epoch from deals.created_at) - ${HOT_SCORE_EPOCH}) / 45000
    from (
      select
        coalesce(count(*) filter (where value = 1), 0)::int as up,
        coalesce(count(*) filter (where value = -1), 0)::int as down
      from deal_votes where deal_id = ${dealId}
    ) t
    where deals.id = ${dealId}
  `;
}

export function recomputeCommentTallies(commentId: string): SQL {
  return sql`
    update comments set
      upvotes = t.up,
      downvotes = t.down,
      score = t.up - t.down
    from (
      select
        coalesce(count(*) filter (where value = 1), 0)::int as up,
        coalesce(count(*) filter (where value = -1), 0)::int as down
      from comment_votes where comment_id = ${commentId}
    ) t
    where comments.id = ${commentId}
  `;
}

export function recomputeCommentCount(dealId: string): SQL {
  return sql`
    update deals set comment_count = (
      select count(*)::int from comments
      where deal_id = ${dealId} and is_deleted = false
    ) where id = ${dealId}
  `;
}

/** Keeps a user's karma equal to the net votes on everything they've posted. */
export function recomputeKarma(userId: string): SQL {
  return sql`
    update users set karma = (
      coalesce((select sum(score)::int from deals where author_id = ${userId} and status <> 'removed'), 0)
      + coalesce((select sum(score)::int from comments where author_id = ${userId} and is_deleted = false), 0)
    ) where id = ${userId}
  `;
}
