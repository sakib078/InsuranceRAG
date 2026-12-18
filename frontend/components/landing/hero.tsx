import { AskBox } from "@/components/landing/ask-box";

/** A frosted card floating beside the hero: one rule the tool found. */
function FoundCard() {
  return (
    <div className="flex justify-center lg:justify-end">
      <div className="w-full max-w-[320px] -rotate-4 motion-safe:animate-[float-card_8s_ease-in-out_infinite]">
        <div className="rounded-[26px] border border-white/60 bg-white/45 p-6 shadow-[0_32px_64px_-36px_rgba(10,10,10,0.35),inset_0_1px_0_rgba(255,255,255,0.7)] backdrop-blur-xl">
          <span className="inline-block rounded-full bg-sun px-3 py-1 font-mono text-[10px] font-medium tracking-[0.14em] uppercase ring-1 ring-ink/10">
            Found · s. 31
          </span>
          <p className="mt-4 font-serif text-[24px] leading-[1.2] tracking-[-0.01em] italic">
            Circumstances in which certain benefits not payable
          </p>
        </div>
      </div>
    </div>
  );
}

/** The yellow top of the page: the question, the ask box, and one found rule. */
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
        <FoundCard />
      </div>
    </section>
  );
}
