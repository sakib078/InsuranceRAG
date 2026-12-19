import Link from "next/link";

import { cn } from "@/lib/utils";

/** The tilted "C" square: the logo's mark, and the little bot in the hero. */
export function Mark({ tone = "white", className }: { tone?: "white" | "sun"; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-[34px] shrink-0 -rotate-3 place-items-center rounded-[10px] font-serif text-[21px] leading-none text-ink italic shadow-[0_6px_16px_-8px_rgba(10,10,10,0.35)]",
        tone === "sun" ? "bg-sun" : "bg-white",
        className,
      )}
    >
      C
    </span>
  );
}

/** The mark and the Coverage wordmark; `sun` for the dark footer. */
export function Logo({ tone = "white", className }: { tone?: "white" | "sun"; className?: string }) {
  return (
    <Link href="/" className={cn("flex min-h-11 items-center gap-3", className)}>
      <Mark tone={tone} />
      <span className="text-[17px] font-bold tracking-[-0.02em]">Coverage</span>
    </Link>
  );
}
