import type { AskResponse } from "./types";

/** Development stand-in for /api/ask until the API exists; provision text is real, the rest is not. */

const DISCLAIMER =
  "General information only. This is not insurance or legal advice and not an official version of the law. Confirm with your insurer, a licensed broker, or a licensed Ontario lawyer or paralegal.";

const SABS = {
  document: "Statutory Accident Benefits Schedule - Effective September 1, 2010",
  url: "https://www.ontario.ca/laws/regulation/100034",
  consolidated: "2026-07-01",
};

const ANSWERED: AskResponse = {
  request_id: "mock-answered",
  state: "answered",
  answer:
    "Yes, within a limit. If your injury is predominantly a minor injury, medical and rehabilitation benefits are capped at $3,500 plus HST for accidents on or after June 3, 2019, less anything already paid under the Minor Injury Guideline [O. Reg. 34/10 s. 18(1)].\n\nThat treatment is handled under the Minor Injury Guideline once you apply for medical or rehabilitation benefits [O. Reg. 34/10 s. 40(1)].",
  citations: [
    {
      ...SABS,
      locator: "O. Reg. 34/10 s. 18(1)",
      text: "The sum of the medical and rehabilitation benefits payable in respect of an insured person who sustains an impairment that is predominantly a minor injury shall not exceed $3,500 plus the amount of any applicable harmonized sales tax payable under Part IX of the Excise Tax Act (Canada) for accidents that occur on or after June 3, 2019 for any one accident, less the sum of all amounts paid in respect of the insured person in accordance with the Minor Injury Guideline. O. Reg. 34/10, s. 18 (1); O. Reg. 123/19, s. 2 (1).",
    },
    {
      ...SABS,
      locator: "O. Reg. 34/10 s. 40(1)",
      text: "This section applies to a person if,\n(a) the person sustains, as a result of an accident, a minor injury to which the Minor Injury Guideline applies; and\n(b) the person submits or intends to submit an application under section 32 for medical or rehabilitation benefits. O. Reg. 34/10, s. 40 (1).",
    },
  ],
  web: null,
  notes: [],
  disclaimer: DISCLAIMER,
};

const REFUSED: AskResponse = {
  request_id: "mock-refused",
  state: "refused",
  answer: "This corpus does not address that.",
  citations: [],
  web: {
    summary: null,
    results: [
      {
        title: "Example result: a public page on the topic",
        url: "https://example.org/placeholder-1",
        date: "2026-05-14",
        passages: ["A placeholder passage. Real results come from the web tier after a refusal."],
      },
      {
        title: "Example result: another public page",
        url: "https://example.org/placeholder-2",
        date: null,
        passages: ["Another placeholder passage, shown so the layout can be checked."],
      },
    ],
  },
  notes: [],
  disclaimer: DISCLAIMER,
};

const STOPPED: AskResponse = {
  request_id: "mock-stopped",
  state: "stopped",
  answer:
    "I can't recommend an insurer, a policy or a level of coverage, or say what you should buy. I can explain what Ontario's rules say about a coverage or a term. A licensed insurance broker or agent can advise you on a choice.",
  citations: [],
  web: null,
  notes: [],
  disclaimer: DISCLAIMER,
};

const PERSONAL_NOTE =
  "I can't tell whether you are covered or whether a claim will be paid; that depends on your policy and the facts of your case. Confirm with your insurer or a licensed broker.";

/** A canned reply picked by keyword; a question starting `!429`, `!503` or `!504` returns that status. */
export function mockReply(question: string): AskResponse | number {
  const code = question.match(/^!(\d{3})\b/);
  if (code) return Number(code[1]);
  const id = `mock-${Date.now()}`;
  if (/\b(quote|recommend|cheapest|best insurer|broker)\b/i.test(question)) {
    return { ...STOPPED, request_id: id };
  }
  if (/\b(hail|rental car|snow tires?)\b/i.test(question)) return { ...REFUSED, request_id: id };
  const notes = /\bam i covered\b/i.test(question) ? [PERSONAL_NOTE] : [];
  return { ...ANSWERED, request_id: id, notes };
}
