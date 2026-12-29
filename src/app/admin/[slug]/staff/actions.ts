"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireStoreAdmin } from "@/lib/auth";
import { normalizePhone, isDevTestPhone } from "@/lib/phone";
import { requestOtp, verifyOtp, OtpRateLimitError, type Identifier } from "@/lib/otp";
import { staffInviteSchema, otpCodeSchema, emailSchema } from "@/lib/validation";
import { logSecurityEvent } from "@/lib/security-log";
import { bakuNowLabeled } from "@/lib/baku-time";
import { notifyBooking } from "@/lib/notify";
import type { ActionResult } from "@/app/login/actions";

// A team member is identified by phone, or by email while (or wherever) text
// messages aren't an option.
function resolveStaff(raw: string): Identifier | { error: string } {
  if (raw.includes("@")) {
    const parsed = emailSchema.safeParse(raw);
    return parsed.success ? { type: "email", value: parsed.data.toLowerCase() } : { error: parsed.error.issues[0].message };
  }
  if (isDevTestPhone(raw)) return { type: "phone", value: raw.trim() };
  const parsed = staffInviteSchema.safeParse({ phone: raw });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const phone = normalizePhone(parsed.data.phone);
  return phone ? { type: "phone", value: phone } : { error: "Enter a valid Azerbaijani phone number" };
}

const isDevIdentifier = (id: Identifier) => id.type === "phone" && isDevTestPhone(id.value);

// Step 1: send a verification code to the person the admin wants to add.
// Same OTP machinery as login (src/lib/otp.ts): it also creates the User row
// for someone new, so step 2 can look it up. Nobody is added without reading
// their code back.
export async function sendStaffInviteCodeAction(slug: string, raw: string): Promise<ActionResult> {
  const { membership } = await requireStoreAdmin(slug);

  const identifier = resolveStaff(raw);
  if ("error" in identifier) return { ok: false, error: identifier.error };

  if (isDevIdentifier(identifier)) {
    // Dev bypass: step 2 accepts "0000" directly, same as login.
    await prisma.user.upsert({ where: { phone: identifier.value }, update: {}, create: { phone: identifier.value } });
    return { ok: true };
  }

  try {
    await requestOtp(identifier, { purpose: "STAFF_INVITE", businessName: membership.store.name });
    return { ok: true };
  } catch (err) {
    if (err instanceof OtpRateLimitError) return { ok: false, error: err.message };
    console.error(err);
    return { ok: false, error: "Couldn't send a code. Try again." };
  }
}

// Step 2: the admin enters the code back, which creates the membership.
export async function confirmStaffInviteAction(
  slug: string,
  raw: string,
  rawCode: string,
  role: "ADMIN" | "STAFF" = "STAFF",
): Promise<ActionResult> {
  const { membership } = await requireStoreAdmin(slug);

  const identifier = resolveStaff(raw);
  if ("error" in identifier) return { ok: false, error: identifier.error };

  let userId: string;
  if (isDevIdentifier(identifier)) {
    if (rawCode.trim() !== "0000") return { ok: false, error: "Incorrect or expired code" };
    const user = await prisma.user.upsert({ where: { phone: identifier.value }, update: {}, create: { phone: identifier.value } });
    userId = user.id;
  } else {
    const codeParsed = otpCodeSchema.safeParse(rawCode);
    if (!codeParsed.success) return { ok: false, error: codeParsed.error.issues[0].message };
    const user = await verifyOtp(identifier, codeParsed.data, "STAFF_INVITE");
    if (!user) return { ok: false, error: "Incorrect or expired code" };
    userId = user.id;
  }

  const existing = await prisma.storeMember.findUnique({
    where: { storeId_userId: { storeId: membership.storeId, userId } },
  });
  if (existing?.active) return { ok: false, error: "That person is already on your team" };
  if (role !== "ADMIN" && role !== "STAFF") return { ok: false, error: "Pick a role" };

  // Someone who was removed and invited again gets their old row back.
  await prisma.storeMember.upsert({
    where: { storeId_userId: { storeId: membership.storeId, userId } },
    update: { active: true, role },
    create: { storeId: membership.storeId, userId, role },
  });
  await logSecurityEvent("STAFF_ADDED", { userId: membership.userId, storeId: membership.storeId, detail: `added ${userId} as ${role}` });

  revalidatePath(`/admin/${slug}/staff`);
  return { ok: true };
}

export async function removeStaffAction(slug: string, memberId: string): Promise<ActionResult> {
  const { membership } = await requireStoreAdmin(slug);

  if (memberId === membership.id) {
    return { ok: false, error: "You can't remove yourself" };
  }

  const result = await prisma.storeMember.updateMany({
    where: { id: memberId, storeId: membership.storeId, active: true, isOwner: false },
    data: { active: false, role: "STAFF" },
  });
  if (result.count === 0) return { ok: false, error: "Team member not found" };
  // Their upcoming appointments can't happen: cancel and tell the customers.
  const upcoming = await prisma.booking.findMany({
    where: {
      storeMemberId: memberId,
      status: { in: ["PENDING_CONFIRMATION", "CONFIRMED"] },
      startAt: { gt: bakuNowLabeled() },
    },
    select: { id: true },
  });
  await prisma.booking.updateMany({
    where: { id: { in: upcoming.map((b) => b.id) } },
    data: { status: "CANCELLED", clientSeenStatusAt: null },
  });
  for (const b of upcoming) await notifyBooking(b.id, "cancelledByBusiness");
  await logSecurityEvent("STAFF_REMOVED", { userId: membership.userId, storeId: membership.storeId, detail: `removed member ${memberId}` });

  revalidatePath(`/admin/${slug}/staff`);
  return { ok: true };
}
