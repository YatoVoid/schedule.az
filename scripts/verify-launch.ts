// Checks the booking rules, team invites and deletion against a local
// database. Builds its own rows under a "launch-verify" slug and removes them.
// Run: npx tsx scripts/verify-launch.ts
import crypto from "node:crypto";
import { prisma } from "../src/lib/prisma";
import { bakuNowLabeled } from "../src/lib/baku-time";
import { computeAvailableSlots } from "../src/lib/schedule";
import { respondToBooking, completeBooking, cancelByBusiness, markNoShow } from "../src/lib/business-booking";
import { runHousekeeping } from "../src/lib/housekeeping";
import { deleteStore, eraseAccount } from "../src/lib/deletion";
import { verifyOtp } from "../src/lib/otp";
import { LISTED_STORE } from "../src/lib/listed-stores";
import { googleReviewUrlSchema } from "../src/lib/validation";

const SLUG = "launch-verify";
const DOMAIN = "@launch-verify.test";
const DAY = 24 * 60 * 60 * 1000;
let failures = 0;

function check(name: string, ok: boolean) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
  if (!ok) failures++;
}

async function cleanup() {
  await prisma.store.deleteMany({ where: { slug: { startsWith: SLUG } } });
  await prisma.user.deleteMany({ where: { OR: [{ email: { endsWith: DOMAIN } }, { name: "launch-verify" }] } });
}

async function main() {
  await cleanup();

  const newYearOff = { startDate: "2026-12-30", endDate: "2027-01-03", type: "BUSY" as const, recurringAnnually: true };
  const slotsOn = (dateIso: string) =>
    computeAvailableSlots({
      dateIso,
      dayOfWeek: 1,
      serviceDurationMin: 30,
      weeklyHours: { 1: { startMinute: 600, endMinute: 720 } },
      exceptions: [newYearOff],
      existingBookings: [],
      now: new Date("2026-12-01T00:00:00Z"),
    }).length;
  check("yearly time off across New Year closes 1 January", slotsOn("2027-01-01") === 0);
  check("and leaves 4 January open", slotsOn("2027-01-04") > 0);

  const owner = await prisma.user.create({ data: { email: `owner${DOMAIN}` } });
  const client = await prisma.user.create({ data: { email: `client${DOMAIN}`, name: "launch-verify" } });
  const store = await prisma.store.create({
    data: { slug: SLUG, name: "Launch Verify", category: "Barbershop", members: { create: { userId: owner.id, role: "ADMIN", isOwner: true } } },
    include: { members: true },
  });
  const member = store.members[0];
  const listed = async () => !!(await prisma.store.findFirst({ where: { id: store.id, ...LISTED_STORE } }));
  check("a business with no services is not listed", !(await listed()));
  const service = await prisma.service.create({ data: { storeId: store.id, name: "Cut", durationMin: 30 } });
  await prisma.staffAvailability.create({ data: { storeMemberId: member.id, dayOfWeek: 1, startMinute: 600, endMinute: 720 } });
  check("listed once it has a service and hours", await listed());

  const booking = (offsetDays: number, status: "PENDING_CONFIRMATION" | "CONFIRMED") => {
    const startAt = new Date(bakuNowLabeled().getTime() + offsetDays * DAY);
    return prisma.booking.create({
      data: { storeId: store.id, serviceId: service.id, storeMemberId: member.id, userId: client.id, startAt, endAt: new Date(startAt.getTime() + 30 * 60_000), status },
    });
  };
  const scope = { storeId: store.id };
  const statusOf = async (id: string) => (await prisma.booking.findUnique({ where: { id } }))?.status;

  const pastRequest = await booking(-1, "PENDING_CONFIRMATION");
  check("a past request can't be accepted", !(await respondToBooking(scope, pastRequest.id, "CONFIRMED", "")).ok);
  await runHousekeeping();
  check("and housekeeping closes it", (await statusOf(pastRequest.id)) === "CANCELLED");

  const future = await booking(2, "CONFIRMED");
  check("can't complete before it starts", !(await completeBooking(scope, future.id, "")).ok);
  check("can't mark no-show before it starts", !(await markNoShow(scope, future.id)).ok);
  check("another business can't cancel it", !(await cancelByBusiness({ storeId: "someone-else" }, future.id, "")).ok);
  check("the business can cancel it", (await cancelByBusiness(scope, future.id, "ill")).ok);

  const past = await booking(-2, "CONFIRMED");
  check("can't cancel one that already started", !(await cancelByBusiness(scope, past.id, "")).ok);
  check("can record a no-show", (await markNoShow(scope, past.id)).ok && (await statusOf(past.id)) === "NO_SHOW");

  const code = "123456";
  await prisma.otpCode.create({
    data: {
      userId: client.id,
      purpose: "STAFF_INVITE",
      codeHash: crypto.createHash("sha256").update(`${code}:${process.env.SESSION_SECRET}`).digest("hex"),
      expiresAt: new Date(Date.now() + 60_000),
    },
  });
  const identifier = { type: "email" as const, value: client.email! };
  check("an invite code does not sign anyone in", (await verifyOtp(identifier, code)) === null);
  check("but it does confirm the invite", (await verifyOtp(identifier, code, "STAFF_INVITE"))?.id === client.id);

  check("review link must be a Google one", !googleReviewUrlSchema.safeParse("https://evil.example/google.com").success);
  check("a Google review link is accepted", googleReviewUrlSchema.safeParse("https://g.page/r/abc/review").success);

  const upcoming = await booking(3, "CONFIRMED");
  await eraseAccount(client.id);
  const gone = await prisma.user.findUnique({ where: { id: client.id } });
  check("erasing an account removes contact details", !!gone && !gone.email && !gone.phone && !!gone.deletedAt);
  check("and cancels what was coming up", (await statusOf(upcoming.id)) === "CANCELLED");
  check("but keeps the business's history", (await statusOf(past.id)) === "NO_SHOW");

  await deleteStore(store.id, owner.id);
  check("deleting a business removes its bookings", (await prisma.booking.count({ where: { storeId: store.id } })) === 0);

  await prisma.user.deleteMany({ where: { id: { in: [client.id, owner.id] } } });
  await cleanup();
  await prisma.$disconnect();
  console.log(failures ? `${failures} failed` : "all passed");
  process.exit(failures ? 1 : 0);
}

main();
