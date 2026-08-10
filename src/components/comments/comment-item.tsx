"use client";

import { ChevronDown, Reply, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";

import { CommentForm } from "@/components/comments/comment-form";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { VoteButtons } from "@/components/vote-buttons";
import { deleteCommentAction } from "@/lib/actions/comments";
import { cn } from "@/lib/utils";

export interface CommentItemProps {
  id: string;
  dealId: string;
  author: { id: string; username: string; avatarColor: string };
  score: number;
  viewerVote: number;
  createdLabel: string;
  createdAt: string;
  isOp: boolean;
  isDeleted: boolean;
  isSignedIn: boolean;
  canDelete: boolean;
  isOwn: boolean;
  replyCount: number;
  body: ReactNode;
  replies?: ReactNode;
}

export function CommentItem({
  id,
  dealId,
  author,
  score,
  viewerVote,
  createdLabel,
  createdAt,
  isOp,
  isDeleted,
  isSignedIn,
  canDelete,
  isOwn,
  replyCount,
  body,
  replies,
}: CommentItemProps) {
  const router = useRouter();
  const [replying, setReplying] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [, startTransition] = useTransition();

  function remove() {
    if (!window.confirm("Delete this comment? Replies will stay in the thread.")) return;
    startTransition(async () => {
      await deleteCommentAction(id);
      router.refresh();
    });
  }

  return (
    <div id={`comment-${id}`} className="scroll-mt-20">
      <div className="flex gap-2.5">
        <div className="flex shrink-0 flex-col items-center gap-1">
          <Avatar username={author.username} color={author.avatarColor} size="sm" linked />
          {/* Thread line doubles as the collapse target, like a good forum. */}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Expand thread" : "Collapse thread"}
            aria-expanded={!collapsed}
            className="group relative flex flex-1 justify-center py-1"
          >
            <span className="w-px flex-1 bg-line transition-colors group-hover:bg-brand" />
          </button>
        </div>

        <div className="min-w-0 flex-1 pb-4">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            <Link
              href={`/user/${author.username}`}
              className="font-semibold text-ink transition-colors hover:text-brand"
            >
              {author.username}
            </Link>
            {isOp ? <Badge tone="brand">OP</Badge> : null}
            <time dateTime={createdAt} className="text-faint">
              {createdLabel}
            </time>
            {collapsed && replyCount > 0 ? (
              <button
                type="button"
                onClick={() => setCollapsed(false)}
                className="text-faint underline-offset-2 hover:text-brand hover:underline"
              >
                ({replyCount} {replyCount === 1 ? "reply" : "replies"})
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              className="ml-auto grid h-6 w-6 place-items-center rounded-md text-faint transition-colors hover:bg-surface-2 hover:text-ink"
              aria-label={collapsed ? "Expand comment" : "Collapse comment"}
            >
              <ChevronDown
                className={cn("h-3.5 w-3.5 transition-transform", collapsed && "-rotate-90")}
              />
            </button>
          </div>

          {!collapsed ? (
            <>
              <div
                className={cn(
                  "mt-1.5 text-[15px] leading-relaxed",
                  isDeleted && "italic text-faint",
                )}
              >
                {body}
              </div>

              <div className="mt-2 flex items-center gap-1">
                {!isDeleted ? (
                  <VoteButtons
                    targetId={id}
                    kind="comment"
                    initialScore={score}
                    initialVote={viewerVote}
                    layout="horizontal"
                    canVote={isSignedIn && !isOwn}
                    disabledReason={isOwn ? "That's your comment" : "Sign in to vote"}
                  />
                ) : null}

                {!isDeleted ? (
                  <button
                    type="button"
                    onClick={() => setReplying((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-faint transition-colors hover:bg-surface-2 hover:text-ink"
                  >
                    <Reply className="h-3.5 w-3.5" /> Reply
                  </button>
                ) : null}

                {canDelete && !isDeleted ? (
                  <button
                    type="button"
                    onClick={remove}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-faint transition-colors hover:bg-surface-2 hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                ) : null}
              </div>

              {replying ? (
                <div className="mt-3">
                  <CommentForm
                    dealId={dealId}
                    parentId={id}
                    isSignedIn={isSignedIn}
                    autoFocus
                    compact
                    onDone={() => {
                      setReplying(false);
                      router.refresh();
                    }}
                  />
                </div>
              ) : null}

              {replies ? <div className="mt-3">{replies}</div> : null}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
