import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { getT } from "@/lib/i18n/server";

export default async function NotFound() {
  const t = await getT();
  return (
    <main data-full-screen className="flex min-h-dvh flex-col items-center justify-center gap-5 px-4 text-center">
      <Logo />
      <h1 className="font-serif text-3xl font-semibold">{t("We couldn't find that page")}</h1>
      <p className="max-w-sm text-muted-foreground">{t("The link may be old, or the business is no longer listed.")}</p>
      <Button render={<Link href="/" />} nativeButton={false} size="lg" className="rounded-full px-5">
        {t("Browse Schedule.az")}
      </Button>
    </main>
  );
}
