"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useT } from "../i18n";
import { copyText } from "../lib/clipboard";
import { CheckIcon, CopyIcon } from "./icons";

type CopyState = "idle" | "copied" | "failed";

/**
 * A copy button with a quiet "Copied" confirmation. On the outlined variant
 * the confirmation is swept with the highlighter. Feedback is immediate: the
 * label changes on the same frame the clipboard call resolves.
 */
export function CopyButton({
  getText,
  label,
  emphasis = false,
  primaryAction = false,
  onResult,
  className = "",
}: {
  getText: () => string;
  label: string;
  /** Yellow fill. Only one per screen at a time. */
  emphasis?: boolean;
  /** Marks this as the button Enter triggers. */
  primaryAction?: boolean;
  onResult?: (ok: boolean) => void;
  className?: string;
}) {
  const t = useT();
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onClick = async () => {
    const ok = await copyText(getText());
    setState(ok ? "copied" : "failed");
    onResult?.(ok);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2600);
  };

  const copied = state === "copied";

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        className={`btn ${emphasis ? "btn-primary" : "btn-quiet"} ${className}`}
        {...(primaryAction ? { "data-primary": "" } : {})}
      >
        {copied ? <CheckIcon /> : <CopyIcon />}
        {/* Both labels share one grid cell so the button never changes width. */}
        <span className="grid">
          <span className={`col-start-1 row-start-1 ${copied ? "invisible" : ""}`} aria-hidden={copied}>
            {label}
          </span>
          <span
            className={`col-start-1 row-start-1 ${copied ? "" : "invisible"}`}
            aria-hidden={!copied}
          >
            <span className={copied && !emphasis ? "mark mark-sweep" : ""}>{t.common.copied}</span>
          </span>
        </span>
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {copied ? t.common.copied : ""}
      </span>
    </>
  );
}

/**
 * A prompt, shown in a monospace block collapsed to about six lines. Most
 * people only need the copy button.
 */
export function PromptBlock({
  text,
  forceOpen = false,
}: {
  text: string;
  forceOpen?: boolean;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const id = useId();
  const expanded = open || forceOpen;
  const long = text.split("\n").length > 7;

  return (
    <div>
      <div className="prompt" data-collapsed={long && !expanded} dir="ltr" lang="en">
        <pre id={id} tabIndex={expanded ? 0 : -1}>
          {text}
        </pre>
      </div>
      {long && !forceOpen ? (
        <button
          type="button"
          className="link mt-2 text-sm text-muted"
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => setOpen((v) => !v)}
        >
          {expanded ? t.common.showLess : t.common.showFullPrompt}
        </button>
      ) : null}
    </div>
  );
}

/** A prompt block with its copy button, and a fallback if copying is blocked. */
export function PromptCopy({
  text,
  label,
  emphasis,
  primaryAction,
  onCopied,
  note,
}: {
  text: string;
  label: string;
  emphasis?: boolean;
  primaryAction?: boolean;
  onCopied?: () => void;
  note?: string;
}) {
  const t = useT();
  const [failed, setFailed] = useState(false);

  return (
    <div className="space-y-4">
      <PromptBlock text={text} forceOpen={failed} />
      {note ? <p className="text-sm text-muted">{note}</p> : null}
      {failed ? <p className="text-sm">{t.common.copyFailed}</p> : null}
      <CopyButton
        getText={() => text}
        label={label}
        emphasis={emphasis}
        primaryAction={primaryAction}
        onResult={(ok) => {
          setFailed(!ok);
          if (ok) onCopied?.();
        }}
      />
    </div>
  );
}
