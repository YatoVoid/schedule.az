import Link from "next/link";
import { ChevronLeftIcon, StoreIcon } from "lucide-react";
import { getT } from "@/lib/i18n/server";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export async function StudioIntro({
  storeName,
  roleLabel,
  logoUrl,
}: {
  storeName: string;
  roleLabel: string;
  logoUrl: string | null;
}) {
  const t = await getT();
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/"
          className="flex items-center gap-0.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          <ChevronLeftIcon className="size-4" />
          {t("Browse Schedule.az")}
        </Link>
        <p className="flex items-center justify-center gap-2 eyebrow text-primary">
          <StoreIcon className="size-4" />
          {t("Business studio")}
        </p>
      </div>
      <div className="flex items-center gap-4">
        <Avatar className="size-16 shrink-0 rounded-2xl after:rounded-2xl">
          {logoUrl && <AvatarImage src={logoUrl} alt="" className="rounded-2xl" />}
          <AvatarFallback className="rounded-2xl bg-primary text-base font-semibold text-primary-foreground">
            {storeName.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <h1 className="break-words font-serif text-2xl font-semibold tracking-tight sm:text-3xl">{storeName}</h1>
          <p className="text-muted-foreground">{t(roleLabel)}</p>
        </div>
      </div>
    </div>
  );
}
