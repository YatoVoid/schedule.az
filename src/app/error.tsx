"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useT();
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-24 text-center">
      <h1 className="font-serif text-3xl font-semibold">{t("Something went wrong")}</h1>
      <p className="max-w-sm text-muted-foreground">{t("Try again. If it keeps happening, come back in a few minutes.")}</p>
      <Button size="lg" className="rounded-full px-5" onClick={reset}>
        {t("Try again")}
      </Button>
    </main>
  );
}
