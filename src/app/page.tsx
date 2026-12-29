import Link from "next/link";
import {
  ArrowRightIcon,
  CalendarDaysIcon,
  CalendarIcon,
  MapPinIcon,
  SearchIcon,
  StoreIcon,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, getUserMemberships } from "@/lib/auth";
import { storeImageUrl } from "@/lib/store-images";
import { distanceKm } from "@/lib/geo";
import { getNextOpenings, isBookableDate, todayIso, addDaysIso, MAX_DAYS_AHEAD } from "@/lib/booking-slots";
import { CATEGORY_GROUPS } from "@/lib/category-groups";
import { getT } from "@/lib/i18n/server";
import { LISTED_STORE } from "@/lib/listed-stores";
import { SiteHeader } from "@/components/site-header";
import { StoreCard, type StoreCardData } from "@/components/store-card";
import { MapDialog } from "@/components/map-dialog";
import { NearMeButton } from "@/components/near-me-button";
import { ChipScroller } from "@/components/chip-scroller";
import { HomeLink } from "@/components/home-link";
import { MoreMenu } from "@/components/more-menu";
import { ScrollAfterFilter } from "@/components/scroll-after-filter";
import { SearchForm } from "@/components/search-form";
import { DateField } from "@/components/date-field";
import { Button } from "@/components/ui/button";

const FEATURED = 8;
const CHIP =
  "flex h-11 shrink-0 items-center gap-2 rounded-full border bg-card px-4 text-sm font-medium shadow-sm transition-colors hover:border-primary/40 max-sm:h-[4.25rem] max-sm:w-[4.25rem] max-[359px]:w-16 max-sm:flex-col max-sm:justify-center max-sm:gap-1.5 max-sm:rounded-2xl max-sm:px-0.5 max-sm:text-center max-sm:text-[10.5px] max-[359px]:text-[10px] max-sm:leading-tight max-sm:[&>svg]:size-5";
const CHIP_ON = "border-primary! bg-primary! text-primary-foreground";

export default async function Home({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  const str = (key: string) => (typeof params[key] === "string" ? (params[key] as string).trim() : "");
  const q = str("q").slice(0, 80);
  const category = str("category");
  const group = CATEGORY_GROUPS.find((g) => g.key === str("group"));
  const date = isBookableDate(str("date")) ? str("date") : "";
  const lat = str("lat") ? Number(str("lat")) : NaN;
  const lng = str("lng") ? Number(str("lng")) : NaN;
  const sort = str("sort");
  const byDistance = sort === "distance" && Number.isFinite(lat) && Number.isFinite(lng);
  const filtering = !!(q || category || group || date || byDistance || sort === "rating");
  const showAll = filtering || str("view") === "all";

  const [t, currentUser, categoryRows, stores] = await Promise.all([
    getT(),
    getCurrentUser(),
    prisma.store.findMany({ where: LISTED_STORE, distinct: ["category"], select: { category: true }, orderBy: { category: "asc" } }),
    prisma.store.findMany({
      where: {
        AND: [
          LISTED_STORE,
          category ? { category } : {},
          group ? { OR: group.keywords.map((k) => ({ category: { contains: k, mode: "insensitive" as const } })) } : {},
          q
            ? {
                OR: [
                  { name: { contains: q, mode: "insensitive" } },
                  { category: { contains: q, mode: "insensitive" } },
                  { services: { some: { active: true, name: { contains: q, mode: "insensitive" } } } },
                  { members: { some: { active: true, user: { name: { contains: q, mode: "insensitive" } } } } },
                ],
              }
            : {},
        ],
      },
      orderBy: { createdAt: "desc" },
      include: {
        images: { orderBy: { position: "asc" } },
        services: { where: { active: true, archived: false }, select: { name: true, priceAzn: true } },
        _count: { select: { bookings: { where: { status: { in: ["CONFIRMED", "COMPLETED"] } } } } },
      },
    }),
  ]);

  const ids = stores.map((s) => s.id);
  const [memberships, openings, favorites, ratings] = await Promise.all([
    currentUser ? getUserMemberships(currentUser.id) : [],
    getNextOpenings(ids, date || undefined),
    currentUser
      ? prisma.favorite.findMany({ where: { userId: currentUser.id, storeId: { in: ids } }, select: { storeId: true } })
      : [],
    prisma.review.groupBy({
      by: ["storeId"],
      where: { storeId: { in: ids } },
      _avg: { rating: true },
      _count: { rating: true },
    }),
  ]);
  const saved = new Set(favorites.map((f) => f.storeId));
  const ratingByStore = new Map(ratings.map((r) => [r.storeId, { average: r._avg.rating!, count: r._count.rating }]));

  const nameCounts = new Map<string, number>();
  for (const s of stores) {
    const key = s.name.trim().toLowerCase();
    nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1);
  }

  const cards = stores
    // With a date picked, only places that can actually take you that day.
    .filter((s) => !date || openings.has(s.id))
    .map((s) => {
      const prices = s.services.flatMap((v) => (v.priceAzn ? [v.priceAzn.toNumber()] : []));
      const duplicate = (nameCounts.get(s.name.trim().toLowerCase()) ?? 0) > 1;
      const card: StoreCardData = {
        id: s.id,
        slug: s.slug,
        name: s.name,
        category: s.category,
        where: s.address || (duplicate ? s.phone || `@${s.slug}` : t("Baku")),
        image: s.images[0] ? storeImageUrl(s.id, s.images[0]) : null,
        fromPrice: prices.length ? Math.min(...prices) : null,
        rating: ratingByStore.get(s.id) ?? null,
        distanceKm: byDistance && s.latitude !== null && s.longitude !== null ? distanceKm(lat, lng, s.latitude, s.longitude) : null,
        opening: openings.get(s.id) ?? null,
        isFavorited: saved.has(s.id),
      };
      return { card, store: s };
    });

  // Stores without coordinates or reviews sort after those that have them.
  if (byDistance) cards.sort((a, b) => (a.card.distanceKm ?? Infinity) - (b.card.distanceKm ?? Infinity));
  else if (sort === "rating") cards.sort((a, b) => (b.card.rating?.average ?? 0) - (a.card.rating?.average ?? 0));
  else cards.sort((a, b) => b.store._count.bookings - a.store._count.bookings);

  const mapStores = cards.flatMap(({ card, store }, i) =>
    store.latitude === null || store.longitude === null
      ? []
      : [
          {
            id: store.id,
            slug: store.slug,
            name: store.name,
            category: store.category,
            address: store.address,
            description: store.description,
            images: card.image ? store.images.map((img) => storeImageUrl(store.id, img)) : [],
            rating: card.rating,
            services: store.services.map((v) => ({ name: v.name, priceAzn: v.priceAzn?.toString() ?? null })),
            index: i + 1,
            latitude: store.latitude,
            longitude: store.longitude,
          },
        ],
  );

  const shown = showAll ? cards : cards.slice(0, FEATURED);
  const categories = categoryRows.map((c) => c.category);

  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader loggedIn={!!currentUser} userName={currentUser?.name} memberships={memberships} />

      <main className="flex flex-1 flex-col">
        <section className="relative isolate">
          <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden bg-[#3b3a3e]">
            {/* Photo: Zulfugar Karimov on Unsplash (Unsplash License). */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/hero-skyline.jpg"
              alt=""
              fetchPriority="high"
              className="size-full object-cover object-[70%_40%] lg:ml-[18%] lg:w-[82%]"
            />
            <div className="absolute inset-0 bg-black/35 lg:bg-transparent lg:bg-gradient-to-r lg:from-[#3b3a3e] lg:from-18% lg:via-[#3b3a3e]/55 lg:via-40% lg:to-transparent lg:to-70%" />
          </div>

          <div className="mx-auto max-w-7xl px-4 pt-12 pb-8 sm:px-6 sm:pt-16 lg:pt-14 lg:pb-10">
            <h1 className="max-w-xl text-[2.5rem] leading-[1.05] font-bold tracking-tight text-white sm:text-6xl lg:text-7xl">
              {t("Make time for what matters.")}
            </h1>
            <p className="mt-4 max-w-md text-base text-white/90 sm:text-lg">
              {t("Book trusted places in Baku in just a few clicks.")}
            </p>

            <SearchForm
              className="text-foreground mt-7 grid max-w-4xl grid-cols-2 gap-px overflow-hidden rounded-2xl border bg-border shadow-lg shadow-primary/5 md:grid-cols-[1.6fr_0.8fr_1fr_auto]"
            >
              <label className="col-span-2 flex h-14 items-center gap-3 bg-card px-4 md:col-span-1">
                <SearchIcon aria-hidden className="size-5 shrink-0" />
                <span className="sr-only">{t("What are you looking for?")}</span>
                <input
                  key={`${q}:${str("focus")}`}
                  autoFocus={str("focus") === "search"}
                  type="search"
                  name="q"
                  defaultValue={q}
                  placeholder={t("What are you looking for?")}
                  className="h-full w-full min-w-0 bg-transparent outline-none placeholder:text-muted-foreground"
                />
              </label>
              <div className="flex h-14 items-center gap-2 bg-card px-4 text-sm">
                <MapPinIcon aria-hidden className="size-5 shrink-0" />
                {t("Baku")}
              </div>
              <label className="flex h-14 min-w-0 items-center gap-2 bg-card px-3 focus-within:ring-2 focus-within:ring-ring focus-within:ring-inset sm:px-4">
                <CalendarIcon aria-hidden className="size-5 shrink-0" />
                <span className="sr-only">{t("When?")}</span>
                <DateField
                  key={date}
                  name="date"
                  defaultValue={date}
                  min={todayIso()}
                  max={addDaysIso(todayIso(), MAX_DAYS_AHEAD)}
                />
              </label>
              {group && <input type="hidden" name="group" value={group.key} />}
              <div className="col-span-2 bg-card p-2 md:col-span-1">
                <Button type="submit" size="lg" className="h-10! w-full gap-2 rounded-lg px-6">
                  {t("Search")}
                  <ArrowRightIcon aria-hidden className="size-4" />
                </Button>
              </div>
            </SearchForm>

            <nav aria-label={t("Categories")} className="mt-4 flex items-center gap-2 text-foreground sm:gap-2.5">
              <ChipScroller>
                {CATEGORY_GROUPS.map((g) => {
                  const Icon = g.icon;
                  const on = g.key === group?.key;
                  return (
                    <HomeLink
                      key={g.key}
                      href={on ? "/" : `/?group=${g.key}`}
                      aria-current={on ? "true" : undefined}
                      className={`${CHIP} ${on ? CHIP_ON : ""}`}
                    >
                      <Icon aria-hidden className="size-4" />
                      {t(g.label)}
                    </HomeLink>
                  );
                })}
              </ChipScroller>
              <div className="flex shrink-0 gap-2 border-l border-white/30 pl-2 sm:gap-2.5 sm:pl-2.5">
                <MoreMenu categories={categories} className={CHIP} />
                <NearMeButton className={CHIP} />
              </div>
            </nav>
          </div>
        </section>

        <ScrollAfterFilter />
        <section id="results" className="mx-auto w-full max-w-7xl scroll-mt-20 px-4 py-8 sm:px-6">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
            <div>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {filtering ? t("Search results") : t("Popular in Baku")}
              </h2>
              {filtering && <p className="text-sm text-muted-foreground">{t.n(cards.length, "place")}</p>}
            </div>
            {(filtering || cards.length > FEATURED) && (
              <HomeLink
                href={showAll ? "/" : "/?view=all"}
                className="flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-medium text-primary"
              >
                {filtering ? t("Clear filters") : showAll ? t("Show fewer") : t("View all")}
                <ArrowRightIcon aria-hidden className="size-4" />
              </HomeLink>
            )}
          </div>

          {shown.length === 0 ? (
            <div className="surface flex flex-col items-center gap-3 px-6 py-12 text-center">
              <CalendarDaysIcon aria-hidden className="size-8 text-primary" />
              <p className="max-w-sm text-muted-foreground">
                {filtering ? t("No businesses match that search.") : t("The first businesses are joining now.")}
              </p>
              <Button
                render={filtering ? <HomeLink href="/" /> : <Link href="/login?next=/onboarding" />}
                nativeButton={false}
                variant="outline"
                size="lg"
                className="rounded-full px-5"
              >
                {filtering ? t("Clear filters") : t("List your business")}
              </Button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {shown.map(({ card }) => (
                <StoreCard key={card.id} store={card} isLoggedIn={!!currentUser} />
              ))}
            </div>
          )}
        </section>

        <section className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 pb-10 sm:px-6">
          {mapStores.length > 0 && (
            <div className="surface flex flex-col gap-3 p-6">
              <h2 className="text-2xl font-semibold tracking-tight">{t("Discover more places")}</h2>
              <p className="max-w-sm text-sm text-muted-foreground">
                {t("Explore businesses across Baku and find services near you.")}
              </p>
              <MapDialog stores={mapStores} />
            </div>
          )}
          <div className="relative isolate flex flex-col gap-3 overflow-hidden rounded-2xl bg-[#ebebe8] p-6 sm:p-8">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/hero-skyline.jpg"
              alt=""
              loading="lazy"
              className="absolute inset-y-0 right-0 -z-10 hidden h-full w-1/2 object-cover object-[70%_40%] opacity-35 grayscale [mask-image:linear-gradient(to_right,transparent,black_70%)] md:block"
            />
            <h2 className="flex items-center gap-3 text-2xl font-semibold tracking-tight">
              <StoreIcon aria-hidden className="size-6 text-primary" />
              {t("Own a business?")}
            </h2>
            <p className="max-w-md text-sm">{t("Start accepting bookings and grow your business with Schedule.az.")}</p>
            <Button
              render={<Link href="/login?next=/onboarding" />}
              nativeButton={false}
              variant="outline"
              size="lg"
              className="w-fit gap-2 rounded-full border-primary/60 bg-transparent px-5"
            >
              {t("List your business")}
              <ArrowRightIcon aria-hidden className="size-4" />
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}
