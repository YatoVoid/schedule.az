import Link from "next/link";
import { ClockIcon, StarIcon } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { FavoriteHeartButton } from "@/components/favorite-heart-button";
import { getT } from "@/lib/i18n/server";
import { formatDate, formatPrice } from "@/lib/i18n/format";
import { formatMinutes } from "@/lib/schedule";
import { todayIso, addDaysIso, type Opening } from "@/lib/booking-slots";

export type StoreCardData = {
  id: string;
  slug: string;
  name: string;
  category: string;
  // Address, or whatever else tells two same-named businesses apart.
  where: string;
  image: string | null;
  fromPrice: number | null;
  rating: { average: number; count: number } | null;
  distanceKm: number | null;
  opening: Opening | null;
  isFavorited: boolean;
};

export async function StoreCard({ store, isLoggedIn }: { store: StoreCardData; isLoggedIn: boolean }) {
  const t = await getT();
  const distance =
    store.distanceKm === null
      ? null
      : store.distanceKm < 1
        ? `${Math.round(store.distanceKm * 1000)} m`
        : `${store.distanceKm.toFixed(1)} km`;

  let availability: string | null = null;
  if (store.opening) {
    const { dateIso, minute } = store.opening;
    const time = formatMinutes(minute);
    availability =
      dateIso === todayIso()
        ? t("Available: {time}", { time })
        : dateIso === addDaysIso(todayIso(), 1)
          ? t("Tomorrow: {time}", { time })
          : `${formatDate(t.locale, `${dateIso}T00:00:00.000Z`)}, ${time}`;
  }

  return (
    <article className="group surface relative flex flex-col overflow-hidden transition-shadow hover:shadow-lg">
      <div className="relative aspect-[16/10] overflow-hidden bg-sage">
        {store.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={store.image}
            alt=""
            loading="lazy"
            className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-primary/60">
            <CategoryIcon category={store.category} className="size-10" />
          </div>
        )}
        {store.rating && (
          <span className="absolute top-3 right-3 flex items-center gap-1 rounded-lg bg-card px-2 py-1 text-xs font-semibold shadow-sm">
            <StarIcon aria-hidden className="size-3 fill-[#d98c1f] text-[#d98c1f]" />
            {store.rating.average.toFixed(1)}
            <span className="sr-only">{t.n(store.rating.count, "review")}</span>
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="line-clamp-2 break-words text-base font-semibold">
              {/* The whole card is the link; the heart sits above it. */}
              <Link href={`/${store.slug}`} className="after:absolute after:inset-0">
                {store.name}
              </Link>
            </h3>
            <p className="line-clamp-2 break-words text-sm text-muted-foreground">
              {t(store.category)} • {store.where}
              {distance && ` • ${distance}`}
            </p>
            <p className="mt-1 text-sm font-semibold">
              {store.fromPrice !== null ? t("from {price}", { price: formatPrice(store.fromPrice) }) : t("Price in store")}
            </p>
          </div>
          <FavoriteHeartButton
            storeId={store.id}
            initialFavorited={store.isFavorited}
            isLoggedIn={isLoggedIn}
            className="relative z-10 -mt-1.5 -mr-1.5"
          />
        </div>
        <p
          className={`mt-auto flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium ${
            availability ? "bg-sage text-primary" : "bg-muted text-muted-foreground"
          }`}
        >
          <ClockIcon aria-hidden className="size-4 shrink-0" />
          <span className="truncate">{availability ?? t("No open times this week")}</span>
        </p>
      </div>
    </article>
  );
}
