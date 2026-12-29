"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { CheckIcon, ChevronLeftIcon, UsersIcon } from "lucide-react";
import { az, enUS, ru } from "react-day-picker/locale";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Calendar } from "@/components/ui/calendar";
import { AddToCalendar } from "@/components/add-to-calendar";
import { StatusPill } from "@/components/status-pill";
import { TermsCheckbox } from "@/components/terms-checkbox";
import { LoginForm } from "@/app/login/login-form";
import { dateToIso, isoToDate, formatMinutes } from "@/lib/schedule";
import { TERMS_VERSION } from "@/lib/terms";
import { useT } from "@/lib/i18n/client";
import { formatDate, formatPrice } from "@/lib/i18n/format";
import {
  getAvailableDatesAction,
  getAvailableSlotsAction,
  getCurrentUserBriefAction,
  setNameAction,
  createBookingAction,
} from "./actions";

const DATE_WINDOW_DAYS = 90;
const ANY = "any";
const DAY_PICKER_LOCALE = { az, en: enUS, ru };

type Professional = { id: string; name: string };
type Service = { id: string; name: string; durationMin: number; priceAzn: string | null };
type CurrentUser = { id: string; name: string | null; phone: string | null; email: string | null; termsVersion: string | null };
type Step = "service" | "professional" | "datetime" | "contact" | "done";

const OPTION =
  "flex min-h-14 w-full items-center gap-3 rounded-xl border bg-card p-3 text-left transition-colors hover:border-primary/50 hover:bg-sage-soft";

export function BookingFlow({
  storeSlug,
  storeName,
  storeAddress,
  professionals,
  services,
  initialUser,
  smsReady,
}: {
  storeSlug: string;
  storeName: string;
  storeAddress: string | null;
  professionals: Professional[];
  services: Service[];
  initialUser: CurrentUser | null;
  smsReady: boolean;
}) {
  const t = useT();
  const solo = professionals.length === 1;
  const [step, setStep] = useState<Step>("service");
  const [professionalId, setProfessionalId] = useState<string | null>(solo ? professionals[0].id : null);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [date, setDate] = useState<Date>(new Date());
  const [slotsResult, setSlotsResult] = useState<{ key: string; slots: number[] } | null>(null);
  const [datesResult, setDatesResult] = useState<{ key: string; dates: Set<string> } | null>(null);
  const [startMinute, setStartMinute] = useState<number | null>(null);
  const [user, setUser] = useState<CurrentUser | null>(initialUser);
  const [booked, setBooked] = useState<{ id: string; startAt: string; endAt: string; staffName: string | null } | null>(null);
  // Bumped after a failed booking so stale times are fetched again.
  const [refresh, setRefresh] = useState(0);
  const [isPending, startTransition] = useTransition();
  const top = useRef<HTMLDivElement>(null);
  const dateRef = useRef(date);
  useEffect(() => {
    dateRef.current = date;
  }, [date]);

  // Keep the start of each step in view on small screens.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const box = top.current?.getBoundingClientRect();
    if (box && (box.top < 64 || box.top > window.innerHeight / 2)) {
      top.current?.scrollIntoView({ block: "start" });
    }
  }, [step]);

  const service = services.find((s) => s.id === serviceId) ?? null;
  const professionalName =
    professionalId === ANY ? t("Any available professional") : (professionals.find((p) => p.id === professionalId)?.name ?? "");

  const datesKey = professionalId && serviceId ? `${professionalId}:${serviceId}:${refresh}` : null;
  const slotsKey = datesKey ? `${datesKey}:${dateToIso(date)}` : null;
  const slots = slotsResult && slotsResult.key === slotsKey ? slotsResult.slots : null;
  const availableDates = datesResult && datesResult.key === datesKey ? datesResult.dates : null;

  useEffect(() => {
    if (step !== "datetime" || !slotsKey || !professionalId || !serviceId) return;
    let cancelled = false;
    getAvailableSlotsAction(professionalId, serviceId, dateToIso(date)).then((result) => {
      if (!cancelled) setSlotsResult({ key: slotsKey, slots: result.ok ? result.slots : [] });
    });
    return () => {
      cancelled = true;
    };
  }, [step, slotsKey, professionalId, serviceId, date]);

  // Which days to enable, fetched once per choice rather than per click.
  useEffect(() => {
    if (step !== "datetime" || !datesKey || !professionalId || !serviceId) return;
    let cancelled = false;
    const from = dateToIso(new Date());
    const to = dateToIso(new Date(Date.now() + DATE_WINDOW_DAYS * 24 * 60 * 60 * 1000));
    getAvailableDatesAction(professionalId, serviceId, from, to).then((result) => {
      if (cancelled) return;
      const dates = result.ok ? result.dates : [];
      setDatesResult({ key: datesKey, dates: new Set(dates) });
      // Land on a real bookable day if the selected one is closed.
      if (dates.length > 0 && !dates.includes(dateToIso(dateRef.current))) setDate(isoToDate(dates[0]));
    });
    return () => {
      cancelled = true;
    };
  }, [step, datesKey, professionalId, serviceId]);

  function confirm(acceptTerms: boolean) {
    if (!professionalId || !serviceId || startMinute === null) return;
    startTransition(async () => {
      const result = await createBookingAction(storeSlug, professionalId, serviceId, dateToIso(date), startMinute, acceptTerms);
      if (!result.ok) {
        toast.error(t(result.error));
        setStartMinute(null);
        setRefresh((n) => n + 1);
        setStep("datetime");
        return;
      }
      setBooked({
        id: result.bookingId!,
        startAt: result.startAt!,
        endAt: result.endAt!,
        staffName: result.staffName ?? null,
      });
      setStep("done");
    });
  }

  if (professionals.length === 0 || services.length === 0) {
    return <p className="surface p-6 text-center text-sm text-muted-foreground">{t("This business hasn't set up online booking yet.")}</p>;
  }

  const dayLabel = formatDate(t.locale, `${dateToIso(date)}T00:00:00.000Z`, { weekday: true });

  if (step === "done" && booked) {
    const who = booked.staffName ?? professionalName;
    return (
      <div ref={top} role="status" className="enter surface flex scroll-mt-20 flex-col items-center gap-3 p-6 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-sage text-primary">
          <CheckIcon aria-hidden className="size-6" />
        </span>
        <p className="font-serif text-2xl font-semibold">{t("Request sent")}</p>
        <StatusPill status="PENDING_CONFIRMATION" />
        <p className="text-sm text-muted-foreground">
          {t("{store} will confirm it. We'll email you as soon as they reply.", { store: storeName })}
        </p>
        <p className="text-sm font-medium">
          {service?.name} · {dayLabel}, {formatMinutes(startMinute!)} · {who}
        </p>
        <AddToCalendar
          bookingId={booked.id}
          title={`${service?.name} · ${storeName}`}
          description={`Schedule.az · ${who}`}
          location={storeAddress}
          startAt={booked.startAt}
          endAt={booked.endAt}
        />
        <Button render={<Link href="/account" />} nativeButton={false} size="lg" className="w-full">
          {t("View my bookings")}
        </Button>
      </div>
    );
  }

  const steps: { key: Step; label: string }[] = [
    { key: "service", label: t("Service") },
    ...(solo ? [] : [{ key: "professional" as const, label: t("Professional") }]),
    { key: "datetime", label: t("Time") },
    { key: "contact", label: t("Confirm") },
  ];
  const current = steps.findIndex((s) => s.key === step);

  return (
    <div ref={top} className="surface flex scroll-mt-20 flex-col gap-4 p-4">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          {current > 0 && (
            <button
              type="button"
              aria-label={t("Back")}
              onClick={() => setStep(steps[current - 1].key)}
              className="-ml-2 flex size-10 items-center justify-center rounded-full hover:bg-muted"
            >
              <ChevronLeftIcon aria-hidden className="size-5" />
            </button>
          )}
          <p className="text-base font-semibold">{steps[current]?.label}</p>
          <p className="ml-auto text-sm text-muted-foreground">
            {current + 1} / {steps.length}
          </p>
        </div>
        <div aria-hidden className="flex gap-1">
          {steps.map((s, i) => (
            <span key={s.key} className={`h-1 flex-1 rounded-full transition-colors ${i <= current ? "bg-primary" : "bg-muted"}`} />
          ))}
        </div>
      </div>

      {step === "service" && (
        <div className="enter flex flex-col gap-2">
          {services.map((s) => (
            <button
              type="button"
              key={s.id}
              onClick={() => {
                setServiceId(s.id);
                setStartMinute(null);
                setStep(solo ? "datetime" : "professional");
              }}
              className={`${OPTION} justify-between`}
            >
              <span className="min-w-0">
                <span className="block font-medium break-words">{s.name}</span>
                <span className="block text-sm text-muted-foreground">{t("{n} min", { n: s.durationMin })}</span>
              </span>
              <span className="shrink-0 text-right text-sm font-semibold">
                {s.priceAzn ? formatPrice(s.priceAzn) : t("Price in store")}
              </span>
            </button>
          ))}
        </div>
      )}

      {step === "professional" && (
        <div className="enter flex flex-col gap-2">
          {[{ id: ANY, name: t("Any available professional") }, ...professionals].map((p) => (
            <button
              type="button"
              key={p.id}
              onClick={() => {
                setProfessionalId(p.id);
                setStartMinute(null);
                setStep("datetime");
              }}
              className={OPTION}
            >
              <Avatar>
                <AvatarFallback className="bg-sage text-primary">
                  {p.id === ANY ? <UsersIcon aria-hidden className="size-4" /> : p.name.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="min-w-0 font-medium break-words">{p.name}</span>
            </button>
          ))}
        </div>
      )}

      {step === "datetime" && (
        <div className="enter flex flex-col gap-4">
          <Calendar
            mode="single"
            locale={DAY_PICKER_LOCALE[t.locale]}
            selected={date}
            defaultMonth={date}
            onSelect={(d) => {
              if (!d) return;
              setDate(d);
              setStartMinute(null);
            }}
            disabled={[
              { before: new Date(new Date().setHours(0, 0, 0, 0)) },
              ...(availableDates ? [(d: Date) => !availableDates.has(dateToIso(d))] : []),
            ]}
            modifiers={{ open: (d) => availableDates?.has(dateToIso(d)) ?? false }}
            modifiersClassNames={{ open: "font-semibold text-primary" }}
            className="self-center [--cell-size:--spacing(10)] max-[360px]:[--cell-size:--spacing(8)]"
          />
          <p className="text-sm font-medium">{dayLabel}</p>
          {availableDates !== null && availableDates.size === 0 ? (
            <p className="text-sm text-muted-foreground">{t("No openings in the next {n} days.", { n: DATE_WINDOW_DAYS })}</p>
          ) : slots === null ? (
            <div aria-label={t("Loading times...")} className="grid grid-cols-4 gap-2">
              {Array.from({ length: 8 }, (_, i) => (
                <span key={i} className="h-11 animate-pulse rounded-lg bg-muted" />
              ))}
            </div>
          ) : slots.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("No times available this day.")}</p>
          ) : (
            <div key={slotsKey} className="enter grid grid-cols-4 gap-2">
              {slots.map((m) => (
                <Button
                  key={m}
                  variant={startMinute === m ? "default" : "outline"}
                  className="h-11 px-1 text-sm"
                  onClick={() => {
                    setStartMinute(m);
                    setStep("contact");
                  }}
                >
                  {formatMinutes(m)}
                </Button>
              ))}
            </div>
          )}
        </div>
      )}

      {step === "contact" && service && startMinute !== null && (
        <div className="enter flex flex-col gap-4">
          <dl className="flex flex-col divide-y rounded-xl bg-sage-soft px-3 text-sm">
            {[
              [t("Service"), service.name],
              [t("Professional"), professionalName],
              [t("When"), `${dayLabel}, ${formatMinutes(startMinute)}`],
              [t("Duration"), t("{n} min", { n: service.durationMin })],
              [t("Price"), service.priceAzn ? formatPrice(service.priceAzn) : t("Price in store")],
              [t("Payment"), t("Pay at the business")],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-2.5">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="min-w-0 text-right font-medium break-words">{value}</dd>
              </div>
            ))}
          </dl>
          <ContactStep user={user} onUser={setUser} onConfirm={confirm} isPending={isPending} smsReady={smsReady} />
        </div>
      )}
    </div>
  );
}

function ContactStep({
  user,
  onUser,
  onConfirm,
  isPending,
  smsReady,
}: {
  user: CurrentUser | null;
  onUser: (user: CurrentUser) => void;
  onConfirm: (acceptTerms: boolean) => void;
  isPending: boolean;
  smsReady: boolean;
}) {
  const t = useT();
  const [name, setName] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [busy, startTransition] = useTransition();

  async function reload() {
    const fresh = await getCurrentUserBriefAction();
    if (fresh) onUser(fresh);
    else toast.error(t("Something went wrong. Try again."));
  }

  if (!user) return <LoginForm smsReady={smsReady} onVerified={reload} />;

  if (!user.name) {
    return (
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const result = await setNameAction(name);
            if (!result.ok) {
              toast.error(t(result.error));
              return;
            }
            await reload();
          });
        }}
      >
        <Label htmlFor="booking-name">{t("Your name")}</Label>
        <Input
          id="booking-name"
          autoComplete="name"
          placeholder={t("First and last name")}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="h-12 text-base"
        />
        <Button type="submit" size="lg" disabled={busy || name.trim().length < 2} className="h-12 text-base">
          {t("Continue")}
        </Button>
      </form>
    );
  }

  const needsTerms = user.termsVersion !== TERMS_VERSION;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{t("Booking as {name}", { name: user.name })}</p>
      {needsTerms && <TermsCheckbox id="booking-terms" checked={acceptedTerms} onChange={setAcceptedTerms} />}
      <Button
        size="lg"
        onClick={() => onConfirm(acceptedTerms)}
        disabled={isPending || (needsTerms && !acceptedTerms)}
        className="h-12 text-base"
      >
        {isPending ? t("Booking...") : t("Confirm booking")}
      </Button>
    </div>
  );
}
