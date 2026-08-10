"use client";

import { CircleCheck, Ellipsis, Flag, Share2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { deleteDealAction, setDealStatusAction } from "@/lib/actions/deals";
import { cn } from "@/lib/utils";

export function DealActions({
  dealId,
  slug,
  title,
  canManage,
  isSignedIn,
  status,
}: {
  dealId: string;
  slug: string;
  title: string;
  canManage: boolean;
  isSignedIn: boolean;
  status: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  async function share() {
    const url = `${window.location.origin}/deals/${slug}`;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // User dismissed the sheet — fall through to copying instead.
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setNote("Link copied");
      setTimeout(() => setNote(null), 2000);
    } catch {
      setNote("Could not copy link");
    }
  }

  function changeStatus(next: "active" | "expired" | "soldout") {
    setOpen(false);
    startTransition(async () => {
      const result = await setDealStatusAction(dealId, next);
      setNote(result.message ?? null);
      router.refresh();
      setTimeout(() => setNote(null), 2500);
    });
  }

  function remove() {
    setOpen(false);
    if (!window.confirm("Remove this deal? It will disappear from every listing.")) return;
    startTransition(async () => {
      const result = await deleteDealAction(dealId);
      if (result.ok) router.push("/");
      else setNote(result.message ?? null);
    });
  }

  const itemStyle =
    "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-ink";

  return (
    <div ref={ref} className="relative flex items-center gap-1">
      {note ? (
        <span className="rounded-lg bg-surface-2 px-2 py-1 text-xs font-medium text-muted">
          {note}
        </span>
      ) : null}

      <button
        type="button"
        onClick={share}
        className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-faint transition-colors hover:bg-surface-2 hover:text-ink"
      >
        <Share2 className="h-4 w-4" />
        <span className="hidden sm:inline">Share</span>
      </button>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="More actions"
        className="grid h-8 w-8 place-items-center rounded-lg text-faint transition-colors hover:bg-surface-2 hover:text-ink"
      >
        <Ellipsis className="h-4 w-4" />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-1.5 w-52 animate-rise rounded-xl border border-line bg-surface p-1.5 shadow-lift"
        >
          {canManage ? (
            <>
              {status !== "expired" ? (
                <button
                  type="button"
                  className={itemStyle}
                  onClick={() => changeStatus("expired")}
                  role="menuitem"
                >
                  <CircleCheck className="h-4 w-4" /> Mark as expired
                </button>
              ) : (
                <button
                  type="button"
                  className={itemStyle}
                  onClick={() => changeStatus("active")}
                  role="menuitem"
                >
                  <CircleCheck className="h-4 w-4" /> Mark as active
                </button>
              )}
              {status !== "soldout" ? (
                <button
                  type="button"
                  className={itemStyle}
                  onClick={() => changeStatus("soldout")}
                  role="menuitem"
                >
                  <CircleCheck className="h-4 w-4" /> Mark as sold out
                </button>
              ) : null}
              <button
                type="button"
                className={cn(itemStyle, "hover:text-danger")}
                onClick={remove}
                role="menuitem"
              >
                <Trash2 className="h-4 w-4" /> Remove deal
              </button>
              <div className="my-1 border-t border-line" />
            </>
          ) : null}

          <a
            href={isSignedIn ? `/deals/${slug}/report` : "/login"}
            className={itemStyle}
            role="menuitem"
          >
            <Flag className="h-4 w-4" /> Report deal
          </a>
        </div>
      ) : null}
    </div>
  );
}
