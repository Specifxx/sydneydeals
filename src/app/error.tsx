"use client";

import { TriangleAlert } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const isMissingDatabase = error.message.includes("DATABASE_URL");
  const isMissingSchema = /relation .* does not exist/i.test(error.message);

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-20 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-danger/10 text-danger">
        <TriangleAlert className="h-7 w-7" />
      </span>
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Something went wrong</h1>
        <p className="mt-1.5 text-sm text-muted">
          {isMissingDatabase
            ? "The database isn't configured yet. Add DATABASE_URL to your environment variables and reload."
            : isMissingSchema
              ? "The database is connected but has no tables yet. Redeploy to apply migrations, then reload."
              : "That's on us. Try again — if it keeps happening, the deal may have been removed."}
        </p>
        {error.digest ? (
          <p className="mt-2 font-mono text-xs text-faint">Reference: {error.digest}</p>
        ) : null}
      </div>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
