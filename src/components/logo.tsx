import { HomeLink } from "@/components/home-link";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <HomeLink href="/" goal="top" className={cn("flex shrink-0 items-center", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="Schedule.az" width={758} height={120} className="h-6 w-auto sm:h-7" />
    </HomeLink>
  );
}
