"use client";

import { CalendarPlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildGoogleCalendarUrl } from "@/lib/calendar-links";
import { useT } from "@/lib/i18n/client";

export function AddToCalendar({
  bookingId,
  title,
  description,
  location,
  startAt,
  endAt,
  align = "center",
}: {
  align?: "center" | "start";
  bookingId: string;
  title: string;
  description: string;
  location: string | null;
  startAt: string;
  endAt: string;
}) {
  const t = useT();
  const googleUrl = buildGoogleCalendarUrl({
    title,
    description,
    location,
    startAt: new Date(startAt),
    endAt: new Date(endAt),
  });

  return (
    <div className={`flex flex-wrap gap-2 ${align === "center" ? "justify-center" : "justify-start"}`}>
      <Button
        variant="outline"
        className="gap-1.5"
        render={<a href={googleUrl} target="_blank" rel="noopener noreferrer" />}
        nativeButton={false}
      >
        <CalendarPlusIcon aria-hidden className="size-3.5" />
        {t("Google Calendar")}
      </Button>
      <Button
        variant="outline"
        className="gap-1.5"
        render={<a href={`/api/bookings/${bookingId}/calendar.ics`} />}
        nativeButton={false}
      >
        <CalendarPlusIcon aria-hidden className="size-3.5" />
        {t("Apple Calendar")}
      </Button>
    </div>
  );
}
