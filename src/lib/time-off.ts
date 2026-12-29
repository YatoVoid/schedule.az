import { prisma } from "@/lib/prisma";
import { bakuNowLabeled } from "@/lib/baku-time";
import { exceptionCovers, type ScheduleException } from "@/lib/schedule";

// Time off doesn't cancel anything by itself, so say what is already booked.
export async function timeOffClashWarning(storeMemberId: string, off: ScheduleException) {
  if (off.type !== "BUSY") return undefined;
  const upcoming = await prisma.booking.findMany({
    where: { storeMemberId, status: { in: ["PENDING_CONFIRMATION", "CONFIRMED"] }, startAt: { gt: bakuNowLabeled() } },
    select: { startAt: true },
  });
  const clashes = upcoming.filter((b) => exceptionCovers(off, b.startAt.toISOString().slice(0, 10)));
  return clashes.length > 0
    ? "Saved. There are bookings on those days: cancel or keep them in the bookings list."
    : undefined;
}
