"use client";

import { CircleCheck, LoaderCircle } from "lucide-react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { updateProfileAction } from "@/lib/actions/auth";
import { idleState } from "@/lib/actions/types";

const INPUT =
  "h-10 w-full rounded-lg border border-line bg-surface-2 px-3 text-sm placeholder:text-faint " +
  "focus:border-brand focus:bg-surface focus:outline-none transition-colors";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
      Save changes
    </Button>
  );
}

export function SettingsForm({
  bio,
  homeSuburb,
}: {
  bio: string | null;
  homeSuburb: string | null;
}) {
  const [state, formAction] = useActionState(updateProfileAction, idleState);

  return (
    <form action={formAction} className="card flex flex-col gap-4 p-5">
      {state.ok && state.message ? (
        <p
          role="status"
          className="flex items-center gap-2 rounded-lg border border-success/30 bg-success-soft p-2.5 text-sm text-success"
        >
          <CircleCheck className="h-4 w-4" /> {state.message}
        </p>
      ) : null}

      <div>
        <label htmlFor="bio" className="mb-1.5 block text-sm font-medium">
          Bio
        </label>
        <textarea
          id="bio"
          name="bio"
          rows={3}
          maxLength={280}
          defaultValue={bio ?? ""}
          placeholder="Bargain hunter. Mostly groceries and tech."
          className="w-full resize-y rounded-lg border border-line bg-surface-2 px-3 py-2 text-sm placeholder:text-faint focus:border-brand focus:bg-surface focus:outline-none"
        />
        {state.errors?.bio ? (
          <p role="alert" className="mt-1 text-xs font-medium text-danger">
            {state.errors.bio}
          </p>
        ) : (
          <p className="mt-1 text-xs text-faint">280 characters max.</p>
        )}
      </div>

      <div>
        <label htmlFor="homeSuburb" className="mb-1.5 block text-sm font-medium">
          Home suburb
        </label>
        <input
          id="homeSuburb"
          name="homeSuburb"
          maxLength={64}
          defaultValue={homeSuburb ?? ""}
          placeholder="Marrickville"
          className={INPUT}
        />
        <p className="mt-1 text-xs text-faint">
          Shown on your profile so people know which end of town you shop.
        </p>
      </div>

      <div className="flex justify-end">
        <Submit />
      </div>
    </form>
  );
}
