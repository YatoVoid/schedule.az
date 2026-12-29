"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { requestScroll, type ScrollGoal } from "@/lib/smooth-scroll";

// A link to the directory that glides to its target. On the directory itself
// Next's own scrolling is turned off, because it jumps.
export function HomeLink({
  href,
  goal = "results",
  onClick,
  ...props
}: Omit<React.ComponentProps<typeof Link>, "href"> & { href: string; goal?: ScrollGoal }) {
  const onHome = usePathname() === "/";

  return (
    <Link
      {...props}
      href={href}
      scroll={!onHome}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (goal === "results" || onHome) requestScroll(goal, href.split("?")[1] ?? "");
      }}
    />
  );
}
