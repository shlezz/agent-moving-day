import { Assistant, Frank_Ruhl_Libre, Fraunces, IBM_Plex_Mono } from "next/font/google";

/**
 * Fonts are downloaded at build time and served from this site. The running
 * app makes no request to any font service.
 *
 * Fraunces: headings and the user's own memory lines. Its soft axis is
 *   turned up, for the warm storybook feel of the illustration.
 * Frank Ruhl Libre: the same roles in Hebrew, which Fraunces does not cover.
 * Assistant: the app's own voice, Latin and Hebrew.
 * IBM Plex Mono: prompts.
 */
export const fraunces = Fraunces({
  subsets: ["latin"],
  axes: ["SOFT", "WONK", "opsz"],
  variable: "--font-fraunces",
  display: "swap",
});

export const frank = Frank_Ruhl_Libre({
  subsets: ["hebrew"],
  variable: "--font-frank",
  display: "swap",
  // Only Hebrew text uses it. Load it when some appears.
  preload: false,
});

export const assistant = Assistant({
  subsets: ["latin", "hebrew"],
  variable: "--font-assistant",
  display: "swap",
});

export const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
  // Only prompts use it, and the Start screen shows none. Load it on demand.
  preload: false,
});

export const fontVariables = `${fraunces.variable} ${frank.variable} ${assistant.variable} ${plexMono.variable}`;
