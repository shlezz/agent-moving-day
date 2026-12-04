"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { AppContent } from "../lib/content";
import { en, type Dictionary } from "./en";
import { he } from "./he";

export type Lang = "en" | "he";

interface AppContext {
  lang: Lang;
  t: Dictionary;
  content: AppContent;
}

const Context = createContext<AppContext | null>(null);

export function AppProvider({
  lang,
  content,
  children,
}: {
  lang: Lang;
  content: AppContent;
  children: ReactNode;
}) {
  const t = lang === "he" ? he : en;
  return <Context.Provider value={{ lang, t, content }}>{children}</Context.Provider>;
}

function useApp(): AppContext {
  const value = useContext(Context);
  if (!value) throw new Error("AppProvider is missing");
  return value;
}

/** The dictionary for the current language. */
export function useT(): Dictionary {
  return useApp().t;
}

export function useLang(): Lang {
  return useApp().lang;
}

/** Prompt templates, read from /prompts at build time. */
export function useContent(): AppContent {
  return useApp().content;
}
