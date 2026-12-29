"use client";

import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";

export type BookingStatus = "PENDING_CONFIRMATION" | "CONFIRMED" | "DECLINED" | "CANCELLED" | "COMPLETED";

const LABEL: Record<BookingStatus, string> = {
  PENDING_CONFIRMATION: "Pending",
  CONFIRMED: "Confirmed",
  DECLINED: "Declined",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
};

const TONE: Record<BookingStatus, string> = {
  PENDING_CONFIRMATION: "bg-blossom text-[#7a4a0c]",
  CONFIRMED: "bg-sage text-primary",
  COMPLETED: "bg-primary text-primary-foreground",
  DECLINED: "bg-destructive/10 text-destructive",
  CANCELLED: "bg-muted text-muted-foreground",
};

export function StatusPill({ status, className }: { status: BookingStatus; className?: string }) {
  const t = useT();
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-xs font-semibold whitespace-nowrap",
        TONE[status],
        className,
      )}
    >
      {t(LABEL[status])}
    </span>
  );
}
