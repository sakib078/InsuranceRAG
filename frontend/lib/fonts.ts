import { Instrument_Serif, JetBrains_Mono, Manrope } from "next/font/google";

/** The landing page's three fonts, bundled at build; apply `fontVariables` on a wrapper. */
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });
const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
});
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains" });

export const fontVariables = `${manrope.variable} ${instrument.variable} ${jetbrains.variable}`;
