import { MessageSquareText, Quote, SearchX, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

import { AskBox } from "@/components/landing/ask-box";
import { Reveal } from "@/components/landing/reveal";

const REPO = "https://github.com/sakib078/InsuranceRAG";
const CARD =
  "rounded-[26px] border border-sand/70 bg-white shadow-[0_24px_48px_-32px_rgba(143,110,0,0.28)]";

function Chapter({ n, label }: { n: string; label: string }) {
  return (
    <div className="flex items-center gap-4 font-mono text-[10.5px] tracking-[0.17em] text-gold uppercase">
      <span>{n}</span>
      <span className="h-px w-12 bg-gold-soft" />
      <span className="text-pebble">{label}</span>
    </div>
  );
}

function Heading({ children }: { children: ReactNode }) {
  return (
    <h2 className="mt-5 font-serif text-[clamp(2.2rem,5vw,3.8rem)] leading-[1.05] tracking-[-0.02em] text-balance">
      {children}
    </h2>
  );
}

const Gold = ({ children }: { children: ReactNode }) => <em className="text-gold">{children}</em>;

const STEPS = [
  {
    title: "It reads your question a few ways",
    body: "Say it how you would say it. It rewords your question to match how the rules are written.",
  },
  {
    title: "It searches the official rules",
    body: "Ontario's auto insurance laws, regulations and FSRA guidelines, searched by meaning and by exact words like section numbers.",
  },
  {
    title: "It checks the fine print",
    body: "It looks for the exceptions that could cancel your coverage, then quotes the rule it used.",
  },
];

/** Section 01: three plain steps. */
export function HowItWorks() {
  return (
    <section id="how" className="mx-auto max-w-6xl scroll-mt-24 px-5 pt-28 sm:px-8 sm:pt-36">
      <Reveal>
        <Chapter n="01" label="How it works" />
        <Heading>
          Three steps. <Gold>No legal terms needed.</Gold>
        </Heading>
      </Reveal>
      <Reveal className="mt-12 grid gap-4 md:grid-cols-3">
        {STEPS.map((step, i) => (
          <div key={step.title} className={`${CARD} p-7`}>
            <span className="font-serif text-4xl text-gold-soft">{i + 1}</span>
            <h3 className="mt-4 font-serif text-[26px] leading-tight">{step.title}</h3>
            <p className="mt-3 text-[15px] leading-relaxed text-stone">{step.body}</p>
          </div>
        ))}
      </Reveal>
    </section>
  );
}

const VALUES = [
  { icon: MessageSquareText, title: "A plain answer", body: "Two sentences, no jargon." },
  { icon: Quote, title: "The exact rule", body: "Quoted word for word, with a link to read it on ontario.ca." },
  { icon: SearchX, title: "An honest “not found”", body: "If the rules don't cover it, it says so instead of guessing." },
  { icon: ShieldCheck, title: "Private by default", body: "Names and policy numbers are removed before any AI sees your question." },
];

/** One real answer, laid out the way the app shows it. */
function ExampleAnswer() {
  return (
    <div className={`${CARD} p-7 sm:p-8`}>
      <p className="font-serif text-[21px] leading-snug text-gold italic">
        “Is physiotherapy covered after a minor injury?”
      </p>
      <p className="mt-5 text-base leading-relaxed">
        Yes, within a limit. If your injury is mainly a minor one, like a sprain or whiplash,
        treatment benefits, physiotherapy included, are capped at $3,500 plus HST for accidents
        since June 3, 2019.
      </p>
      <div className="mt-6 rounded-[20px] border border-sand bg-cream p-5">
        <p className="font-mono text-[10px] tracking-[0.15em] text-gold uppercase">
          In the government&apos;s own words
        </p>
        <p className="mt-3 font-mono text-[12.5px] leading-[1.8] text-stone">
          “The sum of the medical and rehabilitation benefits payable in respect of an insured
          person who sustains an impairment that is predominantly a minor injury shall not exceed
          $3,500 plus the amount of any applicable harmonized sales tax …”
        </p>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <span className="rounded-full bg-sun px-3.5 py-1.5 font-mono text-[11.5px]">
          O. Reg. 34/10, s. 18 (1)
        </span>
        <a
          href="https://www.ontario.ca/laws/regulation/100034"
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center text-[13.5px] font-semibold text-gold underline decoration-gold/35 underline-offset-4 hover:opacity-70"
        >
          See the original document
        </a>
      </div>
    </div>
  );
}

/** Section 02: what an answer gives you. */
export function WhatYouGet() {
  return (
    <section id="what" className="mx-auto max-w-6xl scroll-mt-24 px-5 pt-28 sm:px-8 sm:pt-36">
      <Reveal>
        <Chapter n="02" label="What you get" />
        <Heading>
          Every answer <Gold>shows its work.</Gold>
        </Heading>
      </Reveal>
      <Reveal className="mt-12 grid items-start gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <ExampleAnswer />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          {VALUES.map(({ icon: Icon, title, body }) => (
            <li key={title} className={`${CARD} flex gap-4 p-5`}>
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sun">
                <Icon className="size-[18px]" />
              </span>
              <div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-1 text-[14.5px] leading-relaxed text-stone">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}

const STATS = [
  { value: "22 of 24", label: "everyday questions found the right rule" },
  { value: "53 of 62", label: "answers judged correct" },
  { value: "20 of 26", label: "exceptions in the fine print caught" },
];

/** Section 03: the test results in plain numbers. */
export function Results() {
  return (
    <section id="results" className="mx-auto max-w-6xl scroll-mt-24 px-5 pt-28 sm:px-8 sm:pt-36">
      <Reveal className="grid items-end gap-10 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <Chapter n="03" label="Results" />
          <Heading>
            Measured, <Gold>not claimed.</Gold>
          </Heading>
          <p className="mt-5 max-w-sm text-[16.5px] leading-relaxed text-stone">
            Tested on 62 real questions, written before the tool was built.
          </p>
          <a
            href={`${REPO}/tree/master#results`}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex min-h-11 items-center text-[14px] font-semibold text-gold underline decoration-gold/35 underline-offset-4 hover:opacity-70"
          >
            See the full results ↗
          </a>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {STATS.map((stat) => (
            <div key={stat.value} className={`${CARD} p-6`}>
              <p className="font-serif text-[40px] leading-none tracking-[-0.02em]">{stat.value}</p>
              <p className="mt-3 text-[14.5px] leading-snug text-stone">{stat.label}</p>
            </div>
          ))}
        </div>
      </Reveal>
    </section>
  );
}

/** The yellow card near the end: one more ask box. */
export function ClosingCta() {
  return (
    <section className="mx-auto max-w-6xl px-5 pt-28 pb-24 sm:px-8 sm:pt-36">
      <Reveal className="rounded-[32px] bg-sun bg-[radial-gradient(rgba(10,10,10,0.09)_1px,transparent_1px)] bg-[size:22px_22px] px-6 py-16 text-center sm:px-12 sm:py-20">
        <h2 className="font-serif text-[clamp(2.4rem,6vw,4.6rem)] leading-[1.02] tracking-[-0.02em]">
          Get the rule, <em>not a guess.</em>
        </h2>
        <p className="mt-4 text-[15.5px] text-ink/70">Ask in your own words. It&apos;s free.</p>
        <AskBox center className="mt-8" />
      </Reveal>
    </section>
  );
}
