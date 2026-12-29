// Two people grabbing the same slot at once: exactly one may get it, and a
// past date gets nothing. Builds and removes its own store.
// Run against a local database only: npx tsx scripts/verify-double-booking.ts
import assert from "node:assert";
import { prisma } from "../src/lib/prisma";
import { addDaysIso, getSlotsForMemberService, todayIso, withStoreCalendarLock } from "../src/lib/booking-slots";

async function main() {
  const store = await prisma.store.create({
    data: { slug: `lock-verify-${Date.now()}`, name: "Lock Verify", category: "Barbershop" },
  });
  const user = await prisma.user.create({ data: { email: `lock-${Date.now()}@example.test` } });
  try {
    const service = await prisma.service.create({ data: { storeId: store.id, name: "Cut", durationMin: 30 } });
    const member = await prisma.storeMember.create({
      data: {
        storeId: store.id,
        userId: user.id,
        role: "STAFF",
        availability: { create: [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({ dayOfWeek, startMinute: 540, endMinute: 1080 })) },
      },
    });
    const date = addDaysIso(todayIso(), 2);
    const minute = 600;

    const book = () =>
      withStoreCalendarLock(store.id, async (tx) => {
        const free = await getSlotsForMemberService(member.id, 30, date, undefined, tx);
        if (!free.includes(minute)) return false;
        const startAt = new Date(`${date}T00:00:00.000Z`);
        startAt.setUTCMinutes(minute);
        await tx.booking.create({
          data: {
            storeId: store.id,
            serviceId: service.id,
            storeMemberId: member.id,
            userId: user.id,
            startAt,
            endAt: new Date(startAt.getTime() + 30 * 60_000),
            status: "PENDING_CONFIRMATION",
          },
        });
        return true;
      });

    const results = await Promise.all(Array.from({ length: 8 }, book));
    assert.equal(results.filter(Boolean).length, 1, "exactly one booking must win");
    assert.deepEqual(await getSlotsForMemberService(member.id, 30, addDaysIso(todayIso(), -1)), []);
    console.log("PASS  one winner out of 8, no slots in the past");
  } finally {
    await prisma.store.delete({ where: { id: store.id } });
    await prisma.user.delete({ where: { id: user.id } });
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
