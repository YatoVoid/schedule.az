import { Suspense } from "react";
import Link from "next/link";
import { UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BusinessSwitcher } from "@/components/business-switcher";
import { HeaderNav, type HeaderLink } from "@/components/header-nav";
import { Logo } from "@/components/logo";
import { LanguageSwitcher } from "@/components/language-switcher";
import { logoutAction } from "@/app/actions";
import { getT } from "@/lib/i18n/server";
import type { UserMembership } from "@/lib/auth";

export async function SiteHeader({
  loggedIn,
  userName,
  memberships = [],
  links,
  scrollLinksOnMobile = false,
  currentSlug,
}: {
  loggedIn: boolean;
  userName?: string | null;
  memberships?: UserMembership[];
  links?: HeaderLink[];
  // Dashboards have no bottom tab bar, so their section links are a second
  // row at every width. Consumer pages leave phones to MobileTabBar.
  scrollLinksOnMobile?: boolean;
  currentSlug?: string;
}) {
  const t = await getT();
  const navLinks = links ?? [
    { href: "/?group=restaurants", label: t("Restaurants") },
    { href: "/?group=salons", label: t("Salons") },
    { href: "/?group=spas", label: t("Wellness") },
    { href: "/account?tab=upcoming", label: t("Bookings") },
  ];

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-3 sm:gap-3 sm:px-6">
        <Logo />

        {!scrollLinksOnMobile && (
          <Suspense fallback={null}>
            <HeaderNav links={navLinks} className="ml-6 hidden xl:flex" />
          </Suspense>
        )}

        <div className="ml-auto flex items-center justify-end gap-1.5 sm:gap-3">
          <LanguageSwitcher className={memberships.length ? "max-sm:hidden" : undefined} />
          {loggedIn ? (
            <>
              {memberships.length > 0 && (
                <BusinessSwitcher memberships={memberships} currentSlug={currentSlug} label={t("Your businesses")} />
              )}
              <Link
                href="/account?tab=profile"
                aria-label={t("My account")}
                className={`h-10 items-center gap-1.5 rounded-full px-2.5 text-sm hover:bg-muted ${scrollLinksOnMobile ? "flex" : "hidden sm:flex"}`}
              >
                <UserIcon aria-hidden className="size-4" />
                <span className="hidden max-w-32 truncate xl:inline">{userName || t("My account")}</span>
              </Link>
              <form action={logoutAction} className="hidden md:block">
                <Button type="submit" variant="ghost" size="sm" className="text-muted-foreground">
                  {t("Log out")}
                </Button>
              </form>
            </>
          ) : (
            <>
              <span aria-hidden className="hidden h-6 w-px bg-border sm:block" />
              <Button
                render={<Link href="/login?next=/account" />}
                nativeButton={false}
                variant="ghost"
                size="lg"
                // Below 360px the Profile tab is the way in.
                className={`px-1.5 sm:px-4 ${scrollLinksOnMobile ? "" : "max-[359px]:hidden"}`}
              >
                {t("Log in")}
              </Button>
              <Button
                render={<Link href="/login?next=/onboarding" />}
                nativeButton={false}
                size="lg"
                className="hidden rounded-lg px-4 md:inline-flex"
              >
                {t("List your business")}
              </Button>
            </>
          )}
        </div>
      </div>

      {scrollLinksOnMobile && (
        <Suspense fallback={null}>
          <HeaderNav links={navLinks} className="mx-auto max-w-7xl overflow-x-auto px-2 pb-1 sm:px-4" />
        </Suspense>
      )}
    </header>
  );
}
