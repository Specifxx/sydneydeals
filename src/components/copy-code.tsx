"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

export function CopyCode({ code, className }: { code: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Clipboard can be blocked (insecure context, permissions) — the code is
      // still shown in full, so selecting it manually always works.
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={copy}
      className={cn(
        "group inline-flex items-center gap-2 rounded-lg border border-dashed border-warning bg-warning-soft px-3 py-2 font-mono text-sm font-bold tracking-wider text-ink transition-colors hover:border-solid",
        className,
      )}
      aria-label={`Copy coupon code ${code}`}
    >
      {code}
      {copied ? (
        <Check className="h-4 w-4 text-success" />
      ) : (
        <Copy className="h-4 w-4 text-faint transition-colors group-hover:text-ink" />
      )}
      <span className="sr-only" role="status">
        {copied ? "Coupon code copied" : ""}
      </span>
    </button>
  );
}
