import { rm } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { bakuNowLabeled } from "@/lib/baku-time";
import { notifyBooking, type BookingEvent } from "@/lib/notify";
import { logSecurityEvent } from "@/lib/security-log";

const storage = (...parts: string[]) => path.join(process.cwd(), "storage", ...parts);

async function cancelUpcoming(where: { storeId?: string; userId?: string }, event: BookingEvent) {
  const upcoming = await prisma.booking.findMany({
    where: { ...where, status: { in: ["PENDING_CONFIRMATION", "CONFIRMED"] }, startAt: { gt: bakuNowLabeled() } },
    select: { id: true },
  });
  await prisma.booking.updateMany({
    where: { id: { in: upcoming.map((b) => b.id) } },
    data: { status: "CANCELLED", clientSeenStatusAt: null },
  });
  for (const b of upcoming) await notifyBooking(b.id, event);
}

export async function deleteStore(storeId: string, byUserId: string) {
  await cancelUpcoming({ storeId }, "cancelledByBusiness");
  await prisma.store.delete({ where: { id: storeId } });
  await Promise.all([
    rm(storage("logos", storeId), { force: true }),
    rm(storage("store-images", storeId), { recursive: true, force: true }),
  ]);
  await logSecurityEvent("STORE_DELETED", { userId: byUserId, storeId });
}

// The row stays, emptied, so a business's booking history and revenue don't
// change when a customer leaves.
export async function eraseAccount(userId: string) {
  await cancelUpcoming({ userId }, "cancelled");
  await prisma.$transaction([
    prisma.favorite.deleteMany({ where: { userId } }),
    prisma.review.deleteMany({ where: { userId } }),
    prisma.scheduledReminder.deleteMany({ where: { userId } }),
    prisma.otpCode.deleteMany({ where: { userId } }),
    prisma.storeMember.updateMany({ where: { userId }, data: { active: false, role: "STAFF" } }),
    prisma.booking.updateMany({ where: { userId }, data: { note: null } }),
    prisma.user.update({
      where: { id: userId },
      data: {
        phone: null,
        email: null,
        name: null,
        username: null,
        avatarMimeType: null,
        avatarUpdatedAt: null,
        winbackOptOut: true,
        deletedAt: new Date(),
      },
    }),
  ]);
  await rm(storage("avatars", userId), { force: true });
  await logSecurityEvent("ACCOUNT_DELETED", { userId });
}
