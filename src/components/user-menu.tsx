"use client";

import { Bookmark, ChevronDown, LogOut, Settings, Tag, User as UserIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Avatar } from "@/components/ui/avatar";
import { logoutAction } from "@/lib/actions/auth";
import { cn } from "@/lib/utils";

export function UserMenu({
  username,
  avatarColor,
  karma,
}: {
  username: string;
  avatarColor: string;
  karma: number;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const itemStyle =
    "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-ink";

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-1.5 rounded-full p-0.5 pr-1.5 transition-colors hover:bg-surface-2"
      >
        <Avatar username={username} color={avatarColor} size="sm" />
        <ChevronDown
          className={cn("h-3.5 w-3.5 text-faint transition-transform", open && "rotate-180")}
        />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-56 origin-top-right animate-rise rounded-xl border border-line bg-surface p-1.5 shadow-lift"
        >
          <div className="border-b border-line px-2.5 pb-2 pt-1.5">
            <p className="truncate text-sm font-semibold">{username}</p>
            <p className="text-xs text-faint">{karma.toLocaleString("en-AU")} karma</p>
          </div>

          <div className="pt-1.5" onClick={() => setOpen(false)}>
            <Link href={`/user/${username}`} className={itemStyle} role="menuitem">
              <UserIcon className="h-4 w-4" /> My profile
            </Link>
            <Link href="/saved" className={itemStyle} role="menuitem">
              <Bookmark className="h-4 w-4" /> Saved deals
            </Link>
            <Link href={`/user/${username}?tab=deals`} className={itemStyle} role="menuitem">
              <Tag className="h-4 w-4" /> My deals
            </Link>
            <Link href="/settings" className={itemStyle} role="menuitem">
              <Settings className="h-4 w-4" /> Settings
            </Link>
          </div>

          <form action={logoutAction} className="mt-1 border-t border-line pt-1.5">
            <button type="submit" className={cn(itemStyle, "w-full")} role="menuitem">
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
