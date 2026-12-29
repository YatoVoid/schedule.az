import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { bakuNowLabeled } from "@/lib/baku-time";
import { computeAvailableSlots, type ScheduleException, type BusyInterval, type WeeklyHours } from "@/lib/schedule";

// "Any available professional" in the booking flow.
export const ANY_STAFF = "any";
// How far ahead a customer can book, which also bounds the range queries.
export const MAX_DAYS_AHEAD = 180;
const DAY_MS = 24 * 60 * 60 * 1000;

type Db = Prisma.TransactionClient;

export function todayIso() {
  return bakuNowLabeled().toISOString().slice(0, 10);
}

export function addDaysIso(iso: string, days: number) {
  return new Date(Date.parse(`${iso}T00:00:00.000Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

// A real calendar date inside the bookable window. Everything that reaches
// the database from a client goes through this.
export function isBookableDate(iso: unknown): iso is string {
  if (typeof iso !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const ms = Date.parse(`${iso}T00:00:00.000Z`);
  if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 10) !== iso) return false;
  return iso >= todayIso() && iso <= addDaysIso(todayIso(), MAX_DAYS_AHEAD);
}

type MemberSchedule = {
  id: string;
  weeklyHours: WeeklyHours;
  exceptions: ScheduleException[];
  bookingsByDate: Map<string, BusyInterval[]>;
};

const minuteOfDay = (d: Date) => d.getUTCHours() * 60 + d.getUTCMinutes();

async function loadSchedules(
  memberIds: string[],
  fromIso: string,
  toIso: string,
  excludeBookingId?: string,
  db: Db = prisma,
): Promise<MemberSchedule[]> {
  const where = { storeMemberId: { in: memberIds } };
  const [availability, exceptions, bookings] = await Promise.all([
    db.staffAvailability.findMany({ where }),
    db.availabilityException.findMany({ where }),
    db.booking.findMany({
      where: {
        ...where,
        status: { in: ["PENDING_CONFIRMATION", "CONFIRMED"] },
        startAt: { gte: new Date(`${fromIso}T00:00:00.000Z`), lte: new Date(`${toIso}T23:59:59.999Z`) },
        ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
      },
      select: { storeMemberId: true, startAt: true, endAt: true },
    }),
  ]);

  return memberIds.map((id) => {
    const weeklyHours: WeeklyHours = {};
    for (const a of availability) if (a.storeMemberId === id) weeklyHours[a.dayOfWeek] = a;

    const bookingsByDate = new Map<string, BusyInterval[]>();
    for (const b of bookings) {
      if (b.storeMemberId !== id) continue;
      const key = b.startAt.toISOString().slice(0, 10);
      const list = bookingsByDate.get(key) ?? [];
      list.push({ startMinute: minuteOfDay(b.startAt), endMinute: minuteOfDay(b.endAt) });
      bookingsByDate.set(key, list);
    }

    return {
      id,
      weeklyHours,
      bookingsByDate,
      exceptions: exceptions
        .filter((e) => e.storeMemberId === id)
        .map((e) => ({
          startDate: e.startDate.toISOString().slice(0, 10),
          endDate: e.endDate.toISOString().slice(0, 10),
          type: e.type,
          recurringAnnually: e.recurringAnnually,
        })),
    };
  });
}

function slotsOn(schedule: MemberSchedule, dateIso: string, serviceDurationMin: number) {
  return computeAvailableSlots({
    dateIso,
    dayOfWeek: new Date(`${dateIso}T00:00:00.000Z`).getUTCDay(),
    serviceDurationMin,
    weeklyHours: schedule.weeklyHours,
    exceptions: schedule.exceptions,
    existingBookings: schedule.bookingsByDate.get(dateIso) ?? [],
  });
}

// excludeBookingId lets a reschedule check "is this slot free, ignoring the
// booking I'm currently moving".
export async function getSlotsForMemberService(
  storeMemberId: string,
  serviceDurationMin: number,
  dateIso: string,
  excludeBookingId?: string,
  db?: Db,
): Promise<number[]> {
  const [schedule] = await loadSchedules([storeMemberId], dateIso, dateIso, excludeBookingId, db);
  return slotsOn(schedule, dateIso, serviceDurationMin);
}

// Union of several people's open times, for "any available".
export async function getSlotsForMembers(memberIds: string[], durationMin: number, dateIso: string) {
  const schedules = await loadSchedules(memberIds, dateIso, dateIso);
  const all = new Set(schedules.flatMap((s) => slotsOn(s, dateIso, durationMin)));
  return [...all].sort((a, b) => a - b);
}

// Which days in [fromIso, toIso] have at least one open slot, so a calendar
// can enable only real options. One set of queries for the whole range.
export async function getAvailableDaysInRange(
  memberIds: string | string[],
  serviceDurationMin: number,
  fromIso: string,
  toIso: string,
  excludeBookingId?: string,
): Promise<string[]> {
  const first = todayIso();
  const last = addDaysIso(first, MAX_DAYS_AHEAD);
  const from = fromIso > first ? fromIso : first;
  const to = toIso < last ? toIso : last;
  if (!(from <= to)) return [];

  const schedules = await loadSchedules([memberIds].flat(), from, to, excludeBookingId);
  const days: string[] = [];
  for (let iso = from; iso <= to; iso = addDaysIso(iso, 1)) {
    if (schedules.some((s) => slotsOn(s, iso, serviceDurationMin).length > 0)) days.push(iso);
  }
  return days;
}

export async function getBookableMemberIds(storeId: string, db: Db = prisma) {
  const members = await db.storeMember.findMany({
    where: { storeId, active: true, OR: [{ availability: { some: {} } }, { exceptions: { some: { type: "FREE" } } }] },
    select: { id: true },
  });
  return members.map((m) => m.id);
}

// Serializes every write to one business's calendar, so two people can't
// both pass the "is it still free" check for the same time.
export function withStoreCalendarLock<R>(storeId: string, work: (tx: Db) => Promise<R>): Promise<R> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`calendar:${storeId}`}))`;
    return work(tx);
  });
}

export type Opening = { dateIso: string; minute: number };

// The first open time per business, using its shortest active service, for
// the directory cards. With `onDate` only that day is considered.
export async function getNextOpenings(storeIds: string[], onDate?: string): Promise<Map<string, Opening>> {
  const openings = new Map<string, Opening>();
  if (storeIds.length === 0) return openings;
  const from = onDate ?? todayIso();
  const to = onDate ?? addDaysIso(from, 6);

  const [members, services] = await Promise.all([
    prisma.storeMember.findMany({ where: { storeId: { in: storeIds }, active: true }, select: { id: true, storeId: true } }),
    prisma.service.groupBy({
      by: ["storeId"],
      where: { storeId: { in: storeIds }, active: true, archived: false },
      _min: { durationMin: true },
    }),
  ]);
  const schedules = await loadSchedules(members.map((m) => m.id), from, to);
  const byId = new Map(schedules.map((s) => [s.id, s]));

  for (const { storeId, _min } of services) {
    const staff = members.filter((m) => m.storeId === storeId).map((m) => byId.get(m.id)!);
    for (let iso = from; iso <= to && !openings.has(storeId); iso = addDaysIso(iso, 1)) {
      const starts = staff.flatMap((s) => slotsOn(s, iso, _min.durationMin!));
      if (starts.length > 0) openings.set(storeId, { dateIso: iso, minute: Math.min(...starts) });
    }
  }
  return openings;
}
