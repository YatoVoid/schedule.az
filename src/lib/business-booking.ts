import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { bakuNowLabeled } from "@/lib/baku-time";
import { enqueueConfirmation } from "@/lib/reminders/enqueue";
import { notifyBooking } from "@/lib/notify";
import { bookingResponseSchema, chargedPriceSchema } from "@/lib/validation";
import type { ActionResult } from "@/app/login/actions";

// Which bookings the caller may touch: the whole business for an admin, their
// own for staff. Callers build this from the session, never from input.
export type BookingScope = Pick<Prisma.BookingWhereInput, "storeId" | "storeMemberId">;

export async function respondToBooking(
  scope: BookingScope,
  bookingId: string,
  status: "CONFIRMED" | "DECLINED",
  note: string,
): Promise<ActionResult> {
  // The TypeScript types don't reach a hand-written request.
  const parsed = bookingResponseSchema.safeParse({ status, note });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const result = await prisma.booking.updateMany({
    where: {
      ...scope,
      id: bookingId,
      status: "PENDING_CONFIRMATION",
      ...(parsed.data.status === "CONFIRMED" ? { startAt: { gt: bakuNowLabeled() } } : {}),
    },
    data: { status: parsed.data.status, note: parsed.data.note || undefined, clientSeenStatusAt: null },
  });
  if (result.count === 0) return { ok: false, error: "Booking not found or already handled" };

  if (parsed.data.status === "CONFIRMED") {
    await enqueueConfirmation(bookingId).catch((err) => console.error("[reminders] failed to queue confirmation", err));
  } else {
    await notifyBooking(bookingId, "declined");
  }
  return { ok: true };
}

export async function completeBooking(scope: BookingScope, bookingId: string, chargedPrice: string): Promise<ActionResult> {
  const parsed = chargedPriceSchema.safeParse(chargedPrice);
  if (!parsed.success) return { ok: false, error: "Enter a valid amount" };

  const result = await prisma.booking.updateMany({
    where: { ...scope, id: bookingId, status: "CONFIRMED", startAt: { lte: bakuNowLabeled() } },
    data: { status: "COMPLETED", priceAzn: parsed.data },
  });
  if (result.count === 0) return { ok: false, error: "You can mark it completed once the appointment has started" };
  return { ok: true };
}

export async function cancelByBusiness(scope: BookingScope, bookingId: string, note: string): Promise<ActionResult> {
  const parsed = bookingResponseSchema.shape.note.safeParse(note);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const result = await prisma.booking.updateMany({
    where: { ...scope, id: bookingId, status: "CONFIRMED", startAt: { gt: bakuNowLabeled() } },
    data: { status: "CANCELLED", note: parsed.data || null, clientSeenStatusAt: null },
  });
  if (result.count === 0) return { ok: false, error: "Booking not found or already handled" };
  await notifyBooking(bookingId, "cancelledByBusiness");
  return { ok: true };
}

export async function markNoShow(scope: BookingScope, bookingId: string): Promise<ActionResult> {
  const result = await prisma.booking.updateMany({
    where: { ...scope, id: bookingId, status: "CONFIRMED", startAt: { lte: bakuNowLabeled() } },
    data: { status: "NO_SHOW" },
  });
  if (result.count === 0) return { ok: false, error: "Booking not found or already handled" };
  return { ok: true };
}
