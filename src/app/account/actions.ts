"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import {
  getSlotsForMemberService,
  getAvailableDaysInRange,
  isBookableDate,
  withStoreCalendarLock,
} from "@/lib/booking-slots";
import { notifyBooking } from "@/lib/notify";
import { bakuNowLabeled } from "@/lib/baku-time";
import type { ActionResult } from "@/app/login/actions";

// Each reschedule sends the booking back to the staff queue and, once
// re-accepted, fires a fresh confirmation message. Cap how often one
// booking can go around that loop.
const MAX_RESCHEDULES_PER_BOOKING = 6;
const RESCHEDULE_COOLDOWN_MS = 60 * 1000;

export async function getRescheduleDatesAction(
  bookingId: string,
  fromIso: string,
  toIso: string,
): Promise<{ ok: true; dates: string[] } | { ok: false; error: string }> {
  const user = await requireUser();

  const booking = await prisma.booking.findFirst({
    where: { id: bookingId, userId: user.id },
    include: { service: true },
  });
  if (!booking) return { ok: false, error: "Booking not found" };

  const dates = await getAvailableDaysInRange(
    booking.storeMemberId,
    booking.service.durationMin,
    fromIso,
    toIso,
    bookingId,
  );
  return { ok: true, dates };
}

export async function getRescheduleSlotsAction(
  bookingId: string,
  dateIso: string,
): Promise<{ ok: true; slots: number[] } | { ok: false; error: string }> {
  const user = await requireUser();

  const booking = await prisma.booking.findFirst({
    where: { id: bookingId, userId: user.id },
    include: { service: true },
  });
  if (!booking) return { ok: false, error: "Booking not found" };

  if (!isBookableDate(dateIso)) return { ok: true, slots: [] };
  const slots = await getSlotsForMemberService(booking.storeMemberId, booking.service.durationMin, dateIso, bookingId);
  return { ok: true, slots };
}

export async function rescheduleBookingAction(
  bookingId: string,
  dateIso: string,
  startMinute: number,
): Promise<ActionResult> {
  const user = await requireUser();

  const booking = await prisma.booking.findFirst({
    where: { id: bookingId, userId: user.id },
    include: { service: true, storeMember: { select: { active: true } } },
  });
  if (!booking) return { ok: false, error: "Booking not found" };
  if (!["PENDING_CONFIRMATION", "CONFIRMED"].includes(booking.status) || booking.startAt <= bakuNowLabeled()) {
    return { ok: false, error: "This booking can't be changed anymore" };
  }
  if (!booking.storeMember.active) {
    return { ok: false, error: "That professional is no longer available. Cancel and book again." };
  }
  if (booking.rescheduleCount >= MAX_RESCHEDULES_PER_BOOKING) {
    return { ok: false, error: "This booking has been changed too many times. Cancel it and book again." };
  }
  if (booking.rescheduledAt && Date.now() - booking.rescheduledAt.getTime() < RESCHEDULE_COOLDOWN_MS) {
    return { ok: false, error: "You just changed this booking. Give it a minute before changing it again." };
  }

  if (!isBookableDate(dateIso) || !Number.isInteger(startMinute)) {
    return { ok: false, error: "Pick a date and time" };
  }
  const startAt = new Date(`${dateIso}T00:00:00.000Z`);
  startAt.setUTCMinutes(startMinute);
  const endAt = new Date(startAt.getTime() + booking.service.durationMin * 60_000);

  // Moving the time means the staff member should reconfirm it, so this
  // resets to pending even if it was already confirmed. rescheduledAt lets
  // the staff queue show "moved" instead of looking like a brand new request.
  const moved = await withStoreCalendarLock(booking.storeId, async (tx) => {
    const slots = await getSlotsForMemberService(
      booking.storeMemberId,
      booking.service.durationMin,
      dateIso,
      bookingId,
      tx,
    );
    if (!slots.includes(startMinute)) return false;
    const clash = await tx.booking.findFirst({
      where: {
        id: { not: booking.id },
        userId: user.id,
        status: { in: ["PENDING_CONFIRMATION", "CONFIRMED"] },
        startAt: { lt: endAt },
        endAt: { gt: startAt },
      },
      select: { id: true },
    });
    if (clash) return false;
    // Only a still-open booking moves, even if staff changed it meanwhile.
    const updated = await tx.booking.updateMany({
      where: { id: booking.id, status: { in: ["PENDING_CONFIRMATION", "CONFIRMED"] } },
      data: {
        startAt,
        endAt,
        status: "PENDING_CONFIRMATION",
        rescheduledAt: new Date(),
        rescheduleCount: { increment: 1 },
      },
    });
    return updated.count === 1;
  });
  if (!moved) return { ok: false, error: "That time was just taken, pick another" };

  await notifyBooking(booking.id, "requested");

  revalidatePath("/account");
  return { ok: true };
}

export async function cancelBookingAction(bookingId: string): Promise<ActionResult> {
  const user = await requireUser();

  const result = await prisma.booking.updateMany({
    where: {
      id: bookingId,
      userId: user.id,
      status: { in: ["PENDING_CONFIRMATION", "CONFIRMED"] },
      startAt: { gt: bakuNowLabeled() },
    },
    data: { status: "CANCELLED" },
  });
  if (result.count === 0) return { ok: false, error: "Booking not found" };

  await notifyBooking(bookingId, "cancelled");

  revalidatePath("/account");
  return { ok: true };
}

// Called when the customer actually opens the tab where an unseen
// status-change lives, that's the whole "notification," a badge that
// disappears once looked at, not a separate read/unread toggle to manage.
export async function markBookingsSeenAction(bookingIds: string[]): Promise<ActionResult> {
  const user = await requireUser();
  if (bookingIds.length === 0) return { ok: true };

  await prisma.booking.updateMany({
    where: { id: { in: bookingIds }, userId: user.id, clientSeenStatusAt: null },
    data: { clientSeenStatusAt: new Date() },
  });

  return { ok: true };
}

export async function removeFavoriteAction(storeId: string): Promise<ActionResult> {
  const user = await requireUser();

  await prisma.favorite.deleteMany({ where: { userId: user.id, storeId } });
  revalidatePath("/account");
  return { ok: true };
}
