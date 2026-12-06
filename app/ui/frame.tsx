"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useT } from "../i18n";
import { canContinue, nextPosition, previousPosition } from "../lib/flow";
import { useShallow } from "zustand/react/shallow";
import { useStore } from "../store";
import { ArrowBackIcon } from "./icons";

/**
 * Set once the user has moved between screens. Before that we leave focus
 * and scroll alone, so opening the page does not jump anywhere.
 */
let hasNavigated = false;

export function useNav() {
  const state = useStore(
    useShallow((s) => ({
      step: s.step,
      exportIndex: s.exportIndex,
      sources: s.sources,
      exports: s.exports,
      target: s.target,
    })),
  );
  const next = nextPosition(state);
  const previous = previousPosition(state);
  return {
    canNext: canContinue(state) && next !== null,
    canBack: previous !== null,
    next: () => {
      const s = useStore.getState();
      const to = nextPosition(s);
      if (!to) return;
      hasNavigated = true;
      s.goTo(to.step, to.exportIndex);
    },
    back: () => {
      const s = useStore.getState();
      const to = previousPosition(s);
      if (!to) return;
      hasNavigated = true;
      s.goTo(to.step, to.exportIndex);
    },
  };
}

export function markNavigated() {
  hasNavigated = true;
}

/** The body of one screen: a heading, an optional lead, and the content. */
export function StepBody({
  title,
  lead,
  above,
  wide = false,
  children,
}: {
  title: ReactNode;
  lead?: ReactNode;
  /** A small line above the title, such as "Assistant 1 of 2". */
  above?: ReactNode;
  wide?: boolean;
  children?: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!hasNavigated) return;
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div
      className={`step-enter mx-auto w-full ${wide ? "max-w-[60rem]" : "max-w-[44rem]"} px-5 pb-16 pt-10 sm:px-8 sm:pt-16`}
    >
      {above ? <p className="mb-3 text-sm font-semibold text-muted">{above}</p> : null}
      <h1 ref={heading} tabIndex={-1} className="display title outline-none">
        {title}
      </h1>
      {lead ? <div className="mt-4 max-w-[38rem] text-lg text-muted">{lead}</div> : null}
      {children ? <div className="mt-10">{children}</div> : null}
    </div>
  );
}

/**
 * The bar at the bottom of every screen: Back, a line of status, and the way
 * forward. It stays in view so a long list never hides the next step.
 */
export function ActionBar({
  status,
  label,
  onPrimary,
  disabled,
  emphasis = true,
  hidePrimary = false,
  aside,
}: {
  status?: ReactNode;
  label?: string;
  onPrimary?: () => void;
  disabled?: boolean;
  /** Yellow when this is the one thing to do next. */
  emphasis?: boolean;
  hidePrimary?: boolean;
  /** A text link shown beside the primary button, such as "Skip this step". */
  aside?: ReactNode;
}) {
  const t = useT();
  const nav = useNav();
  const isDisabled = disabled ?? !nav.canNext;

  return (
    <div className="no-print sticky bottom-0 z-10 mt-auto border-t border-line bg-paper/95 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-[44rem] flex-wrap items-center gap-x-5 gap-y-2 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-8">
        {status ? (
          <p className="w-full text-base sm:order-2 sm:w-auto sm:flex-1" aria-live="polite">
            {status}
          </p>
        ) : null}
        {nav.canBack ? (
          <button
            type="button"
            data-back=""
            onClick={nav.back}
            className="link -ms-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-muted no-underline hover:text-ink sm:order-1"
          >
            <ArrowBackIcon size={18} className="flip-rtl" />
            {t.common.back}
          </button>
        ) : null}
        <div className="ms-auto flex items-center gap-5 sm:order-3">
          {aside}
          {hidePrimary ? null : (
            <button
              type="button"
              data-primary={emphasis ? "" : undefined}
              data-continue=""
              disabled={isDisabled}
              onClick={onPrimary ?? nav.next}
              className={`btn ${emphasis ? "btn-primary" : "btn-quiet"}`}
            >
              {label ?? t.common.continue}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** A numbered action inside a screen. The numbers are a real sequence. */
export function Steps({ children }: { children: ReactNode }) {
  return <ol className="space-y-12">{children}</ol>;
}

export function Step({
  number,
  title,
  children,
}: {
  number: number;
  title: ReactNode;
  children?: ReactNode;
}) {
  return (
    <li className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 sm:grid-cols-[3rem_minmax(0,1fr)]">
      <span className="display text-[1.875rem] leading-[1.1] text-accent tabular-nums" aria-hidden="true">
        {number}
      </span>
      <div>
        <h2 className="text-xl font-bold leading-snug">
          <span className="sr-only">{number}. </span>
          {title}
        </h2>
        {children ? <div className="mt-4 space-y-4">{children}</div> : null}
      </div>
    </li>
  );
}
