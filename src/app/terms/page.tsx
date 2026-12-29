import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { TERMS } from "@/lib/legal";
import { getT } from "@/lib/i18n/server";
import { TERMS_VERSION } from "@/lib/terms";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Terms") };
}

export default function TermsPage() {
  return <LegalPage docs={TERMS} updated={TERMS_VERSION} />;
}
