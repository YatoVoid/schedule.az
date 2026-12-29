"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireStoreAdmin } from "@/lib/auth";
import { respondToBooking, completeBooking, cancelByBusiness, markNoShow } from "@/lib/business-booking";
import type { ActionResult } from "@/app/login/actions";

export async function adminRespondToBookingAction(
  slug: string,
  bookingId: string,
  status: "CONFIRMED" | "DECLINED",
  note: string,
): Promise<ActionResult> {
  const { membership } = await requireStoreAdmin(slug);
  const result = await respondToBooking({ storeId: membership.storeId }, bookingId, status, note);
  revalidatePath(`/admin/${slug}/bookings`);
  return result;
}

export async function adminCompleteBookingAction(
  slug: string,
  bookingId: string,
  chargedPrice: string,
): Promise<ActionResult> {
  const { membership } = await requireStoreAdmin(slug);
  const result = await completeBooking({ storeId: membership.storeId }, bookingId, chargedPrice);
  revalidatePath(`/admin/${slug}/bookings`);
  return result;
}

export async function adminCancelBookingAction(
  slug: string,
  bookingId: string,
  note: string,
): Promise<ActionResult> {
  const { membership } = await requireStoreAdmin(slug);
  const result = await cancelByBusiness({ storeId: membership.storeId }, bookingId, note);
  revalidatePath(`/admin/${slug}/bookings`);
  return result;
}

export async function adminNoShowAction(
  slug: string,
  bookingId: string,
): Promise<ActionResult> {
  const { membership } = await requireStoreAdmin(slug);
  const result = await markNoShow({ storeId: membership.storeId }, bookingId);
  revalidatePath(`/admin/${slug}/bookings`);
  return result;
}
