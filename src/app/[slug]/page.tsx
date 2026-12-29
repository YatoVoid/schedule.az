import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { StarIcon, MapPinIcon, PhoneIcon } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, getUserMemberships } from "@/lib/auth";
import { SiteHeader } from "@/components/site-header";
import { storeLogoUrl } from "@/lib/logo";
import { storeImageUrl } from "@/lib/store-images";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { StoreGallery } from "@/components/store-gallery";
import { ReviewForm } from "@/components/review-form";
import { FavoriteHeartButton } from "@/components/favorite-heart-button";
import { BookingFlow } from "./booking-flow";
import { getT } from "@/lib/i18n/server";
import { smsAvailable } from "@/lib/sms";

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const store = await prisma.store.findUnique({
    where: { slug },
    include: { images: { orderBy: { position: "asc" }, take: 1 } },
  });
  if (!store) return {};

  const t = await getT();
  const title = t("{store}, book online in Baku", { store: store.name });
  const description =
    store.description?.trim() ||
    t("Book an appointment at {store}. {category}, {address}.", {
      store: store.name,
      category: t(store.category),
      address: store.address ?? t("Baku"),
    });
  const image = store.images[0] ? storeImageUrl(store.id, store.images[0]) : storeLogoUrl(store.id, store.logoUpdatedAt);
  const ogImage = image ?? "/opengraph-image";

  return {
    title,
    description,
    alternates: { canonical: `/${store.slug}` },
    openGraph: {
      title,
      description,
      url: `/${store.slug}`,
      type: "website",
      images: [{ url: ogImage }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function StorePage({
  params,
}: PageProps<"/[slug]">) {
  const { slug } = await params;

  const store = await prisma.store.findUnique({
    where: { slug },
    include: {
      services: { where: { active: true, archived: false }, orderBy: { createdAt: "asc" } },
      // Only members who've actually set working hours are bookable — being
      // an admin/owner doesn't make someone a bookable professional, having
      // hours configured does. Otherwise an owner who just manages the shop
      // shows up as bookable by default, which isn't what most owners want.
      members: { where: { active: true, availability: { some: {} } }, include: { user: true }, orderBy: { role: "asc" } },
      images: { orderBy: { position: "asc" } },
    },
  });
  if (!store) notFound();
  const t = await getT();

  const currentUser = await getCurrentUser();
  const memberships = currentUser ? await getUserMemberships(currentUser.id) : [];
  const [favorite, ratingAgg, existingReview, completedBooking] = await Promise.all([
    currentUser
      ? prisma.favorite.findUnique({ where: { userId_storeId: { userId: currentUser.id, storeId: store.id } } })
      : null,
    prisma.review.aggregate({ where: { storeId: store.id }, _avg: { rating: true }, _count: { rating: true } }),
    currentUser
      ? prisma.review.findUnique({ where: { userId_storeId: { userId: currentUser.id, storeId: store.id } } })
      : null,
    currentUser
      ? prisma.booking.findFirst({
          where: { userId: currentUser.id, storeId: store.id, status: "COMPLETED" },
          select: { id: true },
        })
      : null,
  ]);
  const ratingSummary = ratingAgg._count.rating > 0 ? { average: ratingAgg._avg.rating!, count: ratingAgg._count.rating } : null;

  const logoUrl = storeLogoUrl(store.id, store.logoUpdatedAt);
  const galleryImages = store.images.map((img) => storeImageUrl(store.id, img));

  const bookingFlow = (
    <BookingFlow
      storeSlug={slug}
      storeName={store.name}
      storeAddress={store.address}
      professionals={store.members.map((m) => ({ id: m.id, name: m.user.name ?? t("Team member") }))}
      services={store.services.map((s) => ({
        id: s.id,
        name: s.name,
        durationMin: s.durationMin,
        priceAzn: s.priceAzn ? s.priceAzn.toString() : null,
      }))}
      initialUser={
        currentUser && {
          id: currentUser.id,
          name: currentUser.name,
          phone: currentUser.phone,
          email: currentUser.email,
          termsVersion: currentUser.termsVersion,
        }
      }
      smsReady={smsAvailable()}
    />
  );

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://schedule.az";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${siteUrl}/${store.slug}`,
    name: store.name,
    url: `${siteUrl}/${store.slug}`,
    ...(store.description ? { description: store.description } : {}),
    ...(store.address ? { address: { "@type": "PostalAddress", streetAddress: store.address, addressLocality: "Baku", addressCountry: "AZ" } } : {}),
    ...(store.latitude !== null && store.longitude !== null
      ? { geo: { "@type": "GeoCoordinates", latitude: store.latitude, longitude: store.longitude } }
      : {}),
    ...(store.phone ? { telephone: store.phone } : {}),
    ...(logoUrl || galleryImages[0] ? { image: `${siteUrl}${logoUrl ?? galleryImages[0]}` } : {}),
    ...(ratingSummary
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: ratingSummary.average,
            reviewCount: ratingSummary.count,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
    ...(store.services.length
      ? {
          makesOffer: store.services.map((s) => ({
            "@type": "Offer",
            itemOffered: { "@type": "Service", name: s.name },
            ...(s.priceAzn ? { price: s.priceAzn.toString(), priceCurrency: "AZN" } : {}),
          })),
        }
      : {}),
  };

  return (
    <>
      <SiteHeader loggedIn={!!currentUser} userName={currentUser?.name} memberships={memberships} />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />

        <header className="flex items-start gap-4">
          <Avatar className="size-14 shrink-0 sm:size-16">
            {logoUrl && <AvatarImage src={logoUrl} alt="" />}
            <AvatarFallback className="bg-primary text-lg font-semibold text-primary-foreground">
              {store.name.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h1 className="font-serif text-2xl font-semibold tracking-tight break-words sm:text-4xl">{store.name}</h1>
            <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
              {ratingSummary && (
                <span className="flex items-center gap-1 text-foreground">
                  <StarIcon aria-hidden className="size-3.5 fill-[#d98c1f] text-[#d98c1f]" />
                  <span className="font-semibold">{ratingSummary.average.toFixed(1)}</span>
                  <span className="text-muted-foreground">({t.n(ratingSummary.count, "review")})</span>
                </span>
              )}
              <span>{t(store.category)}</span>
            </p>
            {(store.address || store.phone) && (
              <div className="flex flex-col items-start gap-x-4 text-sm text-muted-foreground sm:flex-row sm:items-center">
                {store.address && (
                  <span className="flex items-center gap-1.5 py-1">
                    <MapPinIcon aria-hidden className="size-3.5 shrink-0" />
                    {store.address}
                  </span>
                )}
                {store.phone && (
                  <a href={`tel:${store.phone}`} className="flex items-center gap-1.5 py-1 text-primary underline-offset-4 hover:underline">
                    <PhoneIcon aria-hidden className="size-3.5 shrink-0" />
                    {store.phone}
                  </a>
                )}
              </div>
            )}
          </div>
          <FavoriteHeartButton storeId={store.id} initialFavorited={!!favorite} isLoggedIn={!!currentUser} />
        </header>

        {galleryImages.length > 0 && <StoreGallery images={galleryImages} />}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
          {/* One BookingFlow instance, first on phones and a sticky rail at lg+. */}
          <section aria-label={t("Book an appointment")} className="flex flex-col gap-3 lg:sticky lg:top-20 lg:col-start-2 lg:row-start-1">
            <h2 className="font-serif text-xl font-semibold">{t("Book an appointment")}</h2>
            {bookingFlow}
          </section>

          <div className="flex min-w-0 flex-col gap-6 lg:row-start-1">
            {store.description && (
              <section className="flex flex-col gap-2">
                <h2 className="font-serif text-xl font-semibold">{t("About")}</h2>
                <p className="leading-relaxed break-words text-muted-foreground">{store.description}</p>
              </section>
            )}

            {store.latitude !== null && store.longitude !== null && (
              <section className="flex flex-col gap-2">
                <h2 className="font-serif text-xl font-semibold">{t("Location")}</h2>
                <div className="overflow-hidden rounded-2xl border">
                  <iframe
                    title={t("Location")}
                    src={`https://www.google.com/maps?q=${store.latitude},${store.longitude}&z=16&output=embed`}
                    className="h-60 w-full"
                    loading="lazy"
                  />
                </div>
              </section>
            )}

            {completedBooking && (
              <ReviewForm
                storeSlug={slug}
                initialReview={existingReview ? { rating: existingReview.rating, message: existingReview.message } : null}
                googleReviewUrl={store.googleReviewUrl}
              />
            )}
          </div>
        </div>
      </main>
    </>
  );
}
