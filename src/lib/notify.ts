import { prisma } from "@/lib/prisma";
import { emailProvider } from "@/lib/email";
import { reserveSend, SendBudgetError } from "@/lib/send-budget";
import { tFor } from "@/lib/i18n/server";
import { DEFAULT_LOCALE, isLocale } from "@/lib/i18n/core";
import { formatDateTime } from "@/lib/i18n/format";
import { renderEmail } from "@/lib/email-layout";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://schedule.az").replace(/\/+$/, "");

// requested: a new or moved booking is waiting for the business.
// declined / cancelledByBusiness go to the customer, cancelled to the team.
export type BookingEvent = "requested" | "declined" | "cancelled" | "cancelledByBusiness";

type Recipient = { email: string | null; locale: string | null };

// Email only: SMS costs money per message and is kept for confirmations and
// reminders. Never throws, so a mail problem can't fail a booking.
export async function notifyBooking(bookingId: string, event: BookingEvent): Promise<void> {
  try {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        service: { select: { name: true } },
        store: { select: { name: true, slug: true, id: true } },
        user: { select: { name: true, phone: true, email: true, locale: true } },
        storeMember: { select: { user: { select: { id: true, name: true } } } },
      },
    });
    if (!booking) return;

    const toCustomer = event !== "cancelled";
    const toTeam = event === "requested" || event === "cancelled";

    const jobs: Promise<void>[] = [];
    if (toCustomer) jobs.push(send(booking.user, event, false));
    if (toTeam) {
      // The person booked, plus the business's admins.
      const team = await prisma.storeMember.findMany({
        where: {
          storeId: booking.store.id,
          active: true,
          OR: [{ role: "ADMIN" }, { userId: booking.storeMember.user.id }],
        },
        select: { user: { select: { email: true, locale: true } } },
      });
      for (const m of team) jobs.push(send(m.user, event, true));
    }
    await Promise.all(jobs);

    async function send(to: Recipient, kind: BookingEvent, team: boolean) {
      if (!to.email || !booking) return;
      const locale = isLocale(to.locale) ? to.locale : DEFAULT_LOCALE;
      const t = tFor(locale);
      const vars = { store: booking.store.name };
      const copy = team
        ? kind === "requested"
          ? [t("New booking request"), t("A customer asked for a time. Accept or decline it in your dashboard.")]
          : [t("A booking was cancelled"), t("A customer cancelled. That time is free again.")]
        : kind === "requested"
          ? [t("Booking request sent to {store}", vars), t("{store} will confirm it. We'll email you as soon as they reply.", vars)]
          : kind === "declined"
            ? [t("{store} couldn't take your booking", vars), t("Choose another time whenever it suits you.")]
            : [t("Your booking at {store} was cancelled", vars), t("The business can no longer take this appointment. Sorry about that.")];

      const content = renderEmail({
        locale,
        heading: copy[0],
        intro: copy[1],
        details: [
          [t("Service"), booking.service.name],
          [t("When"), formatDateTime(locale, booking.startAt)],
          [t("With"), booking.storeMember.user.name],
          [team ? t("Customer") : t("Business"), team ? (booking.user.name ?? booking.user.phone ?? booking.user.email) : booking.store.name],
        ],
        note: kind === "declined" || kind === "cancelledByBusiness" ? booking.note : null,
        action: team
          ? { label: t("Open dashboard"), url: `${SITE_URL}/staff/${booking.store.slug}` }
          : kind === "requested"
            ? { label: t("View my bookings"), url: `${SITE_URL}/account` }
            : { label: t("Book again"), url: `${SITE_URL}/${booking.store.slug}` },
      });

      await reserveSend({ channel: "EMAIL", recipient: to.email, kind: "NOTICE" });
      await emailProvider.send(to.email, copy[0], content.text, { html: content.html });
    }
  } catch (err) {
    if (err instanceof SendBudgetError) return;
    console.error("[notify] booking notice failed", err);
  }
}
