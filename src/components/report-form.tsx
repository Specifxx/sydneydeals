"use client";

import { CircleCheck, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { reportAction } from "@/lib/actions/deals";
import { idleState } from "@/lib/actions/types";

const REASONS = [
  { value: "expired", label: "Deal has expired", hint: "The price is back to normal" },
  { value: "wrong-price", label: "Price is wrong", hint: "The listed price doesn't match" },
  { value: "not-sydney", label: "Not relevant to Sydney", hint: "Interstate or overseas only" },
  { value: "spam", label: "Spam or affiliate link", hint: "Referral links or self-promotion" },
  { value: "abusive", label: "Abusive or offensive", hint: "Breaks community rules" },
  { value: "other", label: "Something else", hint: "" },
];

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
      Send report
    </Button>
  );
}

export function ReportForm({ dealId, dealSlug }: { dealId: string; dealSlug: string }) {
  const [state, formAction] = useActionState(reportAction, idleState);

  if (state.ok) {
    return (
      <div className="card flex flex-col items-center gap-3 p-8 text-center">
        <div className="grid h-12 w-12 place-items-center rounded-full bg-success-soft text-success">
          <CircleCheck className="h-6 w-6" />
        </div>
        <div>
          <p className="font-semibold">Report sent</p>
          <p className="mt-1 text-sm text-muted">{state.message}</p>
        </div>
        <Link
          href={`/deals/${dealSlug}`}
          className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-brand-fg transition-colors hover:bg-brand-hover"
        >
          Back to the deal
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="card flex flex-col gap-4 p-5">
      <input type="hidden" name="dealId" value={dealId} />

      <fieldset>
        <legend className="mb-2 text-sm font-medium">What&apos;s wrong with it?</legend>
        <div className="flex flex-col gap-1.5">
          {REASONS.map((reason, index) => (
            <label
              key={reason.value}
              className="flex cursor-pointer items-start gap-3 rounded-lg border border-line p-3 transition-colors hover:bg-surface-2 has-[:checked]:border-brand has-[:checked]:bg-brand-soft/40"
            >
              <input
                type="radio"
                name="reason"
                value={reason.value}
                defaultChecked={index === 0}
                required
                className="mt-0.5 accent-[var(--color-brand)]"
              />
              <span>
                <span className="block text-sm font-medium">{reason.label}</span>
                {reason.hint ? (
                  <span className="block text-xs text-muted">{reason.hint}</span>
                ) : null}
              </span>
            </label>
          ))}
        </div>
        {state.errors?.reason ? (
          <p role="alert" className="mt-1 text-xs font-medium text-danger">
            {state.errors.reason}
          </p>
        ) : null}
      </fieldset>

      <div>
        <label htmlFor="detail" className="mb-1.5 block text-sm font-medium">
          Anything else? <span className="font-normal text-faint">(optional)</span>
        </label>
        <textarea
          id="detail"
          name="detail"
          rows={3}
          maxLength={500}
          placeholder="Add any detail that would help a moderator."
          className="w-full resize-y rounded-lg border border-line bg-surface-2 px-3 py-2 text-sm placeholder:text-faint focus:border-brand focus:bg-surface focus:outline-none"
        />
      </div>

      {state.errors?.form ? (
        <p role="alert" className="text-xs font-medium text-danger">
          {state.errors.form}
        </p>
      ) : null}

      <div className="flex items-center justify-end gap-2">
        <Link
          href={`/deals/${dealSlug}`}
          className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface-2 hover:text-ink"
        >
          Cancel
        </Link>
        <Submit />
      </div>
    </form>
  );
}
