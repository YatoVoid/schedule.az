import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { getCurrentUser, getUserMemberships } from "@/lib/auth";
import { verifyUnsubscribeToken } from "@/lib/unsubscribe";
import { Button } from "@/components/ui/button";
import { stopWinbackReminders } from "./actions";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Reminder settings"), robots: { index: false } };
}

export default async function UnsubscribePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ done?: string }>;
}) {
  const { token } = await params;
  const query = await searchParams;
  const currentUser = await getCurrentUser();
  const memberships = currentUser ? await getUserMemberships(currentUser.id) : [];

  const userId = verifyUnsubscribeToken(token);
  const done = query.done === "1";
  const t = await getT();

  return (
    <div className="flex min-h-full flex-col">
      <SiteHeader loggedIn={!!currentUser} memberships={memberships} />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-16">
        {!userId ? (
          <>
            <h1 className="font-serif text-2xl font-semibold">{t("Link not valid")}</h1>
            <p className="text-sm text-muted-foreground">{t("This reminder link is mistyped or no longer works. Open the link from a recent message.")}</p>
          </>
        ) : done ? (
          <>
            <h1 className="font-serif text-2xl font-semibold">{t("Reminders stopped")}</h1>
            <p className="text-sm text-muted-foreground">{t("You won't get come-back reminders any more. Reminders about booked appointments still go out.")}</p>
          </>
        ) : (
          <>
            <h1 className="font-serif text-2xl font-semibold">{t("Stop come-back reminders")}</h1>
            <p className="text-sm text-muted-foreground">{t("These are the occasional messages inviting you to book again. Appointment reminders are separate and keep coming.")}</p>
            <form action={stopWinbackReminders}>
              <input type="hidden" name="token" value={token} />
              <Button type="submit" size="lg">{t("Stop these reminders")}</Button>
            </form>
          </>
        )}
      </main>
    </div>
  );
}
