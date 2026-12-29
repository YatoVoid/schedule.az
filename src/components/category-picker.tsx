"use client";

import { useState } from "react";
import { BUSINESS_CATEGORIES } from "@/lib/categories";
import { Input } from "@/components/ui/input";
import { useT } from "@/lib/i18n/client";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// value is the resolved category string the rest of the app sees, e.g.
// "Barbershop" or a freeform "Dog grooming" typed under "Other". This
// component hides the preset-vs-custom split from callers entirely.
export function CategoryPicker({
  id = "category",
  value,
  onChange,
}: {
  id?: string;
  value: string;
  onChange: (next: string) => void;
}) {
  const t = useT();
  const [selectValue, setSelectValue] = useState(() =>
    BUSINESS_CATEGORIES.includes(value) ? value : value ? "Other" : "",
  );
  const [customText, setCustomText] = useState(() =>
    BUSINESS_CATEGORIES.includes(value) ? "" : value,
  );

  function handleSelect(next: string) {
    setSelectValue(next);
    if (next === "Other") {
      onChange(customText);
    } else {
      onChange(next);
    }
  }

  function handleCustomChange(next: string) {
    setCustomText(next);
    onChange(next);
  }

  return (
    <div className="flex flex-col gap-2">
      <Select value={selectValue} onValueChange={(v) => handleSelect(v ?? "")}>
        <SelectTrigger id={id} className="w-full px-3 text-base data-[size=default]:h-12">
          <SelectValue placeholder={t("Choose a category")}>{(v: string) => (v ? t(v) : t("Choose a category"))}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {BUSINESS_CATEGORIES.map((c) => (
            <SelectItem key={c} value={c}>
              {t(c)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {selectValue === "Other" && (
        <Input
          placeholder={t("What kind of business is it?")}
          value={customText}
          onChange={(e) => handleCustomChange(e.target.value)}
          className="h-12 text-base"
        />
      )}
    </div>
  );
}
