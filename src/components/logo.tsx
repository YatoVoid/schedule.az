import Link from "next/link";
import { CalendarCheck2Icon } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("flex shrink-0 items-center gap-2 text-primary", className)}>
      <CalendarCheck2Icon aria-hidden className="size-6" strokeWidth={2} />
      <span className="font-serif text-xl font-semibold tracking-tight text-foreground">Schedule.az</span>
    </Link>
  );
}
