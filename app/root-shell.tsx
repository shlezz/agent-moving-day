import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { fontVariables } from "./fonts";
import { en } from "./i18n/en";
import { he } from "./i18n/he";
import "./globals.css";

type Lang = "en" | "he";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL;
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

/**
 * Runs before first paint. It applies a saved theme choice and, when a move
 * is in progress, hides the flow until the app has restored it, so the Start
 * screen never flashes. It reads two tiny localStorage flags and no user data.
 */
const BOOT = `(function(){try{var d=document.documentElement;var p=JSON.parse(localStorage.getItem("amd:prefs")||"{}");if(p.theme==="light"||p.theme==="dark")d.dataset.theme=p.theme;if(localStorage.getItem("amd:active")){d.dataset.resuming="";setTimeout(function(){delete d.dataset.resuming},3000)}}catch(e){}})()`;

/**
 * The page may only talk to its own origin. This is the browser enforcing
 * "nothing is uploaded": scripts cannot send what you paste anywhere else.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join("; ");

export function buildMetadata(lang: Lang): Metadata {
  const t = lang === "he" ? he : en;
  return {
    metadataBase: SITE_URL ? new URL(SITE_URL) : undefined,
    title: t.meta.title,
    description: t.meta.description,
    applicationName: "Agent Moving Day",
    alternates: {
      canonical: `${BASE_PATH}${lang === "he" ? "/he/" : "/"}`,
      languages: { en: `${BASE_PATH}/`, he: `${BASE_PATH}/he/` },
    },
    openGraph: {
      type: "website",
      title: t.meta.title,
      description: t.meta.description,
      siteName: "Agent Moving Day",
      locale: lang === "he" ? "he_IL" : "en_US",
      // A share image needs an absolute address, so it is only added once
      // the site knows where it lives.
      ...(SITE_URL ? { images: [{ url: `${BASE_PATH}/og.png`, width: 1200, height: 630, alt: en.start.title }] } : {}),
    },
    twitter: {
      card: SITE_URL ? "summary_large_image" : "summary",
      title: t.meta.title,
      description: t.meta.description,
    },
    formatDetection: { telephone: false, email: false, address: false },
    referrer: "no-referrer",
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f1f3f5" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1622" },
  ],
};

export function RootShell({ lang, children }: { lang: Lang; children: ReactNode }) {
  const t = lang === "he" ? he : en;
  return (
    <html lang={t.lang} dir={t.dir} className={fontVariables} suppressHydrationWarning>
      <head>
        {process.env.NODE_ENV === "production" ? (
          <meta httpEquiv="Content-Security-Policy" content={CSP} />
        ) : null}
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      </head>
      <body className="flex min-h-dvh flex-col bg-paper text-ink">
        {children}
        <noscript>
          <p className="mx-auto max-w-[44rem] px-5 py-8 text-muted">{t.common.noscript}</p>
        </noscript>
      </body>
    </html>
  );
}
