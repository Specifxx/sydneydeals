"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { bookmarks, commentVotes, comments, dealVotes, deals } from "@/lib/db/schema";
import { recomputeCommentTallies, recomputeDealTallies, recomputeKarma } from "@/lib/db/sql-helpers";

export interface VoteResult {
  ok: boolean;
  message?: string;
  score?: number;
  viewerVote?: number;
}

/**
 * Casts, changes or clears a vote. Sending the value you already have clears it,
 * which is what the UI does when you click an already-active arrow.
 */
export async function voteDealAction(dealId: string, value: 1 | -1): Promise<VoteResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Sign in to vote" };

  const rows = await db
    .select({ authorId: deals.authorId, slug: deals.slug })
    .from(deals)
    .where(eq(deals.id, dealId))
    .limit(1);

  const deal = rows[0];
  if (!deal) return { ok: false, message: "Deal not found" };
  if (deal.authorId === user.id) return { ok: false, message: "You can't vote on your own deal" };

  const existing = await db
    .select({ value: dealVotes.value })
    .from(dealVotes)
    .where(and(eq(dealVotes.dealId, dealId), eq(dealVotes.userId, user.id)))
    .limit(1);

  const current = existing[0]?.value ?? 0;

  if (current === value) {
    await db
      .delete(dealVotes)
      .where(and(eq(dealVotes.dealId, dealId), eq(dealVotes.userId, user.id)));
  } else {
    await db
      .insert(dealVotes)
      .values({ dealId, userId: user.id, value })
      .onConflictDoUpdate({
        target: [dealVotes.dealId, dealVotes.userId],
        set: { value },
      });
  }

  await db.execute(recomputeDealTallies(dealId));
  await db.execute(recomputeKarma(deal.authorId));

  const [updated] = await db
    .select({ score: deals.score })
    .from(deals)
    .where(eq(deals.id, dealId))
    .limit(1);

  revalidatePath(`/deals/${deal.slug}`);

  return {
    ok: true,
    score: updated?.score ?? 0,
    viewerVote: current === value ? 0 : value,
  };
}

export async function voteCommentAction(commentId: string, value: 1 | -1): Promise<VoteResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Sign in to vote" };

  const rows = await db
    .select({ authorId: comments.authorId, dealId: comments.dealId })
    .from(comments)
    .where(eq(comments.id, commentId))
    .limit(1);

  const comment = rows[0];
  if (!comment) return { ok: false, message: "Comment not found" };
  if (comment.authorId === user.id) {
    return { ok: false, message: "You can't vote on your own comment" };
  }

  const existing = await db
    .select({ value: commentVotes.value })
    .from(commentVotes)
    .where(and(eq(commentVotes.commentId, commentId), eq(commentVotes.userId, user.id)))
    .limit(1);

  const current = existing[0]?.value ?? 0;

  if (current === value) {
    await db
      .delete(commentVotes)
      .where(and(eq(commentVotes.commentId, commentId), eq(commentVotes.userId, user.id)));
  } else {
    await db
      .insert(commentVotes)
      .values({ commentId, userId: user.id, value })
      .onConflictDoUpdate({
        target: [commentVotes.commentId, commentVotes.userId],
        set: { value },
      });
  }

  await db.execute(recomputeCommentTallies(commentId));
  await db.execute(recomputeKarma(comment.authorId));

  const [updated] = await db
    .select({ score: comments.score })
    .from(comments)
    .where(eq(comments.id, commentId))
    .limit(1);

  return {
    ok: true,
    score: updated?.score ?? 0,
    viewerVote: current === value ? 0 : value,
  };
}

export async function toggleBookmarkAction(
  dealId: string,
): Promise<{ ok: boolean; bookmarked?: boolean; message?: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Sign in to save deals" };

  const existing = await db
    .select({ dealId: bookmarks.dealId })
    .from(bookmarks)
    .where(and(eq(bookmarks.dealId, dealId), eq(bookmarks.userId, user.id)))
    .limit(1);

  if (existing.length > 0) {
    await db
      .delete(bookmarks)
      .where(and(eq(bookmarks.dealId, dealId), eq(bookmarks.userId, user.id)));
    revalidatePath("/saved");
    return { ok: true, bookmarked: false };
  }

  await db.insert(bookmarks).values({ dealId, userId: user.id }).onConflictDoNothing();
  revalidatePath("/saved");
  return { ok: true, bookmarked: true };
}
