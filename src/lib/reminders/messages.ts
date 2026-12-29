import { buildMapsUrl } from "@/lib/maps-url";
import { tFor } from "@/lib/i18n/server";
import type { Locale } from "@/lib/i18n/core";
import { formatClock, formatDate } from "@/lib/i18n/format";
import { renderEmail } from "@/lib/email-layout";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://schedule.az").replace(/\/+$/, "");
const MAX_ABOUT_CHARS = 200;

export type ReminderContext = {
  kind: "APPOINTMENT" | "WINBACK" | "CONFIRMATION";
  channel: "SMS" | "EMAIL";
  userName: string | null;
  store: {
    name: string;
    slug: string;
    description: string | null;
    address: string | null;
    latitude: number | null;
    longitude: number | null;
  };
  staffName: string | null;
  startAt: Date | null;
  unsubscribeUrl: string | null;
};

export type RenderedReminder = { subject: string; text: string; html?: string };

// SMS text is one line with control characters stripped, so segment counts
// stay predictable whatever an owner pasted into a store field.
function smsClean(s: string): string {
  return s.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
}

function about(store: ReminderContext["store"]): string | null {
  const d = store.description?.trim();
  if (!d) return null;
  return d.length > MAX_ABOUT_CHARS ? `${d.slice(0, MAX_ABOUT_CHARS).trimEnd()}…` : d;
}

export function renderReminder(ctx: ReminderContext, locale: Locale): RenderedReminder {
  const t = tFor(locale);
  const { store, staffName, startAt, userName } = ctx;
  const hello = userName ? t("Hello {name},", { name: userName }) + " " : "";

  if (ctx.kind === "WINBACK") {
    const url = `${SITE_URL}/${store.slug}`;
    const intro = hello + t("It's been a while since your last visit to {store}.", { store: store.name });
    const subject = t("Time for your next visit to {store}?", { store: store.name });
    if (ctx.channel === "SMS") {
      const stop = ctx.unsubscribeUrl ? ` ${t("Stop these reminders")}: ${ctx.unsubscribeUrl}` : "";
      return { subject, text: smsClean(`Schedule.az: ${intro} ${t("Book again")}: ${url}${stop}`) };
    }
    return {
      subject,
      ...renderEmail({
        locale,
        heading: subject,
        intro,
        note: about(store),
        action: { label: t("Book again"), url },
        footnote: ctx.unsubscribeUrl
          ? {
              text: t("You're getting this because you visited {store}.", { store: store.name }),
              linkLabel: t("Stop these reminders"),
              url: ctx.unsubscribeUrl,
            }
          : null,
      }),
    };
  }

  if (!startAt) throw new Error(`${ctx.kind} needs startAt`);
  const date = formatDate(locale, startAt, { weekday: true });
  const time = formatClock(startAt);
  const maps = buildMapsUrl(store);
  const confirmed = ctx.kind === "CONFIRMATION";
  const vars = { store: store.name, date, time };

  const subject = confirmed
    ? t("Your booking at {store} is confirmed", vars)
    : t("Your visit to {store} is today", vars);
  const intro =
    hello +
    (confirmed
      ? t("Your booking at {store} on {date} at {time} is confirmed.", vars)
      : t("A reminder about your visit to {store} today at {time}.", vars));

  if (ctx.channel === "SMS") {
    return { subject, text: smsClean(`Schedule.az: ${intro} ${maps ?? ""}`) };
  }
  return {
    subject,
    ...renderEmail({
      locale,
      heading: subject,
      intro,
      details: [
        [t("When"), `${date}, ${time}`],
        [t("With"), staffName],
        [t("Where"), store.address],
      ],
      action: { label: t("View my bookings"), url: `${SITE_URL}/account` },
      links: maps ? [{ label: t("Open in Google Maps"), url: maps }] : [],
      outro: confirmed ? t("We'll send a reminder on the day.") : t("See you soon."),
    }),
  };
}
