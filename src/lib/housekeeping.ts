import { prisma } from "@/lib/prisma";
import { bakuNowLabeled } from "@/lib/baku-time";

const DAY_MS = 24 * 60 * 60 * 1000;

// Requests nobody answered in time are closed, and short-lived security
// records are deleted on the schedule the privacy policy states.
export async function runHousekeeping(now: Date = new Date()) {
  const before = (days: number) => ({ createdAt: { lt: new Date(now.getTime() - days * DAY_MS) } });
  await prisma.booking.updateMany({
    where: { status: "PENDING_CONFIRMATION", startAt: { lt: bakuNowLabeled(now) } },
    data: { status: "CANCELLED", clientSeenStatusAt: null },
  });
  await prisma.otpCode.deleteMany({ where: before(1) });
  await prisma.messageSend.deleteMany({ where: before(30) });
  await prisma.securityEvent.deleteMany({ where: before(180) });
}
