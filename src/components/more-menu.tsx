"use client";

import { useEffect, useState } from "react";
import { ChevronDownIcon, Ellipsis } from "lucide-react";
import { HomeLink } from "@/components/home-link";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useT } from "@/lib/i18n/client";

const ITEM = "block rounded-lg px-3 py-2.5 text-sm hover:bg-muted";

export function MoreMenu({ categories, className }: { categories: string[]; className: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const from = window.scrollY;
    const close = () => {
      if (Math.abs(window.scrollY - from) > 8) setOpen(false);
    };
    window.addEventListener("scroll", close, { passive: true });
    return () => window.removeEventListener("scroll", close);
  }, [open]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className={`${className} group cursor-pointer`}>
        <Ellipsis aria-hidden className="size-4" />
        {t("More")}
        <ChevronDownIcon
          aria-hidden
          className="size-3.5! transition-transform group-data-popup-open:rotate-180 max-sm:hidden"
        />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="max-h-[min(18rem,var(--available-height))] w-60 overflow-y-auto overscroll-contain rounded-2xl p-1.5"
      >
        <HomeLink href="/?sort=rating" onClick={() => setOpen(false)} className={ITEM}>
          {t("Best reviews")}
        </HomeLink>
        {categories.map((c) => (
          <HomeLink key={c} href={`/?category=${encodeURIComponent(c)}`} onClick={() => setOpen(false)} className={ITEM}>
            {t(c)}
          </HomeLink>
        ))}
      </PopoverContent>
    </Popover>
  );
}
