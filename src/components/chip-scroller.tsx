"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const FADE = "1.25rem";

export function ChipScroller({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });

  function measure() {
    const el = ref.current;
    if (!el) return;
    const start = el.scrollLeft > 1;
    const end = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  }

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Bring a preselected chip into view without moving the page.
    const active = el.querySelector<HTMLElement>("[aria-current]");
    if (active) el.scrollLeft = active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const mask = `linear-gradient(to right, ${edges.start ? "transparent" : "black"}, black ${FADE}, black calc(100% - ${FADE}), ${edges.end ? "transparent" : "black"})`;

  return (
    <div
      ref={ref}
      onScroll={measure}
      style={{ maskImage: mask, WebkitMaskImage: mask }}
      className={cn(
        "relative flex min-w-0 gap-2 overflow-x-auto overscroll-x-contain py-1 [scrollbar-width:thin] pointer-coarse:[scrollbar-width:none] sm:gap-2.5",
        className,
      )}
    >
      {children}
    </div>
  );
}
