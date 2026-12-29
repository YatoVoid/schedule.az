"use client";

import { formatMinutes } from "@/lib/schedule";

// A native select: the phone's own wheel picker, 24-hour like the rest of the app.
export function TimeSelect({ minutes, onChange }: { minutes: number; onChange: (minutes: number) => void }) {
  const options = Array.from({ length: 96 }, (_, i) => i * 15);
  // Keep a previously saved off-grid value selectable.
  if (!options.includes(minutes)) options.push(minutes);

  return (
    <select
      value={minutes}
      onChange={(e) => onChange(Number(e.target.value))}
      className="h-11 rounded-lg border bg-card px-2 text-base"
    >
      {options.sort((a, b) => a - b).map((m) => (
        <option key={m} value={m}>
          {formatMinutes(m)}
        </option>
      ))}
    </select>
  );
}
