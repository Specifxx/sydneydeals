"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { comments, deals, notifications } from "@/lib/db/schema";
import { recomputeCommentCount, recomputeKarma } from "@/lib/db/sql-helpers";
import { createId, truncate } from "@/lib/utils";
import { commentSchema, fieldErrors } from "@/lib/validation";

import type { FormState } from "./types";

const MAX_DEPTH = 6;

export async function createCommentAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, errors: { form: "Sign in to join the discussion" } };

  const parsed = commentSchema.safeParse({
    dealId: String(formData.get("dealId") ?? ""),
    parentId: String(formData.get("parentId") ?? "") || undefined,
    body: String(formData.get("body") ?? ""),
  });

  if (!parsed.success) {
    return {
      ok: false,
      errors: fieldErrors(parsed.error),
      values: { body: String(formData.get("body") ?? "") },
    };
  }

  const { dealId, parentId, body } = parsed.data;

  const dealRows = await db
    .select({ id: deals.id, slug: deals.slug, authorId: deals.authorId, status: deals.status })
    .from(deals)
    .where(eq(deals.id, dealId))
    .limit(1);

  const deal = dealRows[0];
  if (!deal || deal.status === "removed") {
    return { ok: false, errors: { form: "That deal is no longer available" } };
  }

  let depth = 0;
  let parentAuthorId: string | null = null;

  if (parentId) {
    const parentRows = await db
      .select({ depth: comments.depth, authorId: comments.authorId, dealId: comments.dealId })
      .from(comments)
      .where(eq(comments.id, parentId))
      .limit(1);

    const parent = parentRows[0];
    if (!parent || parent.dealId !== dealId) {
      return { ok: false, errors: { form: "That comment no longer exists" } };
    }
    // Past MAX_DEPTH replies stay at the same indent instead of disappearing
    // off the right edge on mobile.
    depth = Math.min(parent.depth + 1, MAX_DEPTH);
    parentAuthorId = parent.authorId;
  }

  const commentId = createId();
  await db.insert(comments).values({
    id: commentId,
    dealId,
    authorId: user.id,
    parentId: parentId ?? null,
    body,
    depth,
  });

  await db.execute(recomputeCommentCount(dealId));

  // Notify the person being replied to, or the deal poster for a top-level
  // comment. Never notify yourself.
  const notifyUserId = parentAuthorId ?? deal.authorId;
  if (notifyUserId && notifyUserId !== user.id) {
    await db.insert(notifications).values({
      id: createId(),
      userId: notifyUserId,
      type: parentId ? "comment_reply" : "deal_comment",
      actorId: user.id,
      dealId,
      commentId,
      excerpt: truncate(body.replace(/\s+/g, " "), 160),
    });
  }

  revalidatePath(`/deals/${deal.slug}`);
  return { ok: true, message: "Comment posted" };
}

export async function deleteCommentAction(
  commentId: string,
): Promise<{ ok: boolean; message?: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Sign in first" };

  const rows = await db
    .select({
      authorId: comments.authorId,
      dealId: comments.dealId,
      slug: deals.slug,
    })
    .from(comments)
    .innerJoin(deals, eq(comments.dealId, deals.id))
    .where(eq(comments.id, commentId))
    .limit(1);

  const comment = rows[0];
  if (!comment) return { ok: false, message: "Comment not found" };

  const isStaff = user.role === "moderator" || user.role === "admin";
  if (comment.authorId !== user.id && !isStaff) {
    return { ok: false, message: "You can only delete your own comments" };
  }

  // Soft delete so replies underneath keep their place in the thread.
  await db
    .update(comments)
    .set({ isDeleted: true, body: "[deleted]", updatedAt: new Date() })
    .where(eq(comments.id, commentId));

  await db.execute(recomputeCommentCount(comment.dealId));
  await db.execute(recomputeKarma(comment.authorId));

  revalidatePath(`/deals/${comment.slug}`);
  return { ok: true, message: "Comment deleted" };
}

/** Used directly as a `<form action>`, so it resolves to void. */
export async function markNotificationsReadAction(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;

  await db
    .update(notifications)
    .set({ isRead: true })
    .where(and(eq(notifications.userId, user.id), eq(notifications.isRead, false)));

  revalidatePath("/notifications");
  revalidatePath("/", "layout");
}

export async function editCommentAction(
  commentId: string,
  body: string,
): Promise<{ ok: boolean; message?: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Sign in first" };

  const trimmed = body.trim();
  if (trimmed.length < 2) return { ok: false, message: "Comment is too short" };
  if (trimmed.length > 5000) return { ok: false, message: "Comment is too long" };

  const rows = await db
    .select({ authorId: comments.authorId, createdAt: comments.createdAt, slug: deals.slug })
    .from(comments)
    .innerJoin(deals, eq(comments.dealId, deals.id))
    .where(eq(comments.id, commentId))
    .limit(1);

  const comment = rows[0];
  if (!comment) return { ok: false, message: "Comment not found" };
  if (comment.authorId !== user.id) return { ok: false, message: "That isn't your comment" };

  // 15 minute edit window keeps the thread honest once people have replied.
  if (Date.now() - comment.createdAt.getTime() > 15 * 60 * 1000) {
    return { ok: false, message: "Comments can only be edited for 15 minutes" };
  }

  await db
    .update(comments)
    .set({ body: trimmed, updatedAt: sql`now()` })
    .where(eq(comments.id, commentId));

  revalidatePath(`/deals/${comment.slug}`);
  return { ok: true };
}
