/** The /api/ask contract from docs/system_design.md §3. */

export type AnswerState = "answered" | "refused" | "stopped";

export interface Citation {
  locator: string;
  document: string;
  url: string;
  consolidated: string;
  text: string;
}

export interface WebResult {
  title: string;
  url: string;
  date: string | null;
  passages: string[];
}

export interface WebBlock {
  summary: string | null;
  results: WebResult[];
}

export interface AskResponse {
  request_id: string;
  state: AnswerState;
  answer: string;
  citations: Citation[];
  web: WebBlock | null;
  notes: string[];
  disclaimer: string;
}

export interface Health {
  status: "ok";
  index: string;
  chunks: number;
}

export const MAX_QUESTION = 500;
