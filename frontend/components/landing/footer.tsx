import { Logo } from "@/components/landing/logo";

const REPO = "https://github.com/sakib078/InsuranceRAG";

const COLUMNS: { heading: string; links: [string, string][] }[] = [
  {
    heading: "Built by Sakib",
    links: [
      ["GitHub", "https://github.com/sakib078"],
      ["LinkedIn", "https://www.linkedin.com/in/sakib078/"],
    ],
  },
  {
    heading: "Open source",
    links: [
      ["Source code", REPO],
      ["Test results", `${REPO}/tree/master#results`],
      ["Test questions", `${REPO}/blob/master/evals/golden.jsonl`],
      ["Document list", `${REPO}/blob/master/data/manifest.csv`],
    ],
  },
  {
    heading: "Sources",
    links: [
      ["Ontario e-Laws", "https://www.ontario.ca/laws"],
      ["FSRA", "https://www.fsrao.ca"],
    ],
  },
];

/** Dark footer: who built it, the open-source links, and where the rules come from. */
export function LandingFooter() {
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto max-w-6xl px-5 pt-16 pb-10 sm:px-8">
        <div className="grid gap-12 md:grid-cols-[1.3fr_repeat(3,1fr)]">
          <div>
            <Logo tone="sun" />
            <p className="mt-5 max-w-xs text-[14px] leading-relaxed text-white/60">
              Ontario auto insurance rules, in plain words.
            </p>
          </div>
          {COLUMNS.map((column) => (
            <div key={column.heading}>
              <p className="font-mono text-[10.5px] tracking-[0.15em] text-sun uppercase">
                {column.heading}
              </p>
              <ul className="mt-3">
                {column.links.map(([label, href]) => (
                  <li key={label}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-11 min-w-11 items-center text-[14px] text-white/80 hover:text-white"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-14 border-t border-white/10 pt-6 text-[12.5px] text-white/45">
          Not legal or insurance advice. Not an official version of the law.
        </p>
      </div>
    </footer>
  );
}
