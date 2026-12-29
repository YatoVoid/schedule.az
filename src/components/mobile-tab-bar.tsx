"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { HouseIcon, CalendarIcon, HeartIcon, UserIcon } from "lucide-react";
import { useT } from "@/lib/i18n/client";
import { HomeLink } from "@/components/home-link";

// Consumer-facing only: dashboards, onboarding and auth screens have their
// own navigation or are a single-purpose screen.
const HIDDEN_PREFIXES = ["/admin", "/staff", "/onboarding", "/login", "/profile-setup"];

const TABS = [
  { key: "explore", href: "/", label: "Explore", icon: HouseIcon },
  { key: "bookings", href: "/account?tab=upcoming", label: "Bookings", icon: CalendarIcon },
  { key: "favorites", href: "/account?tab=favorites", label: "Saved", icon: HeartIcon },
  { key: "profile", href: "/account?tab=profile", label: "Profile", icon: UserIcon },
];

function activeTab(pathname: string, tab: string | null): string | null {
  if (pathname === "/") return "explore";
  if (pathname !== "/account") return null;
  return tab === "favorites" || tab === "profile" ? tab : "bookings";
}

export function MobileTabBar() {
  const t = useT();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  if (HIDDEN_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return null;

  const active = activeTab(pathname, searchParams.get("tab"));

  return (
    <>
      {/* Reserves the space the fixed bar covers. */}
      <div className="h-[calc(4rem+env(safe-area-inset-bottom))] md:hidden" aria-hidden />
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
        <div className="mx-auto flex max-w-md items-stretch">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.key === active;
            const Tag = tab.href === "/" ? HomeLink : Link;
            return (
              <Tag
                {...(tab.href === "/" && { goal: "top" as const })}
                key={tab.key}
                href={tab.href}
                aria-current={isActive ? "page" : undefined}
                className={`flex h-16 min-w-0 flex-auto flex-col items-center justify-center gap-1 text-[11px] max-[359px]:text-[10px] ${
                  isActive ? "font-semibold text-primary" : "text-muted-foreground"
                }`}
              >
                <Icon aria-hidden className="size-5" />
                <span className="max-w-full truncate px-0.5">{t(tab.label)}</span>
              </Tag>
            );
          })}
        </div>
      </nav>
    </>
  );
}
