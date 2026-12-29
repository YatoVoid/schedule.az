"use client";

import { useState } from "react";
import { useT } from "@/lib/i18n/client";
import { formatDate } from "@/lib/i18n/format";

// The native picker with our own text on top: browsers print mm/dd/yyyy in
// their own language, and iOS shows an empty box.
export function DateField({ name, defaultValue, min, max }: { name: string; defaultValue: string; min: string; max: string }) {
  const t = useT();
  const [value, setValue] = useState(defaultValue);
  return (
    <span className="relative flex h-full min-w-0 flex-1 items-center">
      <span aria-hidden className="truncate text-sm">
        {value ? formatDate(t.locale, `${value}T00:00:00.000Z`, { weekday: true }) : t("Any day")}
      </span>
      <input
        type="date"
        name={name}
        value={value}
        min={min}
        max={max}
        onChange={(e) => setValue(e.target.value)}
        onClick={(e) => {
          try {
            e.currentTarget.showPicker();
          } catch {
            // Older browsers open their picker on their own.
          }
        }}
        className="absolute inset-0 size-full cursor-pointer text-base opacity-0"
      />
    </span>
  );
}
