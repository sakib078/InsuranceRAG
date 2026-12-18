/** Hands a question from the landing page to the chat in sessionStorage, never in the URL. */

const KEY = "coverage:pending-question";

export function savePending(question: string) {
  try {
    sessionStorage.setItem(KEY, question);
  } catch {}
}

export function takePending(): string | null {
  try {
    const question = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return question;
  } catch {
    return null;
  }
}
