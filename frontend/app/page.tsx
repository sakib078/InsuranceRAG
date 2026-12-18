import type { Metadata } from "next";

import { LandingFooter } from "@/components/landing/footer";
import { Hero } from "@/components/landing/hero";
import { LandingNav } from "@/components/landing/nav";
import { ClosingCta, HowItWorks, Results, WhatYouGet } from "@/components/landing/sections";
import { fontVariables } from "@/lib/fonts";

export const metadata: Metadata = {
  title: "Coverage: Ontario auto insurance rules, in plain words",
  description:
    "Ask in your own words and get the exact Ontario auto insurance rule, quoted, with a link to the source.",
};

export default function Landing() {
  return (
    <div className={`${fontVariables} min-h-dvh bg-cream font-display text-ink antialiased`}>
      <LandingNav />
      <main>
        <Hero />
        <div className="bg-[radial-gradient(1100px_700px_at_78%_4%,rgba(251,206,46,0.2),transparent_62%),radial-gradient(900px_640px_at_8%_56%,rgba(243,186,120,0.14),transparent_62%)]">
          <HowItWorks />
          <WhatYouGet />
          <Results />
          <ClosingCta />
        </div>
      </main>
      <LandingFooter />
    </div>
  );
}
