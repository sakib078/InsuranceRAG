import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "InsuranceRAG: Ontario auto insurance, answered from the law",
  description:
    "Ask about Ontario auto insurance and get a short answer with the provisions it rests on, or a refusal.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
