import Link from "next/link";

import { avatarClass, cn } from "@/lib/utils";

const SIZES = {
  xs: "h-5 w-5 text-[10px]",
  sm: "h-7 w-7 text-xs",
  md: "h-9 w-9 text-sm",
  lg: "h-14 w-14 text-lg",
  xl: "h-20 w-20 text-2xl",
};

export function Avatar({
  username,
  color,
  size = "sm",
  className,
  linked = false,
}: {
  username: string;
  color?: string | null;
  size?: keyof typeof SIZES;
  className?: string;
  linked?: boolean;
}) {
  const initials = username.slice(0, 2).toUpperCase();
  const node = (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white ring-1 ring-black/5",
        avatarClass(color),
        SIZES[size],
        className,
      )}
      aria-hidden="true"
    >
      {initials}
    </span>
  );

  if (!linked) return node;
  return (
    <Link href={`/user/${username}`} aria-label={`${username}'s profile`}>
      {node}
    </Link>
  );
}
