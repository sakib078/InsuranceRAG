import { mockReply } from "./mock";
import type { AskResponse, Health } from "./types";

const BASE = process.env.NEXT_PUBLIC_API_BASE ?? "";
const MOCK = process.env.NEXT_PUBLIC_MOCK === "1";

const MESSAGES: Record<number, string> = {
  0: "Can't reach the service. Check your connection and try again.",
  400: "Ask a question between 1 and 500 characters.",
  429: "Too many questions from this connection in a short time.",
  503: "The service is unavailable right now. If today's question budget is used up, it resets tomorrow.",
  504: "That took too long to answer. Try again, or ask a shorter, more specific question.",
};

/** A failed request: its HTTP status (0 = network), what to tell the user, and any Retry-After. */
export class AskError extends Error {
  constructor(
    public status: number,
    message?: string | null,
    public retryAfter: number | null = null,
  ) {
    super(message || MESSAGES[status] || `Something went wrong (${status}).`);
  }
}

async function detail(res: Response): Promise<string | null> {
  try {
    const body = await res.json();
    return typeof body?.detail === "string" ? body.detail : null;
  } catch {
    return null;
  }
}

function sleep(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });
}

/** POST /api/ask; throws AskError for 400, 429, 503, 504 and network failures. */
export async function ask(question: string, signal?: AbortSignal): Promise<AskResponse> {
  if (MOCK) {
    await sleep(1500, signal);
    const reply = mockReply(question);
    if (typeof reply === "number") throw new AskError(reply, null, reply === 429 ? 30 : null);
    return reply;
  }
  let res: Response;
  try {
    res = await fetch(`${BASE}/api/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
      signal,
    });
  } catch (err) {
    if (signal?.aborted) throw err;
    throw new AskError(0);
  }
  if (res.ok) return res.json();
  const retry = Number(res.headers.get("Retry-After"));
  throw new AskError(res.status, await detail(res), retry > 0 ? retry : null);
}

/** GET /api/health; calling it on page load also wakes a cold function. */
export async function health(): Promise<Health> {
  if (MOCK) return { status: "ok", index: "mock", chunks: 3896 };
  const res = await fetch(`${BASE}/api/health`, { cache: "no-store" });
  if (!res.ok) throw new AskError(res.status);
  return res.json();
}
