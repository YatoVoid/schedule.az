import Link from "next/link";
import { StarIcon } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireStoreAdmin } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { CopyLink } from "@/components/copy-link";
import { StatusPill } from "@/components/status-pill";
import { bakuNowLabeled } from "@/lib/baku-time";
import { getT } from "@/lib/i18n/server";
import { formatClock, formatPrice } from "@/lib/i18n/format";

const TOP_CUSTOMERS_LIMIT = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

export default async function AdminOverviewPage({ params }: PageProps<"/admin/[slug]">) {
  const { slug } = await params;
  const { membership } = await requireStoreAdmin(slug);
  const storeId = membership.storeId;
  const t = await getT();

  // Booking times are Baku wall-clock digits, so day and month edges are too.
  const now = bakuNowLabeled();
  const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const nextMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

  const [hoursSet, serviceCount, members, upcomingCount, pendingCount, today, completed, kept, rating] = await Promise.all([
    prisma.staffAvailability.count({ where: { storeMember: { storeId, active: true } } }),
    prisma.service.count({ where: { storeId, active: true } }),
    prisma.storeMember.findMany({ where: { storeId, active: true }, include: { user: true } }),
    prisma.booking.count({
      where: { storeId, status: { in: ["PENDING_CONFIRMATION", "CONFIRMED"] }, startAt: { gte: now } },
    }),
    prisma.booking.count({ where: { storeId, status: "PENDING_CONFIRMATION" } }),
    prisma.booking.findMany({
      where: {
        storeId,
        status: { in: ["PENDING_CONFIRMATION", "CONFIRMED", "COMPLETED"] },
        startAt: { gte: dayStart, lt: new Date(dayStart.getTime() + DAY_MS) },
      },
      include: { service: true, user: true, storeMember: { include: { user: true } } },
      orderBy: { startAt: "asc" },
    }),
    // Revenue is what was actually charged on completed jobs, not list prices.
    prisma.booking.findMany({
      where: { storeId, status: "COMPLETED", startAt: { gte: monthStart, lt: nextMonth } },
      select: { priceAzn: true, storeMemberId: true },
    }),
    prisma.booking.findMany({
      where: { storeId, status: { in: ["CONFIRMED", "COMPLETED"] } },
      select: { userId: true, user: { select: { name: true, phone: true, email: true } } },
    }),
    prisma.review.aggregate({ where: { storeId }, _avg: { rating: true }, _count: { rating: true } }),
  ]);

  const revenue = completed.reduce((sum, b) => sum + (b.priceAzn?.toNumber() ?? 0), 0);

  // Every team member is listed, even with nothing this month.
  const team = members
    .map((m) => {
      const mine = completed.filter((b) => b.storeMemberId === m.id);
      return {
        id: m.id,
        name: m.user.name ?? m.user.phone ?? t("Team member"),
        count: mine.length,
        revenue: mine.reduce((sum, b) => sum + (b.priceAzn?.toNumber() ?? 0), 0),
      };
    })
    .sort((a, b) => b.count - a.count);

  const customers = new Map<string, { name: string; count: number }>();
  for (const b of kept) {
    const entry = customers.get(b.userId) ?? { name: b.user.name ?? b.user.phone ?? b.user.email ?? t("Customer"), count: 0 };
    entry.count += 1;
    customers.set(b.userId, entry);
  }
  const repeat = [...customers.entries()].filter(([, c]) => c.count > 1).sort((a, b) => b[1].count - a[1].count);

  const checklist = [
    { done: serviceCount > 0, label: t("Add at least one service"), href: `/admin/${slug}/services` },
    { done: hoursSet > 0, label: t("Set working hours, so customers can book"), href: `/admin/${slug}/staff/${membership.id}` },
    { done: !!membership.store.address, label: t("Add your address and description"), href: `/admin/${slug}/settings` },
  ];

  const stats = [
    { label: t("Needs a response"), value: pendingCount, href: `/admin/${slug}/bookings`, accent: pendingCount > 0 },
    { label: t("Upcoming bookings"), value: upcomingCount, href: `/admin/${slug}/bookings` },
    { label: t("Active services"), value: serviceCount, href: `/admin/${slug}/services` },
    { label: t("Team"), value: members.length, href: `/admin/${slug}/staff` },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className={`surface p-4 transition-colors hover:border-primary/40 ${s.accent ? "bg-blossom!" : ""}`}
          >
            <p className="text-2xl font-semibold">{s.value}</p>
            <p className="text-sm text-muted-foreground">{s.label}</p>
          </Link>
        ))}
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="font-serif text-xl font-semibold">{t("Today's schedule")}</h2>
        {today.length === 0 ? (
          <p className="surface p-5 text-sm text-muted-foreground">{t("Nothing booked for today.")}</p>
        ) : (
          <ul className="surface divide-y">
            {today.map((b) => (
              <li key={b.id} className="flex items-start gap-3 p-3 sm:p-4">
                <span className="w-12 shrink-0 font-semibold text-primary">{formatClock(b.startAt)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium break-words">{b.service.name}</span>
                  <span className="block text-sm break-words text-muted-foreground">
                    {b.user.name ?? t("Customer")} · {b.storeMember.user.name ?? t("Team member")}
                    {(b.user.phone ?? b.user.email) && ` · ${b.user.phone ?? b.user.email}`}
                  </span>
                </span>
                <StatusPill status={b.status} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {checklist.some((c) => !c.done) && (
        <section className="surface flex flex-col gap-3 p-5">
          <h2 className="font-serif text-xl font-semibold">{t("Get set up")}</h2>
          {(serviceCount === 0 || hoursSet === 0) && (
            <p className="text-sm text-muted-foreground">
              {t("Your business appears in the directory once it has a service and working hours.")}
            </p>
          )}
          {checklist.map((c) => (
            <div key={c.href} className="flex items-center justify-between gap-3">
              <span className={`text-sm ${c.done ? "text-muted-foreground line-through" : ""}`}>
                {c.done ? "✓ " : "○ "}
                {c.label}
              </span>
              {!c.done && (
                <Button render={<Link href={c.href} />} nativeButton={false} variant="outline">
                  {t("Go")}
                </Button>
              )}
            </div>
          ))}
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="font-serif text-xl font-semibold">{t("This month")}</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="surface p-4">
            <p className="text-xl font-semibold sm:text-2xl">{completed.length}</p>
            <p className="text-sm break-words text-muted-foreground">{t("Completed bookings")}</p>
          </div>
          <div className="surface p-4">
            <p className="text-xl font-semibold sm:text-2xl">{formatPrice(Math.round(revenue))}</p>
            <p className="text-sm break-words text-muted-foreground">{t("Revenue charged")}</p>
          </div>
          <Link href={`/admin/${slug}/reviews`} className="surface p-4 hover:border-primary/40 max-sm:col-span-2">
            <p className="flex items-center gap-1 text-xl font-semibold sm:text-2xl">
              <StarIcon aria-hidden className="size-4 fill-[#d98c1f] text-[#d98c1f]" />
              {rating._count.rating > 0 ? rating._avg.rating!.toFixed(1) : "—"}
            </p>
            <p className="text-sm text-muted-foreground">{t.n(rating._count.rating, "review")}</p>
          </Link>
        </div>

        <ul className="surface divide-y">
          {team.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 p-3 text-sm sm:px-4">
              <span className="min-w-0 break-words font-medium">{m.name}</span>
              <span className="shrink-0 text-muted-foreground">
                {t.n(m.count, "booking")} · {formatPrice(Math.round(m.revenue))}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-serif text-xl font-semibold">{t("Repeat customers")}</h2>
        {customers.size === 0 ? (
          <p className="surface p-5 text-sm text-muted-foreground">{t("No customers yet.")}</p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              {t("{count} of {total} customers have booked more than once ({rate}%)", {
                count: repeat.length,
                total: customers.size,
                rate: Math.round((repeat.length / customers.size) * 100),
              })}
            </p>
            {repeat.length > 0 && (
              <ul className="surface divide-y">
                {repeat.slice(0, TOP_CUSTOMERS_LIMIT).map(([id, c]) => (
                  <li key={id} className="flex items-center justify-between gap-3 p-3 text-sm sm:px-4">
                    <span className="min-w-0 break-words font-medium">{c.name}</span>
                    <span className="shrink-0 text-muted-foreground">{t.n(c.count, "booking")}</span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-serif text-xl font-semibold">{t("Your public booking page")}</h2>
        <CopyLink path={`/${slug}`} />
        <p className="text-sm text-muted-foreground">{t("Share this on Instagram or wherever your customers find you.")}</p>
      </section>
    </div>
  );
}
