import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { PRIVACY } from "@/lib/legal";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Privacy") };
}

export default function PrivacyPage() {
  return <LegalPage docs={PRIVACY} updated="2026-12-30" />;
}
