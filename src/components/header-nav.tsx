"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { HomeLink } from "@/components/home-link";

export type HeaderLink = { href: string; label: string };

function isActive(link: HeaderLink, pathname: string, tab: string | null, group: string | null): boolean {
  const [path, query] = link.href.split("?");
  const current = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  if (path !== current) return false;
  const linkTab = new URLSearchParams(query ?? "").get("tab");
  if (path === "/account") return (linkTab ?? "upcoming") === (tab ?? "upcoming");
  return new URLSearchParams(query ?? "").get("group") === group;
}

export function HeaderNav({ links, className }: { links: HeaderLink[]; className?: string }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const tab = params.get("tab");
  const group = params.get("group");
  const ref = useRef<HTMLElement>(null);

  // On a narrow screen the current section may be off to the side.
  useEffect(() => {
    const nav = ref.current;
    const active = nav?.querySelector<HTMLElement>("[aria-current]");
    if (nav && active) nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
  }, [pathname]);

  return (
    <nav ref={ref} aria-label="Main" className={cn("relative flex items-center gap-1", className)}>
      {links.map((link) => {
        const active = isActive(link, pathname, tab, group);
        const Tag = link.href.startsWith("/?") ? HomeLink : Link;
        return (
          <Tag
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative shrink-0 whitespace-nowrap rounded-md px-3 py-2.5 text-sm transition-colors",
              active ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {link.label}
            {active && <span aria-hidden className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-primary" />}
          </Tag>
        );
      })}
    </nav>
  );
}
