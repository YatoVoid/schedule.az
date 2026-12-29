"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { scrollToGoal, takePendingScroll } from "@/lib/smooth-scroll";

export function ScrollAfterFilter() {
  const query = useSearchParams().toString();

  useEffect(() => {
    const goal = takePendingScroll();
    if (goal) scrollToGoal(goal);
  }, [query]);

  return null;
}
