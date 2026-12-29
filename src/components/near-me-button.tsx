"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LocateFixedIcon } from "lucide-react";
import { toast } from "sonner";
import { useT } from "@/lib/i18n/client";
import { requestScroll } from "@/lib/smooth-scroll";

export function NearMeButton({ className }: { className: string }) {
  const t = useT();
  const router = useRouter();
  const params = useSearchParams();
  const [locating, setLocating] = useState(false);
  const [isPending, startTransition] = useTransition();
  const busy = locating || isPending;

  function locate() {
    if (!("geolocation" in navigator)) {
      toast.error(t("Your browser can't share location."));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const next = new URLSearchParams(params);
        next.set("sort", "distance");
        next.set("lat", pos.coords.latitude.toFixed(4));
        next.set("lng", pos.coords.longitude.toFixed(4));
        requestScroll("results", next.toString());
        startTransition(() => router.push(`/?${next}`, { scroll: false }));
      },
      () => {
        setLocating(false);
        toast.error(t("Location permission denied."));
      },
      { timeout: 10_000, maximumAge: 60_000 },
    );
  }

  return (
    <button type="button" onClick={locate} disabled={busy} className={className}>
      <LocateFixedIcon aria-hidden className="size-4" />
      {busy ? t("Finding you...") : t("Near me")}
    </button>
  );
}
