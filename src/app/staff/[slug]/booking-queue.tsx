"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { StatusPill } from "@/components/status-pill";
import type { T } from "@/lib/i18n/core";
import { useT } from "@/lib/i18n/client";
import { formatClock, formatDate } from "@/lib/i18n/format";
import { bakuNowLabeled } from "@/lib/baku-time";
import { respondToBookingAction, completeBookingAction } from "./actions";

export type BookingRow = {
  id: string;
  serviceName: string;
  customerName: string;
  customerContact: string | null;
  startAt: string;
  status: "PENDING_CONFIRMATION" | "CONFIRMED" | "DECLINED" | "CANCELLED" | "COMPLETED";
  rescheduledAt: string | null;
};

function dayLabel(iso: string, t: T) {
  const day = iso.slice(0, 10);
  const today = bakuNowLabeled();
  if (day === today.toISOString().slice(0, 10)) return t("Today");
  if (day === new Date(today.getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10)) return t("Tomorrow");
  return formatDate(t.locale, iso, { weekday: true });
}

// Groups a date-sorted list into day sections, so "20 bookings this week"
// reads as a handful of labeled days instead of one long list of raw dates.
function groupByDay<Row extends { startAt: string }>(rows: Row[], t: T) {
  const groups: { label: string; rows: Row[] }[] = [];
  for (const row of rows) {
    const label = dayLabel(row.startAt, t);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.rows.push(row);
    else groups.push({ label, rows: [row] });
  }
  return groups;
}

export function BookingQueue({ slug, bookings }: { slug: string; bookings: BookingRow[] }) {
  const t = useT();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function respond(id: string, status: "CONFIRMED" | "DECLINED") {
    startTransition(async () => {
      const result = await respondToBookingAction(slug, id, status, notes[id] ?? "");
      if (!result.ok) toast.error(t(result.error));
    });
  }

  function complete(id: string) {
    startTransition(async () => {
      const result = await completeBookingAction(slug, id, prices[id] ?? "");
      if (!result.ok) {
        toast.error(t(result.error));
        return;
      }
      setCompletingId(null);
      toast.success(t("Marked as completed"));
    });
  }

  const pending = bookings.filter((b) => b.status === "PENDING_CONFIRMATION");
  const upcoming = bookings.filter((b) => b.status === "CONFIRMED");
  const upcomingGroups = groupByDay(upcoming, t);

  if (bookings.length === 0) {
    return (
      <p className="surface p-6 text-center text-sm text-muted-foreground">
        {t("No bookings yet. Once your public page is shared and someone books, requests will show up here.")}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {pending.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="eyebrow text-muted-foreground">{t("Needs a response")}</h2>
          {pending.map((b) => (
            <div key={b.id} className="surface flex flex-col gap-3 p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-base font-semibold">{b.serviceName}</p>
                  <p className="text-sm text-muted-foreground">
                    {b.customerName} · {dayLabel(b.startAt, t)}, {formatClock(b.startAt)}
                  </p>
                  {b.customerContact && <p className="text-sm text-muted-foreground">{b.customerContact}</p>}
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusPill status="PENDING_CONFIRMATION" />
                  {b.rescheduledAt && <Badge variant="outline">{t("Rescheduled")}</Badge>}
                </div>
              </div>
              <Textarea
                placeholder={t("Message the customer (optional)")}
                value={notes[b.id] ?? ""}
                onChange={(e) => setNotes((prev) => ({ ...prev, [b.id]: e.target.value }))}
              />
              <div className="flex gap-2">
                <Button className="h-11 flex-1" disabled={isPending} onClick={() => respond(b.id, "CONFIRMED")}>
                  {t("Accept")}
                </Button>
                <Button
                  variant="outline"
                  className="h-11 flex-1"
                  disabled={isPending}
                  onClick={() => respond(b.id, "DECLINED")}
                >
                  {t("Decline")}
                </Button>
              </div>
            </div>
          ))}
        </section>
      )}

      {upcomingGroups.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="eyebrow text-muted-foreground">{t("Confirmed")}</h2>
          {upcomingGroups.map((group) => (
            <div key={group.label} className="flex flex-col gap-2">
              <p className="eyebrow text-primary">{group.label}</p>
              {group.rows.map((b) => (
                <div key={b.id} className="surface flex flex-col gap-3 p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">
                        {formatClock(b.startAt)} · {b.serviceName}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {b.customerName}
                        {b.customerContact && ` · ${b.customerContact}`}
                      </p>
                    </div>
                    <StatusPill status="CONFIRMED" />
                  </div>

                  {completingId === b.id ? (
                    <div className="flex flex-col gap-2">
                      <Input
                        inputMode="decimal"
                        placeholder={t("Amount charged (AZN), optional")}
                        value={prices[b.id] ?? ""}
                        onChange={(e) => setPrices((prev) => ({ ...prev, [b.id]: e.target.value }))}
                        className="h-10 text-sm"
                      />
                      <div className="flex gap-2">
                        <Button size="sm" className="flex-1" disabled={isPending} onClick={() => complete(b.id)}>
                          {t("Confirm completed")}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setCompletingId(null)}>
                          {t("Cancel")}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button size="sm" variant="outline" className="self-start" onClick={() => setCompletingId(b.id)}>
                      {t("Mark as completed")}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
