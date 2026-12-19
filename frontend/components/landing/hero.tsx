import { AskBox } from "@/components/landing/ask-box";
import { HeroBot } from "@/components/landing/hero-bot";

/** The yellow top of the page: the question, the ask box, and the bot that finds the rule. */
export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden rounded-b-[48px] bg-sun sm:rounded-b-[72px]">
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pt-32 pb-20 sm:px-8 lg:grid-cols-[1.15fr_0.85fr] lg:pt-40 lg:pb-28">
        <div className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-6 motion-safe:duration-700">
          <span className="inline-flex rounded-full border border-ink/15 bg-white/30 px-3.5 py-1.5 font-mono text-[10.5px] tracking-[0.15em] uppercase">
            Ontario auto insurance
          </span>
          <h1 className="mt-6 max-w-[13ch] text-[clamp(2.5rem,6vw,4.4rem)] leading-[1.02] font-extrabold tracking-[-0.042em] text-balance">
            What are you actually{" "}
            <span className="font-serif font-normal tracking-[-0.015em] italic">covered for</span>{" "}
            after an Ontario car accident?
          </h1>
          <p className="mt-6 max-w-md text-[16.5px] leading-relaxed text-ink/70">
            Ask in your own words. Get the exact rule, quoted, with a link to the source.
          </p>
          <AskBox examples className="mt-8" />
        </div>
        <HeroBot />
      </div>
    </section>
  );
}
