import { SiteHeader } from "@/components/site-header";
import { getCurrentUser, getUserMemberships } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { formatDate } from "@/lib/i18n/format";
import type { LegalDoc } from "@/lib/legal";
import type { Locale } from "@/lib/i18n/core";

const EMAIL = /([a-z]+@schedule\.az)/;

export async function LegalPage({ docs, updated }: { docs: Record<Locale, LegalDoc>; updated: string }) {
  const currentUser = await getCurrentUser();
  const memberships = currentUser ? await getUserMemberships(currentUser.id) : [];
  const t = await getT();
  const doc = docs[t.locale];

  return (
    <div className="flex min-h-full flex-col">
      <SiteHeader loggedIn={!!currentUser} memberships={memberships} />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
        <h1 className="font-serif text-3xl font-semibold tracking-tight break-words">{doc.title}</h1>
        <p className="text-sm text-muted-foreground">
          {t("Last updated {date}.", { date: formatDate(t.locale, `${updated}T00:00:00.000Z`, { year: true }) })}
          {t.locale !== "en" && ` ${t("If translations differ, the English text applies.")}`}
        </p>
        {doc.sections.map(([heading, paragraphs]) => (
          <section key={heading} className="flex flex-col gap-2">
            <h2 className="font-serif text-xl font-semibold">{heading}</h2>
            {paragraphs.map((p) => (
              <p key={p} className="leading-relaxed break-words">
                {p.split(EMAIL).map((part, i) =>
                  EMAIL.test(part) ? (
                    <a key={i} href={`mailto:${part}`} className="underline underline-offset-4">
                      {part}
                    </a>
                  ) : (
                    part
                  ),
                )}
              </p>
            ))}
          </section>
        ))}
      </main>
    </div>
  );
}
