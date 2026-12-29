import { requireStoreAdmin, getUserMemberships } from "@/lib/auth";
import { storeLogoUrl } from "@/lib/logo";
import { SiteHeader } from "@/components/site-header";
import { StudioIntro } from "@/components/studio-intro";
import { getT } from "@/lib/i18n/server";

export default async function AdminLayout({
  children,
  params,
}: LayoutProps<"/admin/[slug]">) {
  const { slug } = await params;
  const { user, membership } = await requireStoreAdmin(slug);
  const memberships = await getUserMemberships(user.id);

  const t = await getT();

  const links = [
    { href: `/admin/${slug}`, label: t("Overview") },
    { href: `/admin/${slug}/bookings`, label: t("Bookings") },
    { href: `/admin/${slug}/services`, label: t("Services") },
    { href: `/admin/${slug}/staff`, label: t("Staff") },
    { href: `/admin/${slug}/reviews`, label: t("Reviews") },
    { href: `/admin/${slug}/settings`, label: t("Branding") },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader
        loggedIn
        userName={user.name}
        memberships={memberships}
        links={links}
        scrollLinksOnMobile
        currentSlug={slug}
      />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        <StudioIntro
          storeName={membership.store.name}
          roleLabel={"Owner"}
          logoUrl={storeLogoUrl(membership.store.id, membership.store.logoUpdatedAt)}
        />
        {children}
      </main>
    </div>
  );
}
