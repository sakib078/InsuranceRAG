import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Ask · Coverage",
  description: "Ask about Ontario auto insurance and get the rule it comes from.",
};

export default function ChatLayout({ children }: { children: React.ReactNode }) {
  return children;
}
