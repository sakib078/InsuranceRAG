/** Lines on the bot's page, as % widths; `null` is the line it highlights. */
const LINES = [88, 72, 84, null, 66, 78, 52];

/** The hero's bot: the C mark's tilted square as a face, holding a page with one highlighted line. */
export function HeroBot() {
  return (
    <div aria-hidden className="relative mx-auto h-[300px] w-full max-w-[340px] lg:mr-0">
      <div className="absolute top-10 right-0 w-[58%] rotate-[5deg] rounded-[22px] border border-white/70 bg-white/85 p-5 shadow-[0_32px_64px_-36px_rgba(10,10,10,0.35),inset_0_1px_0_rgba(255,255,255,0.7)] backdrop-blur-xl">
        <div className="space-y-3">
          {LINES.map((width, i) =>
            width === null ? (
              <div key={i} className="h-3 w-[96%] overflow-hidden rounded-full bg-ink/10">
                <div className="h-full origin-left rounded-full bg-sun motion-safe:animate-[cv-highlight_.9s_cubic-bezier(.16,1,.3,1)_1.2s_both]" />
              </div>
            ) : (
              <div key={i} className="h-2 rounded-full bg-ink/10" style={{ width: `${width}%` }} />
            ),
          )}
        </div>
      </div>

      <div className="absolute bottom-3 left-[4%] z-10 motion-safe:animate-[cv-float_6s_ease-in-out_infinite]">
        <div className="relative size-[116px] rotate-[-6deg] rounded-[32px] bg-white shadow-[0_28px_48px_-24px_rgba(10,10,10,0.45)]">
          <span className="absolute -top-4 left-1/2 h-4 w-0.5 -translate-x-1/2 rounded-full bg-ink/50" />
          <span className="absolute -top-6 left-1/2 size-3.5 -translate-x-1/2 rounded-full bg-gold ring-2 ring-white" />
          <div className="absolute inset-x-0 top-[36px] flex justify-center gap-7 motion-safe:animate-[cv-blink_5s_ease-in-out_2s_infinite]">
            <span className="size-2.5 rounded-full bg-ink" />
            <span className="size-2.5 rounded-full bg-ink" />
          </div>
          <svg
            viewBox="0 0 40 18"
            className="absolute top-[60px] left-1/2 w-9 -translate-x-1/2 text-ink"
            fill="none"
          >
            <path d="M5 4 Q20 17 35 4" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      <p className="absolute top-[92px] left-0 z-20 rounded-[20px] rounded-bl-md bg-white px-4 py-2.5 text-[15px] font-medium shadow-[0_16px_32px_-20px_rgba(10,10,10,0.35)] motion-safe:animate-[cv-rise_.6s_cubic-bezier(.16,1,.3,1)_.5s_both]">
        I&apos;ll find the rule for you.
      </p>
    </div>
  );
}
