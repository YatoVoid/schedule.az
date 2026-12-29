"use client";

import { useTransition } from "react";
import { setLocaleAction } from "@/lib/i18n/actions";
import { LOCALES } from "@/lib/i18n/core";
import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ className }: { className?: string }) {
  const t = useT();
  const [isPending, startTransition] = useTransition();

  return (
    <div role="group" aria-label={t("Language")} className={cn("flex items-center gap-0.5", className)}>
      {LOCALES.map((locale) => (
        <button
          key={locale}
          type="button"
          lang={locale}
          aria-pressed={t.locale === locale}
          disabled={isPending}
          onClick={() => startTransition(() => setLocaleAction(locale))}
          className={cn(
            "h-9 min-w-9 rounded-full px-2 text-xs font-medium uppercase transition-colors",
            t.locale === locale ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {locale}
        </button>
      ))}
    </div>
  );
}
