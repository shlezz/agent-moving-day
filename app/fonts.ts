import { Assistant, Frank_Ruhl_Libre, IBM_Plex_Mono } from "next/font/google";

/**
 * Fonts are downloaded at build time and served from this site. The running
 * app makes no request to any font service.
 *
 * Frank Ruhl Libre: headings and the user's own memory lines, Latin and Hebrew.
 * Assistant: the app's own voice, Latin and Hebrew.
 * IBM Plex Mono: prompts.
 */
export const frank = Frank_Ruhl_Libre({
  subsets: ["latin", "hebrew"],
  variable: "--font-frank",
  display: "swap",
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

export const fontVariables = `${frank.variable} ${assistant.variable} ${plexMono.variable}`;
