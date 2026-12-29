"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireStoreMember } from "@/lib/auth";
import { availabilitySchema, availabilityExceptionSchema } from "@/lib/validation";
import { respondToBooking, completeBooking, cancelByBusiness, markNoShow } from "@/lib/business-booking";
import { timeOffClashWarning } from "@/lib/time-off";
import type { ActionResult } from "@/app/login/actions";

export async function setAvailabilityAction(
  slug: string,
  input: { dayOfWeek: string; open: boolean; startMinute: string; endMinute: string },
): Promise<ActionResult> {
  const { membership } = await requireStoreMember(slug);

  if (!input.open) {
    await prisma.staffAvailability.deleteMany({
      where: { storeMemberId: membership.id, dayOfWeek: Number(input.dayOfWeek) },
    });
    revalidatePath(`/staff/${slug}`);
    return { ok: true };
  }

  const parsed = availabilitySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  if (parsed.data.endMinute <= parsed.data.startMinute) {
    return { ok: false, error: "End time must be after start time" };
  }

  await prisma.staffAvailability.upsert({
    where: {
      storeMemberId_dayOfWeek: {
        storeMemberId: membership.id,
        dayOfWeek: parsed.data.dayOfWeek,
      },
    },
    update: { startMinute: parsed.data.startMinute, endMinute: parsed.data.endMinute },
    create: {
      storeMemberId: membership.id,
      dayOfWeek: parsed.data.dayOfWeek,
      startMinute: parsed.data.startMinute,
      endMinute: parsed.data.endMinute,
    },
  });

  revalidatePath(`/staff/${slug}`);
  return { ok: true };
}

export async function addExceptionAction(
  slug: string,
  input: { startDate: string; endDate: string; type: "BUSY" | "FREE"; recurringAnnually: boolean; label: string },
): Promise<ActionResult> {
  const { membership } = await requireStoreMember(slug);

  const parsed = availabilityExceptionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  await prisma.availabilityException.create({
    data: {
      storeMemberId: membership.id,
      startDate: new Date(`${parsed.data.startDate}T00:00:00.000Z`),
      endDate: new Date(`${parsed.data.endDate}T00:00:00.000Z`),
      type: parsed.data.type,
      recurringAnnually: parsed.data.recurringAnnually,
      label: parsed.data.label || null,
    },
  });

  revalidatePath(`/staff/${slug}`);
  return { ok: true, warning: await timeOffClashWarning(membership.id, parsed.data) };
}

export async function updateExceptionAction(
  slug: string,
  exceptionId: string,
  input: { startDate: string; endDate: string; type: "BUSY" | "FREE"; recurringAnnually: boolean; label: string },
): Promise<ActionResult> {
  const { membership } = await requireStoreMember(slug);

  const parsed = availabilityExceptionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const result = await prisma.availabilityException.updateMany({
    where: { id: exceptionId, storeMemberId: membership.id },
    data: {
      startDate: new Date(`${parsed.data.startDate}T00:00:00.000Z`),
      endDate: new Date(`${parsed.data.endDate}T00:00:00.000Z`),
      type: parsed.data.type,
      recurringAnnually: parsed.data.recurringAnnually,
      label: parsed.data.label || null,
    },
  });
  if (result.count === 0) return { ok: false, error: "Not found" };

  revalidatePath(`/staff/${slug}`);
  return { ok: true, warning: await timeOffClashWarning(membership.id, parsed.data) };
}

export async function deleteExceptionAction(slug: string, exceptionId: string): Promise<ActionResult> {
  const { membership } = await requireStoreMember(slug);

  const result = await prisma.availabilityException.deleteMany({
    where: { id: exceptionId, storeMemberId: membership.id },
  });
  if (result.count === 0) return { ok: false, error: "Not found" };

  revalidatePath(`/staff/${slug}`);
  return { ok: true };
}

export async function respondToBookingAction(
  slug: string,
  bookingId: string,
  status: "CONFIRMED" | "DECLINED",
  note: string,
): Promise<ActionResult> {
  const { membership } = await requireStoreMember(slug);
  const result = await respondToBooking({ storeMemberId: membership.id }, bookingId, status, note);
  revalidatePath(`/staff/${slug}`);
  return result;
}

export async function completeBookingAction(
  slug: string,
  bookingId: string,
  chargedPrice: string,
): Promise<ActionResult> {
  const { membership } = await requireStoreMember(slug);
  const result = await completeBooking({ storeMemberId: membership.id }, bookingId, chargedPrice);
  revalidatePath(`/staff/${slug}`);
  return result;
}

export async function cancelBookingByStaffAction(
  slug: string,
  bookingId: string,
  note: string,
): Promise<ActionResult> {
  const { membership } = await requireStoreMember(slug);
  const result = await cancelByBusiness({ storeMemberId: membership.id }, bookingId, note);
  revalidatePath(`/staff/${slug}`);
  return result;
}

export async function noShowAction(
  slug: string,
  bookingId: string,
): Promise<ActionResult> {
  const { membership } = await requireStoreMember(slug);
  const result = await markNoShow({ storeMemberId: membership.id }, bookingId);
  revalidatePath(`/staff/${slug}`);
  return result;
}
