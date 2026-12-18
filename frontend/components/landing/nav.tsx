"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Logo } from "@/components/landing/logo";
import { cn } from "@/lib/utils";

const LINKS = [
  ["How it works", "#how"],
  ["What you get", "#what"],
  ["Results", "#results"],
];

/** Fixed top bar: clear over the yellow hero, cream once the page scrolls. */
export function LandingNav() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 40);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <nav
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-colors duration-500",
        scrolled ? "border-b border-ink/5 bg-cream/90 backdrop-blur-lg" : "bg-transparent",
      )}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-5 py-2 sm:px-8">
        <Logo />
        <div className="hidden items-center gap-8 md:flex">
          {LINKS.map(([label, href]) => (
            <a key={href} href={href} className="inline-flex min-h-11 items-center text-[14.5px] font-medium hover:opacity-60">
              {label}
            </a>
          ))}
        </div>
        <div className="flex items-center gap-4">
          <Link href="/chat" className="hidden min-h-11 items-center text-[14.5px] font-medium hover:opacity-60 sm:inline-flex">
            Sign in
          </Link>
          <Link
            href="/chat"
            className="inline-flex min-h-11 items-center rounded-full bg-white px-5 text-[11px] font-bold tracking-[0.13em] uppercase shadow-[0_8px_24px_-12px_rgba(10,10,10,0.35)] transition-transform hover:-translate-y-px"
          >
            Ask a question
          </Link>
        </div>
      </div>
    </nav>
  );
}
