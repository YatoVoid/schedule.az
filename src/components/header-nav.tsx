"use client";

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

  return (
    <nav aria-label="Main" className={cn("flex items-center gap-1", className)}>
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
