"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRightIcon, CalendarDaysIcon, HeartIcon, HistoryIcon, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { storeLogoUrl } from "@/lib/logo";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { BookingRow, type AccountBooking } from "./booking-row";
import { FavoriteRow } from "./favorite-row";
import { ProfileTab } from "./profile-tab";
import { markBookingsSeenAction } from "./actions";
import type { UserMembership } from "@/lib/auth";
import { useT } from "@/lib/i18n/client";

type FavoriteEntry = {
  storeId: string;
  slug: string;
  name: string;
  category: string;
  logoUpdatedAt: string | null;
};

export function AccountTabs({
  upcoming,
  past,
  favorites,
  initialTab = "upcoming",
  attendedCount,
  profile,
}: {
  attendedCount: number;
  upcoming: AccountBooking[];
  past: AccountBooking[];
  favorites: FavoriteEntry[];
  initialTab?: "upcoming" | "favorites" | "past" | "profile";
  profile: {
    identifier: string;
    name: string | null;
    username: string | null;
    avatarUrl: string | null;
    fallbackInitial: string;
    memberships: UserMembership[];
  };
}) {
  const t = useT();
  const [seenIds, setSeenIds] = useState<Set<string>>(new Set());
  // The bottom tab bar links to /account?tab=... which is a soft navigation:
  // this component stays mounted and just receives a new `initialTab` prop
  // rather than remounting, so Tabs has to be controlled (Base UI warns if
  // an uncontrolled Tabs' defaultValue changes after mount instead of
  // actually switching). Adjusting state during render (rather than in an
  // effect) is the documented React pattern for state that should reset
  // when a prop changes, and avoids the extra commit a setState-in-effect
  // would cause.
  const [prevInitialTab, setPrevInitialTab] = useState(initialTab);
  const [activeTab, setActiveTab] = useState(initialTab);
  if (initialTab !== prevInitialTab) {
    setPrevInitialTab(initialTab);
    setActiveTab(initialTab);
  }

  const upcomingUnseenCount = upcoming.filter((b) => b.unseen && !seenIds.has(b.id)).length;
  const pastUnseenCount = past.filter((b) => b.unseen && !seenIds.has(b.id)).length;

  function markTabSeen(rows: AccountBooking[]) {
    const ids = rows.filter((b) => b.unseen && !seenIds.has(b.id)).map((b) => b.id);
    if (ids.length === 0) return;
    setSeenIds((prev) => new Set([...prev, ...ids]));
    markBookingsSeenAction(ids);
  }

  function withLocalSeen(rows: AccountBooking[]): AccountBooking[] {
    return rows.map((b) => (seenIds.has(b.id) ? { ...b, unseen: false } : b));
  }

  return (
    <Tabs
      value={activeTab}
      onValueChange={(value) => {
        setActiveTab(value as typeof activeTab);
        if (value === "upcoming") markTabSeen(upcoming);
        if (value === "past") markTabSeen(past);
      }}
    >
      <TabsList variant="line" className="mb-6 h-auto! w-full justify-start gap-4 overflow-x-auto rounded-none border-b p-0 max-[359px]:justify-between max-[359px]:gap-2 sm:gap-6">
        <TabsTrigger value="upcoming" className={TAB_CLASS}>
          {t("Upcoming")}
          {upcomingUnseenCount > 0 && <Badge className="h-4 min-w-4 px-1 text-[10px]">{upcomingUnseenCount}</Badge>}
        </TabsTrigger>
        <TabsTrigger value="favorites" className={TAB_CLASS}>
          {t("Saved")}
        </TabsTrigger>
        <TabsTrigger value="past" className={TAB_CLASS}>
          {t("Past")}
          {pastUnseenCount > 0 && <Badge className="h-4 min-w-4 px-1 text-[10px]">{pastUnseenCount}</Badge>}
        </TabsTrigger>
        <TabsTrigger value="profile" className={TAB_CLASS}>
          {t("Profile")}
        </TabsTrigger>
      </TabsList>

      <TabsContent value="upcoming" className="flex flex-col gap-3">
        {upcoming.length === 0 ? (
          <EmptyState icon={CalendarDaysIcon} title={t("No upcoming bookings.")} body={t("When you book a service, it shows up here with the time and place.")} cta />
        ) : (
          withLocalSeen(upcoming).map((b) => <BookingRow key={b.id} booking={b} canManage />)
        )}
      </TabsContent>

      <TabsContent value="favorites" className="flex flex-col gap-3">
        {favorites.length === 0 ? (
          <EmptyState icon={HeartIcon} title={t("No saved places yet.")} body={t("Tap the heart on a business to keep it here for next time.")} cta />
        ) : (
          favorites.map((f) => (
            <FavoriteRow
              key={f.storeId}
              storeId={f.storeId}
              slug={f.slug}
              name={f.name}
              category={f.category}
              logoUrl={storeLogoUrl(f.storeId, f.logoUpdatedAt)}
            />
          ))
        )}
      </TabsContent>

      <TabsContent value="past" className="flex flex-col gap-3">
        {past.length === 0 ? (
          <EmptyState icon={HistoryIcon} title={t("No past bookings.")} body={t("Finished, cancelled and declined bookings are kept here.")} />
        ) : (
          withLocalSeen(past).map((b) => <BookingRow key={b.id} booking={b} canManage={false} />)
        )}
      </TabsContent>

      <TabsContent value="profile">
        <ProfileTab
          {...profile}
          stats={{ upcoming: upcoming.length, attended: attendedCount, favorites: favorites.length }}
        />
      </TabsContent>
    </Tabs>
  );
}

const TAB_CLASS =
  "h-auto flex-none rounded-none px-0 pb-3 text-[15px] max-[359px]:text-sm font-normal text-muted-foreground data-active:font-medium data-active:text-foreground after:bottom-[-1px]! after:h-[3px]! after:rounded-full after:bg-primary!";

function EmptyState({ icon: Icon, title, body, cta }: { icon: LucideIcon; title: string; body: string; cta?: boolean }) {
  const t = useT();
  return (
    <div className="surface flex flex-col items-center gap-3 px-4 py-10 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-sage">
        <Icon aria-hidden className="size-6 text-primary" />
      </span>
      <p className="font-serif text-xl font-semibold">{title}</p>
      <p className="max-w-sm text-sm text-muted-foreground">{body}</p>
      {cta && (
        <Button render={<Link href="/" />} nativeButton={false} size="lg" className="mt-2 gap-2 rounded-full px-5">
          {t("Explore businesses")}
          <ArrowRightIcon aria-hidden className="size-4" />
        </Button>
      )}
    </div>
  );
}
