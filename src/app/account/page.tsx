import { prisma } from "@/lib/prisma";
import { requireUser, getUserMemberships } from "@/lib/auth";
import { userAvatarUrl } from "@/lib/avatar";
import { getT } from "@/lib/i18n/server";
import { bakuNowLabeled } from "@/lib/baku-time";
import { SiteHeader } from "@/components/site-header";
import { AccountTabs } from "./account-tabs";
import type { AccountBooking } from "./booking-row";

function initials(name: string | null, fallback: string): string {
  if (!name) return fallback.slice(0, 1).toUpperCase();
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
}

export default async function AccountPage({
  searchParams,
}: PageProps<"/account">) {
  const { tab } = await searchParams;
  const initialTab = tab === "favorites" || tab === "past" || tab === "profile" ? tab : "upcoming";

  const user = await requireUser("/account");
  const memberships = await getUserMemberships(user.id);
  const t = await getT();
  const now = bakuNowLabeled();

  const [upcoming, past, favorites, attendedCount] = await Promise.all([
    prisma.booking.findMany({
      where: { userId: user.id, status: { in: ["PENDING_CONFIRMATION", "CONFIRMED"] }, endAt: { gte: now } },
      include: { store: true, service: true, storeMember: { include: { user: true } } },
      orderBy: { startAt: "asc" },
    }),
    prisma.booking.findMany({
      where: {
        userId: user.id,
        OR: [{ status: { notIn: ["PENDING_CONFIRMATION", "CONFIRMED"] } }, { endAt: { lt: now } }],
      },
      include: { store: true, service: true, storeMember: { include: { user: true } } },
      orderBy: { startAt: "desc" },
      take: 20,
    }),
    prisma.favorite.findMany({
      where: { userId: user.id },
      include: { store: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.booking.count({ where: { userId: user.id, status: "COMPLETED" } }),
  ]);

  const avatarUrl = userAvatarUrl(user.id, user.avatarUpdatedAt);

  function toRow(b: (typeof upcoming)[number]): AccountBooking {
    return {
      id: b.id,
      storeName: b.store.name,
      storeSlug: b.store.slug,
      storeAddress: b.store.address,
      storeCategory: b.store.category,
      serviceName: b.service.name,
      staffName: b.storeMember.user.name ?? t("Team member"),
      startAt: b.startAt.toISOString(),
      endAt: b.endAt.toISOString(),
      status: b.status,
      note: b.note,
      unseen: b.clientSeenStatusAt === null && ["CONFIRMED", "DECLINED", "CANCELLED"].includes(b.status),
    };
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader loggedIn userName={user.name} memberships={memberships} />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
        <div className="flex items-center gap-4">
          <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary font-semibold text-primary-foreground">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarUrl} alt="" className="size-full object-cover" />
            ) : (
              initials(user.name, user.phone ?? user.email ?? "?")
            )}
          </div>
          <h1 className="min-w-0 font-serif text-2xl font-semibold tracking-tight break-words sm:text-3xl">
            {user.name ? t("Hello, {name}", { name: user.name.split(" ")[0] }) : t("Hello")}
          </h1>
        </div>

        <AccountTabs
          initialTab={initialTab}
          attendedCount={attendedCount}
          upcoming={upcoming.map(toRow)}
          past={past.map(toRow)}
          favorites={favorites.map((f) => ({
            storeId: f.store.id,
            slug: f.store.slug,
            name: f.store.name,
            category: f.store.category,
            logoUpdatedAt: f.store.logoUpdatedAt ? f.store.logoUpdatedAt.toISOString() : null,
          }))}
          profile={{
            identifier: user.phone ?? user.email ?? "",
            name: user.name,
            username: user.username,
            avatarUrl,
            fallbackInitial: initials(user.name, user.phone ?? user.email ?? "?"),
            memberships,
          }}
        />
      </main>
    </div>
  );
}
