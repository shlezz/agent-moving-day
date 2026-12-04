"use client";

import { useLang, useT } from "../i18n";
import { useOutput } from "../lib/use-output";
import { useStore } from "../store";
import { PromptCopy } from "../ui/copy";
import { ActionBar, markNavigated, StepBody } from "../ui/frame";

/**
 * Screen 7. The commit prompt, then the done state.
 */
export function Finish({ onDelete }: { onDelete: () => void }) {
  const t = useT();
  const lang = useLang();
  const sources = useStore((s) => s.sources);
  const target = useStore((s) => s.target);
  const finished = useStore((s) => s.finished);
  const setFinished = useStore((s) => s.setFinished);
  const startOver = useStore((s) => s.startOver);
  const output = useOutput();
  const name = target?.name.trim() || t.common.yourNewAssistant;
  // "Dot", "Dot and Instinct", "Dot, Instinct and Muse", in the page's language.
  const from = new Intl.ListFormat(lang, { type: "conjunction" }).format(sources.map((s) => s.name));

  return (
    <>
      <StepBody title={t.finish.title} lead={<span dir="auto">{t.finish.lead(name)}</span>}>
        <PromptCopy
          text={output.commitPrompt}
          label={t.finish.copyFinal}
          emphasis={!finished}
          primaryAction={!finished}
          onCopied={() => setFinished(true)}
        />

        {finished ? (
          <section className="step-enter mt-14 border-t border-line pt-10" data-testid="done" aria-live="polite">
            <h2 className="display text-[2.25rem]">
              <span className="mark mark-sweep">{t.finish.doneTitle}</span>
            </h2>
            <div className="mt-6 max-w-[38rem] space-y-3">
              {from ? (
                <p className="text-lg" data-testid="goodbye">
                  <span dir="auto">{t.finish.goodbye(from, name)}</span>
                </p>
              ) : null}
              <p className="text-lg">{t.finish.keepSafe}</p>
              <p className="text-muted">{t.finish.limits}</p>
            </div>
            <p className="mt-8 flex flex-wrap gap-x-8 gap-y-3">
              <button
                type="button"
                className="link"
                data-testid="start-over"
                onClick={() => {
                  markNavigated();
                  startOver();
                }}
              >
                {t.finish.startOver}
              </button>
              <button type="button" className="link" onClick={onDelete}>
                {t.footer.deleteAll}
              </button>
            </p>
          </section>
        ) : null}
      </StepBody>

      <ActionBar hidePrimary />
    </>
  );
}
