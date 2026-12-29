"use client";

import Link from "next/link";
import { useT } from "@/lib/i18n/client";

// Clickwrap: unchecked by default, and the server actions refuse to send or
// verify a code without it. Links open in a new tab so the half-filled form
// isn't lost.
export function TermsCheckbox({
  id,
  checked,
  onChange,
}: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const t = useT();
  return (
    <label htmlFor={id} className="flex items-start gap-2.5 text-sm leading-snug text-muted-foreground">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-4 shrink-0 accent-primary"
      />
      <span>
        {t("I accept the terms and privacy policy.")}{" "}
        <Link href="/terms" target="_blank" className="font-medium text-foreground underline underline-offset-4">
          {t("Terms")}
        </Link>
        {" · "}
        <Link href="/privacy" target="_blank" className="font-medium text-foreground underline underline-offset-4">
          {t("Privacy")}
        </Link>
      </span>
    </label>
  );
}
