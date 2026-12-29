"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Calendar } from "@/components/ui/calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ActionResult } from "@/app/login/actions";
import { useT } from "@/lib/i18n/client";
import type { Locale } from "@/lib/i18n/core";
import { formatDate } from "@/lib/i18n/format";
import { az, enUS, ru } from "react-day-picker/locale";

const DAY_PICKER_LOCALE = { az, en: enUS, ru };

export type ExceptionRow = {
  id: string;
  startDate: string; // "YYYY-MM-DD"
  endDate: string;
  type: "BUSY" | "FREE";
  recurringAnnually: boolean;
  label: string | null;
};

export type ExceptionFormState = {
  startDate: string;
  endDate: string;
  type: "BUSY" | "FREE";
  recurringAnnually: boolean;
  label: string;
};

function todayIso() {
  return dateToIso(new Date());
}

// Local calendar-day helpers (no UTC conversion), a Date here always means a
// specific day, never a point in time, so this avoids the classic "date
// shifts by one" bug from mixing toISOString() with local Date objects.
function dateToIso(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function isoToDate(s: string) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatRange(locale: Locale, startDate: string, endDate: string) {
  const start = formatDate(locale, `${startDate}T00:00:00.000Z`);
  return startDate === endDate ? start : `${start} – ${formatDate(locale, `${endDate}T00:00:00.000Z`)}`;
}

function ExceptionForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
  isPending,
}: {
  initial: ExceptionFormState;
  submitLabel: string;
  onSubmit: (state: ExceptionFormState) => void;
  onCancel?: () => void;
  isPending: boolean;
}) {
  const t = useT();
  const [state, setState] = useState(initial);

  return (
    <div className="flex flex-col gap-4">
      <Calendar
        mode="range"
        locale={DAY_PICKER_LOCALE[t.locale]}
        selected={{ from: isoToDate(state.startDate), to: isoToDate(state.endDate) }}
        onSelect={(range) => {
          if (!range?.from) return;
          setState((s) => ({
            ...s,
            startDate: dateToIso(range.from!),
            endDate: dateToIso(range.to ?? range.from!),
          }));
        }}
        className="self-center rounded-xl border"
      />

      <div className="flex flex-col gap-2">
        <Label>{t("Type")}</Label>
        <Select value={state.type} onValueChange={(v) => v && setState((s) => ({ ...s, type: v as "BUSY" | "FREE" }))}>
          <SelectTrigger className="w-full text-sm data-[size=default]:h-10">
            <SelectValue>{(v: string) => t(v === "FREE" ? "Free" : "Busy")}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="BUSY">{t("Busy")}</SelectItem>
            <SelectItem value="FREE">{t("Free")}</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          {state.type === "BUSY" ? t("Not bookable on these days.") : t("Opens a day that is normally closed.")}
        </p>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium">{t("Repeats every year")}</p>
          <p className="text-xs text-muted-foreground">{t("For fixed holidays, same dates each year")}</p>
        </div>
        <Switch
          checked={state.recurringAnnually}
          onCheckedChange={(v) => setState((s) => ({ ...s, recurringAnnually: v }))}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="exception-label">{t("Label (optional)")}</Label>
        <Input
          id="exception-label"
          placeholder={t("Novruz holiday")}
          value={state.label}
          onChange={(e) => setState((s) => ({ ...s, label: e.target.value }))}
          className="h-10 text-sm"
        />
      </div>

      <div className="flex gap-2">
        <Button onClick={() => onSubmit(state)} disabled={isPending} className="h-11 flex-1 text-sm">
          {submitLabel}
        </Button>
        {onCancel && (
          <Button variant="outline" onClick={onCancel} disabled={isPending} className="h-11 text-sm">
            {t("Cancel")}
          </Button>
        )}
      </div>
    </div>
  );
}

// Shared between a staff member's own dashboard and the admin's per-staff
// management page, actions are injected so each caller can scope them.
export function ExceptionManager({
  exceptions,
  onAdd,
  onUpdate,
  onDelete,
}: {
  exceptions: ExceptionRow[];
  onAdd: (state: ExceptionFormState) => Promise<ActionResult>;
  onUpdate: (id: string, state: ExceptionFormState) => Promise<ActionResult>;
  onDelete: (id: string) => Promise<ActionResult>;
}) {
  const t = useT();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const blankForm: ExceptionFormState = {
    startDate: todayIso(),
    endDate: todayIso(),
    type: "BUSY",
    recurringAnnually: false,
    label: "",
  };

  function handleAdd(state: ExceptionFormState) {
    startTransition(async () => {
      const result = await onAdd(state);
      if (!result.ok) {
        toast.error(t(result.error));
        return;
      }
      if (result.warning) toast.warning(t(result.warning), { duration: 10_000 });
      else toast.success(t("Added"));
    });
  }

  function handleUpdate(id: string, state: ExceptionFormState) {
    startTransition(async () => {
      const result = await onUpdate(id, state);
      if (!result.ok) {
        toast.error(t(result.error));
        return;
      }
      setEditingId(null);
      if (result.warning) toast.warning(t(result.warning), { duration: 10_000 });
      else toast.success(t("Saved"));
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      const result = await onDelete(id);
      if (!result.ok) toast.error(t(result.error));
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-xl border bg-card p-4">
        <p className="mb-4 text-sm font-medium">{t("Add a day off, busy stretch, or yearly holiday")}</p>
        <ExceptionForm initial={blankForm} submitLabel={t("Add")} onSubmit={handleAdd} isPending={isPending} />
      </div>

      <div className="flex flex-col gap-3">
        {exceptions.length === 0 && (
          <p className="text-center text-sm text-muted-foreground">{t("No time off added.")}</p>
        )}
        {exceptions.map((ex) =>
          editingId === ex.id ? (
            <div key={ex.id} className="rounded-xl border bg-card p-4">
              <p className="mb-4 text-sm font-medium">{t("Edit")}</p>
              <ExceptionForm
                initial={{
                  startDate: ex.startDate,
                  endDate: ex.endDate,
                  type: ex.type,
                  recurringAnnually: ex.recurringAnnually,
                  label: ex.label ?? "",
                }}
                submitLabel={t("Save")}
                onSubmit={(state) => handleUpdate(ex.id, state)}
                onCancel={() => setEditingId(null)}
                isPending={isPending}
              />
            </div>
          ) : (
            <div key={ex.id} className="flex items-center justify-between gap-3 rounded-xl border bg-card p-4">
              <div className="min-w-0">
                <p className="break-words font-medium">{ex.label || t(ex.type === "BUSY" ? "Busy" : "Free")}</p>
                <p className="text-sm text-muted-foreground">
                  {formatRange(t.locale, ex.startDate, ex.endDate)}
                  {ex.recurringAnnually ? `, ${t("every year")}` : ""}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Badge variant={ex.type === "BUSY" ? "outline" : "default"}>
                  {t(ex.type === "BUSY" ? "Busy" : "Free")}
                </Badge>
                <Button variant="ghost" size="sm" onClick={() => setEditingId(ex.id)}>
                  {t("Edit")}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => handleDelete(ex.id)}>
                  {t("Remove")}
                </Button>
              </div>
            </div>
          ),
        )}
      </div>
    </div>
  );
}
