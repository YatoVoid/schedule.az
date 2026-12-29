"use client";

import Link from "next/link";
import { PlusIcon } from "lucide-react";
import { AvatarUploader } from "@/components/avatar-uploader";
import { Button } from "@/components/ui/button";
import { ProfileName } from "./profile-name";
import { ProfileUsername } from "./profile-username";
import { logoutAction } from "@/app/actions";
import type { UserMembership } from "@/lib/auth";
import { useT } from "@/lib/i18n/client";
import { ConfirmDelete } from "@/components/confirm-delete";
import { deleteAccountAction } from "./delete-account";
import { LanguageSwitcher } from "@/components/language-switcher";

export function ProfileTab({
  identifier,
  name,
  username,
  avatarUrl,
  fallbackInitial,
  memberships,
  stats,
}: {
  identifier: string;
  name: string | null;
  username: string | null;
  avatarUrl: string | null;
  fallbackInitial: string;
  memberships: UserMembership[];
  stats: { upcoming: number; attended: number; favorites: number };
}) {
  const t = useT();
  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-5 md:grid-cols-2">
        <section className="panel-sage flex min-w-0 flex-col gap-4 p-3 sm:p-6">
          <p className="eyebrow text-primary">{t("Your profile")}</p>
          <div className="surface flex flex-wrap items-center gap-4 p-4">
            <AvatarUploader size="md" initialAvatarUrl={avatarUrl} fallbackInitial={fallbackInitial} />
            <div className="flex min-w-0 flex-col gap-1">
              <ProfileName initialName={name} identifier={identifier} />
              <ProfileUsername initialUsername={username} />
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="text-muted-foreground">{t("Language")}</span>
            <LanguageSwitcher />
          </div>
          <form action={logoutAction} className="mt-auto">
            <Button type="submit" className="rounded-full px-5">
              {t("Log out")}
            </Button>
          </form>
        </section>

        <section className="panel-sage flex min-w-0 flex-col gap-4 p-3 sm:p-6">
          <p className="eyebrow text-primary">{t("Your businesses")}</p>
          {memberships.length > 0 ? (
            <div className="surface flex flex-col gap-2 p-4">
              {memberships.map((m) => (
                <Link
                  key={m.storeSlug}
                  href={m.href}
                  className="flex items-center justify-between rounded-lg border bg-background/40 px-3 py-2.5 text-sm hover:bg-sage-soft"
                >
                  <span className="min-w-0 break-words">{m.storeName}</span>
                  <span className="text-xs text-muted-foreground">{t(m.role === "ADMIN" ? "Owner" : "Staff")}</span>
                </Link>
              ))}
              <Link
                href="/onboarding"
                className="mt-2 flex w-fit items-center gap-1.5 text-sm font-medium text-coral underline underline-offset-4"
              >
                <PlusIcon className="size-3.5" />
                {t("Add another business")}
              </Link>
            </div>
          ) : (
            <div className="surface p-4">
              <p className="text-sm font-medium">{t("Own a business?")}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("Start accepting bookings and grow your business with Schedule.az.")}
              </p>
              <Button render={<Link href="/onboarding" />} nativeButton={false} size="sm" className="mt-3">
                {t("List your business")}
              </Button>
            </div>
          )}
        </section>
      </div>

      <dl className="grid grid-cols-3 gap-3 sm:gap-5">
        <Stat label={t("Upcoming")} value={stats.upcoming} />
        <Stat label={t("Attended")} value={stats.attended} />
        <Stat label={t("Saved")} value={stats.favorites} accent />
      </dl>

      <ConfirmDelete
        label={t("Delete my account")}
        warning={t("Your upcoming bookings are cancelled and your name, contact details, photo and reviews are erased. This can't be undone.")}
        word="DELETE"
        prompt={t("Type DELETE to confirm")}
        onConfirm={() => deleteAccountAction()}
      />
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className="surface flex flex-col-reverse items-center gap-1 px-2 py-4">
      <dt className="eyebrow text-muted-foreground">{label}</dt>
      <dd className={`font-serif text-3xl font-semibold ${accent ? "text-coral" : "text-foreground"}`}>{value}</dd>
    </div>
  );
}
