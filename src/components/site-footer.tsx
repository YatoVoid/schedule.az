import Link from "next/link";
import { getT } from "@/lib/i18n/server";
import { LanguageSwitcher } from "@/components/language-switcher";

export async function SiteFooter() {
  const t = await getT();
  return (
    <footer className="mt-auto border-t px-4 sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4 text-sm text-muted-foreground">
        <span className="font-serif font-semibold text-foreground">Schedule.az</span>
        <LanguageSwitcher />
        <span className="flex items-center gap-4">
          <Link href="/privacy" className="py-2 hover:text-foreground">
            {t("Privacy")}
          </Link>
          <Link href="/terms" className="py-2 hover:text-foreground">
            {t("Terms")}
          </Link>
        </span>
      </div>
    </footer>
  );
}
