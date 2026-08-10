"use client";

import { ArrowBigDown, ArrowBigUp } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";

import { voteCommentAction, voteDealAction } from "@/lib/actions/votes";
import { cn } from "@/lib/utils";

interface VoteState {
  score: number;
  vote: number;
}

/**
 * Optimistic vote widget. The arrow flips instantly, then reconciles with the
 * server tally; on failure the message is surfaced inline rather than silently
 * reverting, so "sign in to vote" is visible.
 */
export function VoteButtons({
  targetId,
  kind,
  initialScore,
  initialVote,
  layout = "vertical",
  canVote = true,
  disabledReason,
}: {
  targetId: string;
  kind: "deal" | "comment";
  initialScore: number;
  initialVote: number;
  layout?: "vertical" | "horizontal";
  canVote?: boolean;
  disabledReason?: string;
}) {
  const [, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [base, setBase] = useState<VoteState>({ score: initialScore, vote: initialVote });
  const [state, setOptimistic] = useOptimistic(base, (_prev: VoteState, next: VoteState) => next);

  function cast(value: 1 | -1) {
    if (!canVote) {
      setError(disabledReason ?? "You can't vote on this");
      return;
    }
    setError(null);

    const nextVote = state.vote === value ? 0 : value;
    const nextScore = state.score - state.vote + nextVote;

    startTransition(async () => {
      setOptimistic({ score: nextScore, vote: nextVote });
      const result =
        kind === "deal"
          ? await voteDealAction(targetId, value)
          : await voteCommentAction(targetId, value);

      if (!result.ok) {
        setError(result.message ?? "Could not save your vote");
        return;
      }
      // Deliberately no router.refresh() here: the server tally below is the
      // authoritative number, and refreshing would re-run the hot ranking and
      // reshuffle the list (or the comment thread) under the cursor mid-click.
      setBase({ score: result.score ?? nextScore, vote: result.viewerVote ?? nextVote });
    });
  }

  const isUp = state.vote === 1;
  const isDown = state.vote === -1;

  return (
    <div className="relative">
      <div
        className={cn(
          "flex items-center justify-center rounded-xl border border-line bg-surface-2",
          layout === "vertical" ? "w-11 flex-col gap-0 py-1" : "h-8 flex-row gap-0.5 px-1",
        )}
      >
        <button
          type="button"
          onClick={() => cast(1)}
          aria-label="Upvote"
          aria-pressed={isUp}
          className={cn(
            "grid place-items-center rounded-lg transition-colors",
            layout === "vertical" ? "h-7 w-9" : "h-6 w-6",
            isUp ? "text-success" : "text-faint hover:bg-surface-3 hover:text-success",
          )}
        >
          <ArrowBigUp
            className={cn(layout === "vertical" ? "h-5 w-5" : "h-4 w-4", isUp && "fill-current")}
          />
        </button>

        <span
          key={state.score}
          className={cn(
            "select-none text-center font-bold tabular-nums animate-pop",
            layout === "vertical" ? "text-sm" : "min-w-6 text-xs",
            isUp ? "text-success" : isDown ? "text-danger" : "text-ink",
          )}
        >
          {state.score > 0 ? `+${state.score}` : state.score}
        </span>

        <button
          type="button"
          onClick={() => cast(-1)}
          aria-label="Downvote"
          aria-pressed={isDown}
          className={cn(
            "grid place-items-center rounded-lg transition-colors",
            layout === "vertical" ? "h-7 w-9" : "h-6 w-6",
            isDown ? "text-danger" : "text-faint hover:bg-surface-3 hover:text-danger",
          )}
        >
          <ArrowBigDown
            className={cn(layout === "vertical" ? "h-5 w-5" : "h-4 w-4", isDown && "fill-current")}
          />
        </button>
      </div>

      {error ? (
        <p
          role="status"
          className="absolute left-1/2 top-full z-20 mt-1 w-40 -translate-x-1/2 rounded-lg border border-line bg-surface px-2 py-1 text-center text-[11px] font-medium text-muted shadow-lift"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
