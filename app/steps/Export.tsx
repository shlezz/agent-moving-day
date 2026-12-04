"use client";

import { useState } from "react";
import { fillPrompt, formatUnparsedLines, summarize } from "@/core";
import { useContent, useLang, useT } from "../i18n";
import { findAgent } from "../lib/agents";
import { copyText } from "../lib/clipboard";
import { useStore } from "../store";
import { PromptCopy } from "../ui/copy";
import { DropZone } from "../ui/dropzone";
import { ActionBar, markNavigated, Step, StepBody, Steps } from "../ui/frame";
import { ExternalIcon } from "../ui/icons";

type Notice =
  | { kind: "none" }
  | { kind: "not-export" }
  | { kind: "added"; added: number; total: number }
  | { kind: "nothing-added" };

/**
 * Screen 2, once per source. Three numbered actions: copy the prompt, run it
 * in the old assistant, bring the reply back.
 */
export function Export() {
  const t = useT();
  const lang = useLang();
  const { prompts } = useContent();
  const sources = useStore((s) => s.sources);
  const exportIndex = useStore((s) => s.exportIndex);
  const source = sources[Math.min(exportIndex, sources.length - 1)];
  const memory = useStore((s) => (source ? s.exports[source.key] : undefined));
  const loadExport = useStore((s) => s.loadExport);
  const addToExport = useStore((s) => s.addToExport);
  const clearExport = useStore((s) => s.clearExport);
  const removeSource = useStore((s) => s.removeSource);
  const goTo = useStore((s) => s.goTo);

  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<Notice>({ kind: "none" });
  const [showLines, setShowLines] = useState(false);
  const [followUp, setFollowUp] = useState<"none" | "fixup" | "gap">("none");

  if (!source) return null;

  const agent = findAgent(source.agentId);
  const tip = agent?.tip?.[lang];
  const summary = memory ? summarize(memory) : null;

  const onFirstPaste = (text: string) => {
    const found = loadExport(source.key, text);
    setNotice(found > 0 ? { kind: "none" } : { kind: "not-export" });
    return found > 0;
  };

  const onFollowUp = (text: string) => {
    const added = addToExport(source.key, text, followUp === "fixup");
    const total = useStore.getState().exports[source.key]?.items.length ?? 0;
    setNotice(added > 0 ? { kind: "added", added, total } : { kind: "nothing-added" });
    if (added > 0) setFollowUp("none");
    return true;
  };

  const skip = () => {
    const wasLast = exportIndex >= sources.length - 1;
    removeSource(source.key);
    markNavigated();
    if (wasLast) goTo("review");
  };

  return (
    <>
      <StepBody
        above={sources.length > 1 ? t.export.counter(exportIndex + 1, sources.length) : undefined}
        title={<span dir="auto">{t.export.title(source.name)}</span>}
      >
        <Steps>
          <Step number={1} title={t.export.step1}>
            <PromptCopy
              text={prompts.export}
              label={t.export.copyPrompt}
              emphasis={!copied && !memory}
              primaryAction={!copied && !memory}
              onCopied={() => setCopied(true)}
            />
          </Step>

          <Step number={2} title={t.export.step2(source.name)}>
            {tip || !agent?.verified ? (
              <p className="max-w-[36rem] text-muted">{tip ?? t.export.untested}</p>
            ) : null}
            {agent?.url ? (
              <p>
                <a className="link inline-flex items-center gap-1.5" href={agent.url} target="_blank" rel="noopener noreferrer">
                  {t.export.open(agent.name)}
                  <ExternalIcon size={17} className="flip-rtl" />
                </a>
              </p>
            ) : null}
          </Step>

          <Step number={3} title={t.export.step3}>
            {!memory || !summary ? (
              <>
                <DropZone
                  label={t.export.dropLabel}
                  hint={t.export.dropHint}
                  onText={onFirstPaste}
                  testId="export-drop"
                />
                {notice.kind === "not-export" ? (
                  <p role="status" className="max-w-[36rem]">
                    {t.export.notExport}
                  </p>
                ) : null}
                <p className="max-w-[36rem] text-sm text-muted">{t.export.honest}</p>
              </>
            ) : (
              <div className="space-y-5">
                <p role="status" className="display text-[1.625rem] leading-snug" data-testid="export-result">
                  <span key={summary.items} className="mark mark-sweep">
                    {t.export.found(summary.items, summary.sections)}
                  </span>
                </p>

                {notice.kind === "added" ? (
                  <p role="status">{t.export.added(notice.added, notice.total)}</p>
                ) : notice.kind === "nothing-added" ? (
                  <p role="status">{t.export.nothingAdded}</p>
                ) : null}

                {summary.unparsed > 0 ? (
                  <div className="space-y-3 border-s-2 border-line-strong ps-4">
                    <p>
                      {t.export.unparsed(summary.unparsed)}{" "}
                      <button
                        type="button"
                        className="link text-muted"
                        aria-expanded={showLines}
                        onClick={() => setShowLines((v) => !v)}
                      >
                        {showLines ? t.export.hideLines : t.export.showLines}
                      </button>
                    </p>
                    {showLines ? (
                      <ul className="space-y-1.5 text-sm text-muted">
                        {memory.unparsed.map((line, i) => (
                          <li key={i} dir="auto" className="font-mono">
                            {line}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    <p>
                      <button
                        type="button"
                        className="link"
                        data-testid="copy-fixup"
                        onClick={async () => {
                          const ok = await copyText(
                            fillPrompt(prompts.fixup, { unparsed_lines: formatUnparsedLines(memory.unparsed) }),
                          );
                          if (ok) setFollowUp("fixup");
                        }}
                      >
                        {t.export.copyFixup}
                      </button>
                    </p>
                  </div>
                ) : null}

                {followUp === "none" ? (
                  <p className="flex flex-wrap gap-x-6 gap-y-2 text-muted">
                    <button
                      type="button"
                      className="link"
                      onClick={async () => {
                        const ok = await copyText(fillPrompt(prompts.gapcheck));
                        if (ok) setFollowUp("gap");
                      }}
                    >
                      {t.export.gapLink}
                    </button>
                    <button
                      type="button"
                      className="link"
                      onClick={() => {
                        clearExport(source.key);
                        setNotice({ kind: "none" });
                        setFollowUp("none");
                      }}
                    >
                      {t.export.replace}
                    </button>
                  </p>
                ) : (
                  <div className="space-y-3">
                    <p role="status">
                      <span className="mark mark-sweep">{t.common.copied}</span>{" "}
                      <span className="ms-3">{followUp === "fixup" ? t.export.fixupHint : t.export.gapHint}</span>
                    </p>
                    <DropZone label={t.export.addLabel} onText={onFollowUp} rows={3} testId="export-add" />
                  </div>
                )}
              </div>
            )}
          </Step>
        </Steps>
      </StepBody>

      <ActionBar
        emphasis={!!memory}
        aside={
          sources.length > 1 && !memory ? (
            <button type="button" className="link text-muted" onClick={skip}>
              {t.export.skip}
            </button>
          ) : undefined
        }
      />
    </>
  );
}
