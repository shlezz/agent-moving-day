"use client";

import { useMemo, useState } from "react";
import {
  fillPrompt,
  formatItemsWithIds,
  pairKey,
  suggestKeep,
  type MemoryItem,
  type ReconcilePair,
} from "@/core";
import { useContent, useT } from "../i18n";
import { useMemory, useStore, type Decision } from "../store";
import { PromptCopy } from "../ui/copy";
import { DropZone } from "../ui/dropzone";
import { ActionBar, Step, StepBody, Steps } from "../ui/frame";
import { ItemMeta, ItemText } from "../ui/item-row";

/**
 * Screen 5, only with more than one source. The app never judges meaning: it
 * hands over a prompt, reads the reply, and shows one card at a time. Nothing
 * is resolved without the user.
 */
export function Overlaps() {
  const t = useT();
  const { prompts } = useContent();
  const memory = useMemory();
  const reconcile = useStore((s) => s.reconcile);
  const loadReconcileReply = useStore((s) => s.loadReconcileReply);
  const clearReconcile = useStore((s) => s.clearReconcile);
  const decide = useStore((s) => s.decide);

  const [copied, setCopied] = useState(false);
  const [notReply, setNotReply] = useState(false);
  const [at, setAt] = useState(0);

  const byId = useMemo(() => new Map(memory.items.map((i) => [i.id, i])), [memory.items]);

  // Only what the user is keeping goes into the prompt.
  const prompt = useMemo(
    () =>
      fillPrompt(prompts.reconcile, {
        n: memory.sources.length,
        items_with_ids: formatItemsWithIds(memory.items.filter((i) => i.keep && i.text.trim() !== "")),
      }),
    [prompts.reconcile, memory.sources.length, memory.items],
  );

  const onReply = (reply: string) => {
    const looksLikeReply = /duplicate|conflict|^\s*none\b|nothing/im.test(reply);
    if (!looksLikeReply) {
      setNotReply(true);
      return false;
    }
    setNotReply(false);
    loadReconcileReply(
      reply,
      memory.items.map((i) => i.id),
    );
    setAt(0);
    return true;
  };

  const lead = t.overlaps.lead(memory.sources.length);

  if (!reconcile) {
    return (
      <>
        <StepBody title={t.overlaps.title} lead={lead}>
          <Steps>
            <Step number={1} title={t.overlaps.step1}>
              <PromptCopy
                text={prompt}
                label={t.overlaps.copyPrompt}
                note={t.overlaps.promptNote}
                emphasis={!copied}
                primaryAction={!copied}
                onCopied={() => setCopied(true)}
              />
            </Step>
            <Step number={2} title={t.overlaps.step2} />
            <Step number={3} title={t.overlaps.step3}>
              <DropZone
                label={t.overlaps.dropLabel}
                onText={onReply}
                rows={4}
                allowFiles={false}
                testId="overlaps-drop"
              />
              {notReply ? <p role="status">{t.overlaps.notReply}</p> : null}
            </Step>
          </Steps>
          <p className="mt-10 max-w-[38rem] text-sm text-muted">{t.overlaps.skipNote}</p>
        </StepBody>
        <ActionBar label={t.overlaps.skip} emphasis={false} />
      </>
    );
  }

  const pairs = reconcile.pairs.filter((p) => byId.has(p.a) && byId.has(p.b));
  const duplicates = pairs.filter((p) => p.kind === "duplicate").length;
  const conflicts = pairs.length - duplicates;
  const decided = pairs.filter((p) => reconcile.decisions[pairKey(p.a, p.b)]).length;
  const allDone = decided === pairs.length;
  const index = Math.min(at, Math.max(0, pairs.length - 1));
  const pair = pairs[index];

  const choose = (p: ReconcilePair, decision: Decision) => {
    decide(p, decision);
    // Move on to the next card that still needs an answer.
    const decisions = { ...reconcile.decisions, [pairKey(p.a, p.b)]: decision };
    const next = pairs.findIndex((x, i) => i > index && !decisions[pairKey(x.a, x.b)]);
    const first = pairs.findIndex((x) => !decisions[pairKey(x.a, x.b)]);
    if (next >= 0) setAt(next);
    else if (first >= 0) setAt(first);
  };

  return (
    <>
      <StepBody title={t.overlaps.title}>
        <p role="status" className="display text-[1.625rem] leading-snug" data-testid="overlaps-result">
          <span className="mark mark-sweep">
            {pairs.length === 0 ? t.overlaps.none : t.overlaps.found(duplicates, conflicts)}
          </span>
        </p>

        {pair ? (
          <div className="mt-10" data-testid="overlap-card" data-kind={pair.kind}>
            <div className="flex items-baseline justify-between gap-4 text-sm text-muted">
              <p className="tabular-nums">{t.overlaps.cardOf(index + 1, pairs.length)}</p>
              <p className="flex gap-5">
                <button
                  type="button"
                  className="link disabled:opacity-40"
                  disabled={index === 0}
                  onClick={() => setAt(index - 1)}
                >
                  {t.overlaps.previous}
                </button>
                <button
                  type="button"
                  className="link disabled:opacity-40"
                  disabled={index >= pairs.length - 1}
                  onClick={() => setAt(index + 1)}
                >
                  {t.overlaps.next}
                </button>
              </p>
            </div>

            <Card
              key={pairKey(pair.a, pair.b)}
              pair={pair}
              a={byId.get(pair.a)!}
              b={byId.get(pair.b)!}
              decision={reconcile.decisions[pairKey(pair.a, pair.b)]}
              onChoose={(d) => choose(pair, d)}
            />
          </div>
        ) : null}

        <p className="mt-10 text-sm text-muted">
          <button
            type="button"
            className="link"
            onClick={() => {
              clearReconcile();
              setCopied(true);
            }}
          >
            {t.overlaps.redo}
          </button>
        </p>
      </StepBody>

      <ActionBar
        emphasis={allDone}
        status={
          pairs.length > 0 ? (
            <span data-testid="overlaps-status">
              {allDone ? t.overlaps.done(pairs.length) : t.overlaps.remaining(pairs.length - decided)}
            </span>
          ) : undefined
        }
      />
    </>
  );
}

function Card({
  pair,
  a,
  b,
  decision,
  onChoose,
}: {
  pair: ReconcilePair;
  a: MemoryItem;
  b: MemoryItem;
  decision: Decision | undefined;
  onChoose: (decision: Decision) => void;
}) {
  const t = useT();
  const suggestion = decision ? null : suggestKeep(a, b);
  const reason = (item: MemoryItem, other: MemoryItem) =>
    item.tag === "stated" && other.tag !== "stated" ? t.overlaps.suggestedStated : t.overlaps.suggestedNewer;

  const side = (which: "a" | "b") => {
    const item = which === "a" ? a : b;
    const other = which === "a" ? b : a;
    const suggested = suggestion === which;
    const state = decision === undefined ? null : decision === "both" || decision === which ? "kept" : "dropped";
    return (
      <div
        className={`rounded-2xl border bg-surface p-5 ${state === "dropped" ? "is-off border-line" : "border-line-strong"}`}
        data-side={which}
      >
        <ItemText item={item} label={t.review.edited} />
        <ItemMeta item={item} />
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <button
            type="button"
            className={`btn ${suggested ? "btn-primary" : "btn-quiet"}`}
            {...(suggested ? { "data-primary": "" } : {})}
            onClick={() => onChoose(which)}
          >
            {t.overlaps.keepThis}
          </button>
          {state ? (
            <span className="text-sm font-semibold text-muted">
              {state === "kept" ? <span className="mark mark-solid">{t.overlaps.chosen}</span> : t.overlaps.dropped}
            </span>
          ) : suggested ? (
            <span className="text-sm text-muted">{reason(item, other)}</span>
          ) : null}
        </div>
      </div>
    );
  };

  return (
    <div className="mt-3">
      <h2 className="display text-[1.75rem]">
        {pair.kind === "duplicate" ? t.overlaps.duplicateTitle : t.overlaps.conflictTitle}
      </h2>
      {pair.note ? (
        <p className="mt-1 text-muted">
          <span dir="auto">{t.overlaps.differs(pair.note)}</span>
        </p>
      ) : null}
      <div className="mt-5 space-y-3">
        {side("a")}
        {side("b")}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
        <button type="button" className="btn btn-quiet" onClick={() => onChoose("both")}>
          {t.overlaps.keepBoth}
        </button>
        <p className="text-sm text-muted">{t.overlaps.editHint}</p>
      </div>
    </div>
  );
}
