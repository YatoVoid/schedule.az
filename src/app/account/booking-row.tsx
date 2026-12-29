"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/status-pill";
import { az, enUS, ru } from "react-day-picker/locale";
import Link from "next/link";
import { useT } from "@/lib/i18n/client";
import { formatDateTime } from "@/lib/i18n/format";
import { CategoryIcon } from "@/components/category-icon";
import { Calendar } from "@/components/ui/calendar";
import { AddToCalendar } from "@/components/add-to-calendar";
import { dateToIso, isoToDate, formatMinutes } from "@/lib/schedule";
import {
  getRescheduleDatesAction,
  getRescheduleSlotsAction,
  rescheduleBookingAction,
  cancelBookingAction,
} from "./actions";

const DATE_WINDOW_DAYS = 90;

export type AccountBooking = {
  id: string;
  storeName: string;
  storeSlug: string;
  storeAddress: string | null;
  storeCategory: string;
  serviceName: string;
  staffName: string;
  startAt: string; // ISO
  endAt: string; // ISO
  status: "PENDING_CONFIRMATION" | "CONFIRMED" | "DECLINED" | "CANCELLED" | "COMPLETED" | "NO_SHOW";
  note: string | null;
  unseen: boolean;
};

const DAY_PICKER_LOCALE = { az, en: enUS, ru };

export function BookingRow({ booking, canManage }: { booking: AccountBooking; canManage: boolean }) {
  const t = useT();
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [mode, setMode] = useState<"view" | "reschedule">("view");
  const [date, setDate] = useState(new Date());
  const [slots, setSlots] = useState<number[] | null>(null);
  const [availableDates, setAvailableDates] = useState<Set<string> | null>(null);
  const [isPending, startTransition] = useTransition();

  function openReschedule() {
    setMode("reschedule");
    loadSlots(date);
    loadDates();
  }

  function loadDates() {
    setAvailableDates(null);
    startTransition(async () => {
      const from = dateToIso(new Date());
      const to = dateToIso(new Date(Date.now() + DATE_WINDOW_DAYS * 24 * 60 * 60 * 1000));
      const result = await getRescheduleDatesAction(booking.id, from, to);
      const dates = result.ok ? result.dates : [];
      setAvailableDates(new Set(dates));
      // Same "don't make them guess" fix as the initial booking flow: land
      // on a real open day instead of "today" if today is closed.
      if (dates.length > 0 && !dates.includes(dateToIso(date))) {
        const next = isoToDate(dates[0]);
        setDate(next);
        loadSlots(next);
      }
    });
  }

  function loadSlots(d: Date) {
    setSlots(null);
    startTransition(async () => {
      const result = await getRescheduleSlotsAction(booking.id, dateToIso(d));
      setSlots(result.ok ? result.slots : []);
    });
  }

  function pickSlot(minute: number) {
    startTransition(async () => {
      const result = await rescheduleBookingAction(booking.id, dateToIso(date), minute);
      if (!result.ok) {
        toast.error(t(result.error));
        return;
      }
      toast.success(t("Rescheduled. Waiting for the business to confirm."));
      setMode("view");
    });
  }

  function handleCancel() {
    startTransition(async () => {
      const result = await cancelBookingAction(booking.id);
      if (!result.ok) toast.error(t(result.error));
      setConfirmingCancel(false);
    });
  }

  return (
    <div className={`surface p-4 sm:p-5 ${booking.unseen ? "border-primary" : ""}`}>
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-sage-soft text-primary">
          <CategoryIcon category={booking.storeCategory} className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold break-words">{booking.serviceName}</p>
          <p className="text-sm break-words text-muted-foreground">
            <Link href={`/${booking.storeSlug}`} className="underline underline-offset-4">
              {booking.storeName}
            </Link>{" "}
            · {booking.staffName}
          </p>
          <p className="mt-1 text-sm font-medium">{formatDateTime(t.locale, booking.startAt)}</p>
          <StatusPill status={booking.status} className="mt-2" />
        </div>
      </div>

      {booking.note && (
        <p className="mt-3 rounded-lg bg-sage-soft p-3 text-sm break-words">
          <span className="font-medium">{t("Message from {name}:", { name: booking.staffName })} </span>
          {booking.note}
        </p>
      )}

      {canManage && booking.status === "CONFIRMED" && (
        <div className="mt-3">
          <AddToCalendar
            align="start"
            bookingId={booking.id}
            title={`${booking.serviceName} · ${booking.storeName}`}
            description={`Schedule.az · ${booking.staffName}`}
            location={booking.storeAddress}
            startAt={booking.startAt}
            endAt={booking.endAt}
          />
        </div>
      )}

      {canManage && mode === "view" && (
        <div className="mt-3 flex flex-wrap gap-2">
          {confirmingCancel ? (
            <>
              <Button variant="destructive" onClick={handleCancel} disabled={isPending}>
                {t("Yes, cancel it")}
              </Button>
              <Button variant="outline" onClick={() => setConfirmingCancel(false)}>
                {t("Keep booking")}
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={openReschedule}>
                {t("Reschedule")}
              </Button>
              <Button variant="ghost" onClick={() => setConfirmingCancel(true)}>
                {t("Cancel booking")}
              </Button>
            </>
          )}
        </div>
      )}

      {mode === "reschedule" && (
        <div className="enter mt-4 flex flex-col gap-3">
          <Calendar
            mode="single"
            locale={DAY_PICKER_LOCALE[t.locale]}
            selected={date}
            onSelect={(d) => {
              if (!d) return;
              setDate(d);
              loadSlots(d);
            }}
            disabled={[
              { before: new Date(new Date().setHours(0, 0, 0, 0)) },
              ...(availableDates ? [(d: Date) => !availableDates.has(dateToIso(d))] : []),
            ]}
            modifiers={{ open: (d) => availableDates?.has(dateToIso(d)) ?? false }}
            modifiersClassNames={{ open: "font-semibold text-primary" }}
            className="self-center rounded-xl border [--cell-size:--spacing(10)] max-[360px]:[--cell-size:--spacing(8)]"
          />
          {availableDates === null ? (
            <p className="text-center text-sm text-muted-foreground">{t("Finding open days...")}</p>
          ) : availableDates.size === 0 ? (
            <p className="text-center text-sm text-muted-foreground">
              {t("No openings in the next {n} days.", { n: DATE_WINDOW_DAYS })}
            </p>
          ) : slots === null ? (
            <p className="text-center text-sm text-muted-foreground">{t("Loading times...")}</p>
          ) : slots.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground">{t("No times available this day.")}</p>
          ) : (
            <div className="enter grid grid-cols-4 gap-2">
              {slots.map((m) => (
                <Button key={m} variant="outline" className="h-11 px-1" disabled={isPending} onClick={() => pickSlot(m)}>
                  {formatMinutes(m)}
                </Button>
              ))}
            </div>
          )}
          <button
            type="button"
            className="min-h-11 self-start text-sm text-muted-foreground underline underline-offset-4"
            onClick={() => setMode("view")}
          >
            {t("Keep the current time")}
          </button>
        </div>
      )}
    </div>
  );
}
