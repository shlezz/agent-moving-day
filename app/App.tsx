"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AppProvider, useT, type Lang } from "./i18n";
import type { AppContent } from "./lib/content";
import { fromHash, nearestEnterable, stepsFor, toHash } from "./lib/flow";
import { PREFS_KEY, useHydrated, useStore, type StepId } from "./store";
import { Export } from "./steps/Export";
import { Finish } from "./steps/Finish";
import { From } from "./steps/From";
import { Overlaps } from "./steps/Overlaps";
import { Review } from "./steps/Review";
import { Sensitive } from "./steps/Sensitive";
import { Start } from "./steps/Start";
import { To } from "./steps/To";
import { ConfirmDialog, LimitsDialog } from "./ui/dialogs";
import { Stepper } from "./ui/stepper";
import { markNavigated } from "./ui/frame";
import { MoonIcon, RestartIcon, SunIcon } from "./ui/icons";

export function App({ lang, content }: { lang: Lang; content: AppContent }) {
  return (
    <AppProvider lang={lang} content={content}>
      <Shell />
    </AppProvider>
  );
}

function Shell() {
  const t = useT();
  const hydrated = useHydrated();
  const step = useStore((s) => s.step);
  const exportIndex = useStore((s) => s.exportIndex);
  const sources = useStore((s) => s.sources);
  const wipe = useStore((s) => s.wipe);
  const startOver = useStore((s) => s.startOver);

  const [deleting, setDeleting] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const [limits, setLimits] = useState(false);
  // The "Deleted" confirmation holds the (empty) source list it was shown for,
  // so it disappears by itself as soon as a new move begins.
  const [deletedFor, setDeletedFor] = useState<unknown>(null);
  const deleted = deletedFor === sources && step === "start";

  useRestoreAndHistory(hydrated, step, exportIndex);
  useFlowKeys();

  const steps = stepsFor({ sources });
  const at = Math.max(0, steps.indexOf(step));
  const sourceKey = sources[exportIndex]?.key ?? "none";

  const confirmDelete = async () => {
    markNavigated();
    await wipe();
    setDeleting(false);
    setDeletedFor(useStore.getState().sources);
  };

  return (
    <>
      <a
        href="#flow"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2"
      >
        {t.common.skipToContent}
      </a>

      <Progress at={at} total={steps.length} />
      <Header onStartOver={step === "start" ? undefined : () => setRestarting(true)} />
      <Stepper />

      <main id="flow" className="flex flex-1 flex-col" data-step={step} data-ready={hydrated}>
        {step === "start" ? <Start /> : null}
        {step === "from" ? <From /> : null}
        {step === "export" ? <Export key={sourceKey} /> : null}
        {step === "review" ? <Review /> : null}
        {step === "sensitive" ? <Sensitive /> : null}
        {step === "overlaps" ? <Overlaps /> : null}
        {step === "to" ? <To /> : null}
        {step === "finish" ? <Finish onDelete={() => setDeleting(true)} /> : null}
      </main>

      <footer className="no-print border-t border-line">
        <div className="mx-auto flex w-full max-w-[110rem] flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-5 text-sm text-muted sm:px-8 lg:px-[clamp(2rem,6vw,7rem)]">
          <p role="status">
            {deleted ? (
              <span className="mark mark-sweep">{t.deleteDialog.done}</span>
            ) : step === "start" ? null : (
              t.footer.local
            )}
          </p>
          <p className="flex flex-wrap gap-x-6 gap-y-2">
            <button type="button" className="link" data-testid="open-limits" onClick={() => setLimits(true)}>
              {t.footer.limits}
            </button>
            <button type="button" className="link" data-testid="delete-all" onClick={() => setDeleting(true)}>
              {t.footer.deleteAll}
            </button>
          </p>
        </div>
      </footer>

      <ConfirmDialog
        id="delete"
        open={deleting}
        onClose={() => setDeleting(false)}
        onConfirm={confirmDelete}
        title={t.deleteDialog.title}
        body={t.deleteDialog.body}
        confirmLabel={t.deleteDialog.confirm}
      />
      <ConfirmDialog
        id="restart"
        open={restarting}
        onClose={() => setRestarting(false)}
        onConfirm={() => {
          markNavigated();
          startOver();
          setRestarting(false);
        }}
        title={t.restartDialog.title}
        body={t.restartDialog.body}
        confirmLabel={t.restartDialog.confirm}
      />
      <LimitsDialog open={limits} onClose={() => setLimits(false)} />
    </>
  );
}

/**
 * The thin line at the very top. It fills as the move goes on. Decorative:
 * the stepper below the header says the same thing in words.
 */
function Progress({ at, total }: { at: number; total: number }) {
  const fraction = total > 1 ? at / (total - 1) : 0;
  return (
    <div className="no-print sticky top-0 z-20 h-1 w-full bg-line" aria-hidden="true">
      <div
        className="h-full rounded-e-full bg-accent transition-[width] duration-300 ease-out"
        style={{ width: `${fraction * 100}%` }}
      />
    </div>
  );
}

function Header({ onStartOver }: { onStartOver?: () => void }) {
  const t = useT();
  const { theme, toggle } = useTheme();

  return (
    <header className="no-print mx-auto flex w-full max-w-[110rem] items-center justify-between gap-4 px-5 py-3 sm:px-8 lg:px-[clamp(2rem,6vw,7rem)]">
      <p className="display whitespace-nowrap text-[1.1875rem] tracking-normal sm:text-[1.3125rem]" translate="no">
        {t.common.appName}
      </p>
      <div className="flex items-center gap-2">
        {onStartOver ? (
          <button
            type="button"
            onClick={onStartOver}
            data-testid="start-over-top"
            aria-label={t.header.startOver}
            title={t.header.startOver}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full px-3 text-base font-semibold text-muted hover:bg-wash hover:text-ink sm:px-3.5"
          >
            <RestartIcon size={18} />
            {/* On a phone the icon stands alone; its name is on the button itself. */}
            <span className="hidden whitespace-nowrap sm:inline" aria-hidden="true">
              {t.header.startOver}
            </span>
          </button>
        ) : null}
        <button
          type="button"
          onClick={toggle}
          aria-label={theme === "dark" ? t.header.toLight : t.header.toDark}
          title={theme === "dark" ? t.header.toLight : t.header.toDark}
          data-testid="theme-toggle"
          className="inline-grid size-11 place-items-center rounded-full text-muted hover:bg-wash hover:text-ink"
        >
          {theme === "dark" ? <SunIcon /> : <MoonIcon />}
        </button>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ theme */

type Theme = "light" | "dark";

function readTheme(): Theme {
  const forced = document.documentElement.dataset.theme;
  if (forced === "light" || forced === "dark") return forced;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function subscribeTheme(notify: () => void) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  media.addEventListener("change", notify);
  return () => {
    observer.disconnect();
    media.removeEventListener("change", notify);
  };
}

/** Follows the system until the user picks a side, then remembers the pick. */
function useTheme() {
  const theme = useSyncExternalStore<Theme>(subscribeTheme, readTheme, () => "light");
  const toggle = useCallback(() => {
    const next: Theme = readTheme() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify({ theme: next }));
    } catch {
      // Storage is blocked. The choice lasts for this visit.
    }
  }, []);
  return { theme, toggle };
}

/* ---------------------------------------------------------------- history */

/**
 * Once the saved state is read: make sure the screen it points at can be
 * shown, reveal the page, and keep the address bar and the browser's Back
 * button in step with the flow.
 */
function useRestoreAndHistory(hydrated: boolean, step: StepId, exportIndex: number) {
  const first = useRef(true);
  const popping = useRef(false);

  useEffect(() => {
    if (!hydrated) return;
    const state = useStore.getState();
    const safe = nearestEnterable(state, { step: state.step, exportIndex: state.exportIndex });
    if (safe.step !== state.step || safe.exportIndex !== state.exportIndex) {
      state.goTo(safe.step, safe.exportIndex);
    }
    delete document.documentElement.dataset.resuming;
  }, [hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    const hash = toHash({ step, exportIndex });
    const url = window.location.pathname + window.location.search + hash;
    if (window.location.hash !== hash) {
      if (first.current || popping.current) window.history.replaceState(null, "", url);
      else window.history.pushState(null, "", url);
    }
    first.current = false;
    popping.current = false;
  }, [hydrated, step, exportIndex]);

  useEffect(() => {
    const onPop = () => {
      const wanted = fromHash(window.location.hash);
      if (!wanted) return;
      const state = useStore.getState();
      const safe = nearestEnterable(state, wanted);
      if (safe.step === state.step && safe.exportIndex === state.exportIndex) {
        // Nowhere to go: put the address back where the flow is.
        const url = window.location.pathname + window.location.search + toHash(safe);
        window.history.replaceState(null, "", url);
        return;
      }
      popping.current = true;
      markNavigated();
      state.goTo(safe.step, safe.exportIndex);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
}

/* ------------------------------------------------------------------- keys */

/** Enter advances, Escape goes back. Never while typing or inside a dialog. */
function useFlowKeys() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
      if (document.querySelector("dialog[open]")) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName ?? "";
      const isTextInput =
        tag === "INPUT" && ["text", "search", ""].includes((target as HTMLInputElement).type);

      if (event.key === "Enter") {
        if (/^(TEXTAREA|BUTTON|A|SELECT|SUMMARY)$/.test(tag)) return;
        if (tag === "INPUT" && !isTextInput) return;
        const primary =
          document.querySelector<HTMLButtonElement>("#flow [data-primary]:not(:disabled)") ??
          (isTextInput
            ? document.querySelector<HTMLButtonElement>("[data-continue]:not(:disabled)")
            : null);
        if (primary) {
          event.preventDefault();
          primary.click();
        }
        return;
      }

      if (event.key === "Escape") {
        if (tag === "TEXTAREA" || tag === "INPUT") {
          target?.blur();
          return;
        }
        document.querySelector<HTMLButtonElement>("[data-back]")?.click();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
