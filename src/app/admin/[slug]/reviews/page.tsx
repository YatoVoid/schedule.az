import { StarIcon } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireStoreAdmin } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { formatDate } from "@/lib/i18n/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function AdminReviewsPage({
  params,
}: PageProps<"/admin/[slug]/reviews">) {
  const { slug } = await params;
  const { membership } = await requireStoreAdmin(slug);
  const storeId = membership.storeId;
  const t = await getT();

  const [ratingAgg, reviews] = await Promise.all([
    prisma.review.aggregate({ where: { storeId }, _avg: { rating: true }, _count: { rating: true } }),
    prisma.review.findMany({
      where: { storeId },
      include: { user: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const countByStars = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: reviews.filter((r) => r.rating === stars).length,
  }));

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="text-xl font-medium tracking-tight">{t("Ratings")}</CardTitle>
          {ratingAgg._count.rating > 0 && (
            <div className="flex items-center gap-2 rounded-full border bg-secondary px-4 py-1.5">
              <StarIcon className="size-4 text-primary" fill="currentColor" />
              <span className="text-xl font-medium tabular-nums">{ratingAgg._avg.rating!.toFixed(1)}</span>
              <span className="text-xs text-muted-foreground">
                {t.n(ratingAgg._count.rating, "review")}
              </span>
            </div>
          )}
        </CardHeader>
        <CardContent>
          {ratingAgg._count.rating === 0 ? (
            <p className="text-sm text-muted-foreground">{t("No reviews yet.")}</p>
          ) : (
            <dl className="grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-3">
              {countByStars.map(({ stars, count }) => (
                <div key={stars} className="flex flex-col-reverse gap-1 rounded-xl border px-3 py-2.5">
                  <dt className="text-xs text-muted-foreground">
                    {t.n(stars, "star")}
                  </dt>
                  <dd className="text-lg tabular-nums">{count}</dd>
                </div>
              ))}
            </dl>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="text-xl font-medium tracking-tight">{t("Reviews")}</CardTitle>
          {reviews.length > 0 && (
            <span className="rounded-full border bg-secondary px-3 py-1 text-sm text-muted-foreground">
              {t.n(reviews.length, "review")}
            </span>
          )}
        </CardHeader>
        <CardContent>
          {reviews.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("No reviews yet.")}</p>
          ) : (
            <div className="flex flex-col gap-3">
              {reviews.map((r) => (
                <div key={r.id} className="flex flex-col gap-2 rounded-xl border p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-0.5 text-primary" aria-label={t("{n} of 5", { n: r.rating })}>
                      {Array.from({ length: 5 }, (_, i) => (
                        <StarIcon key={i} className="size-4" fill={i < r.rating ? "currentColor" : "none"} />
                      ))}
                    </span>
                    <span className="text-xs text-muted-foreground">{formatDate(t.locale, r.createdAt, { year: true })}</span>
                  </div>
                  {r.message && <p className="text-base">{r.message}</p>}
                  <p className="text-xs text-muted-foreground">
                    {r.user.name ?? t("Customer")}
                    {r.user.phone ? ` · ${r.user.phone}` : ""}
                    {r.user.email ? ` · ${r.user.email}` : ""}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
