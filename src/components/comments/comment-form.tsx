"use client";

import { LoaderCircle, Send } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { createCommentAction } from "@/lib/actions/comments";
import { idleState } from "@/lib/actions/types";
import { cn } from "@/lib/utils";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? (
        <LoaderCircle className="h-4 w-4 animate-spin" />
      ) : (
        <Send className="h-3.5 w-3.5" />
      )}
      {label}
    </Button>
  );
}

export function CommentForm({
  dealId,
  parentId,
  isSignedIn,
  autoFocus = false,
  onDone,
  compact = false,
}: {
  dealId: string;
  parentId?: string;
  isSignedIn: boolean;
  autoFocus?: boolean;
  onDone?: () => void;
  compact?: boolean;
}) {
  const [state, formAction] = useActionState(createCommentAction, idleState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      onDone?.();
    }
  }, [state, onDone]);

  if (!isSignedIn) {
    return (
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <p className="text-sm text-muted">Sign in to join the discussion.</p>
        <div className="flex gap-2">
          <Link
            href="/login"
            className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium transition-colors hover:bg-surface-2"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-brand-fg transition-colors hover:bg-brand-hover"
          >
            Join
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form ref={formRef} action={formAction} className={cn(!compact && "card p-3")}>
      <input type="hidden" name="dealId" value={dealId} />
      {parentId ? <input type="hidden" name="parentId" value={parentId} /> : null}

      <textarea
        name="body"
        rows={compact ? 3 : 4}
        autoFocus={autoFocus}
        required
        minLength={2}
        maxLength={5000}
        defaultValue={state.values?.body ?? ""}
        placeholder={
          parentId ? "Write a reply…" : "Is this actually a good price? Add what you know."
        }
        aria-label={parentId ? "Reply" : "Comment"}
        className="w-full resize-y rounded-lg border border-line bg-surface-2 px-3 py-2 text-sm placeholder:text-faint focus:border-brand focus:bg-surface focus:outline-none"
      />

      {state.errors?.body || state.errors?.form ? (
        <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
          {state.errors.body ?? state.errors.form}
        </p>
      ) : null}

      <div className="mt-2 flex items-center justify-between gap-2">
        <p className="text-[11px] text-faint">Markdown supported</p>
        <div className="flex items-center gap-2">
          {onDone ? (
            <Button type="button" variant="ghost" size="sm" onClick={onDone}>
              Cancel
            </Button>
          ) : null}
          <SubmitButton label={parentId ? "Reply" : "Post comment"} />
        </div>
      </div>
    </form>
  );
}
