import { prisma } from "@/lib/prisma";
import { requireStoreAdmin } from "@/lib/auth";
import { storeLogoUrl } from "@/lib/logo";
import { storeImageUrl } from "@/lib/store-images";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GalleryUploader } from "@/components/gallery-uploader";
import { getT } from "@/lib/i18n/server";
import { SettingsForm } from "./settings-form";
import { GoogleReviewForm } from "./google-review-form";
import { DeleteBusiness } from "./delete-business";

export default async function SettingsPage({
  params,
}: PageProps<"/admin/[slug]/settings">) {
  const { slug } = await params;
  const { membership } = await requireStoreAdmin(slug);
  const store = membership.store;
  const t = await getT();
  const images = await prisma.storeImage.findMany({
    where: { storeId: store.id },
    orderBy: { position: "asc" },
  });

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("Branding")}</CardTitle>
        </CardHeader>
        <CardContent>
          <SettingsForm
            slug={slug}
            initial={{
              name: store.name,
              category: store.category,
              address: store.address ?? "",
              phone: store.phone ?? "",
              description: store.description ?? "",
              logoUrl: storeLogoUrl(store.id, store.logoUpdatedAt),
              latitude: store.latitude,
              longitude: store.longitude,
            }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("Photos")}</CardTitle>
        </CardHeader>
        <CardContent>
          <GalleryUploader
            slug={slug}
            initialImages={images.map((img) => ({ id: img.id, url: storeImageUrl(store.id, img) }))}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("Reviews")}</CardTitle>
        </CardHeader>
        <CardContent>
          <GoogleReviewForm slug={slug} initialUrl={store.googleReviewUrl ?? ""} />
        </CardContent>
      </Card>

      {membership.isOwner && <DeleteBusiness slug={slug} name={store.name} />}
    </div>
  );
}
