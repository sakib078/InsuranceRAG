export { cn } from "cn";

/** "2026-07-01" as "July 1, 2026"; read as UTC so the day never shifts. */
export function formatDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-CA", { dateStyle: "long", timeZone: "UTC" }).format(date);
}

/** "https://www.ontario.ca/laws/x" as "ontario.ca". */
export function hostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
