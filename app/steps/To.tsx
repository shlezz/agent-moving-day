"use client";

import { useState, useSyncExternalStore } from "react";
import { useT } from "../i18n";
import { findAgent, OTHER_AGENT_ID } from "../lib/agents";
import { canShareFiles, downloadMemoryFile, shareMemoryFile } from "../lib/files";
import { useOutput } from "../lib/use-output";
import { useStore } from "../store";
import { AgentPicker } from "../ui/agent-picker";
import { CopyButton, PromptCopy } from "../ui/copy";
import { ActionBar, Step, StepBody, Steps } from "../ui/frame";
import { CheckIcon, DownloadIcon, ExternalIcon } from "../ui/icons";

const noSubscription = () => () => {};

/**
 * Screen 6. Pick the new assistant, take the file, copy the dry-run prompt.
 */
export function To() {
  const t = useT();
  const target = useStore((s) => s.target);
  const setTarget = useStore((s) => s.setTarget);
  const output = useOutput();

  const [downloaded, setDownloaded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [preview, setPreview] = useState(false);
  // Sharing is a device capability, so it is only known in the browser.
  const canShare = useSyncExternalStore(noSubscription, canShareFiles, () => false);

  const agent = target ? findAgent(target.agentId) : undefined;
  const name = target?.name.trim() || t.common.yourNewAssistant;
  const empty = output.itemCount === 0;
  const ready = target !== null && target.name.trim() !== "";

  // One yellow button at a time: download, then copy, then Continue.
  const stage = !ready ? "pick" : !downloaded ? "download" : !copied ? "copy" : "continue";

  return (
    <>
      <StepBody title={t.to.title} lead={t.to.lead}>
        <AgentPicker
          mode="single"
          legend={t.to.title}
          selected={target ? [target.agentId] : []}
          onToggle={(agentId, agentName) =>
            setTarget(target?.agentId === agentId ? null : { agentId, name: agentName })
          }
          otherName={target?.agentId === OTHER_AGENT_ID ? target.name : ""}
          onOtherName={(value) => setTarget({ agentId: OTHER_AGENT_ID, name: value })}
        />

        {empty ? (
          <p className="mt-12 max-w-[38rem]" role="status">
            {t.to.empty}
          </p>
        ) : (
          <div className="mt-12">
            <Steps>
              <Step number={1} title={t.to.step1}>
                <p className="text-muted" data-testid="file-summary">
                  {t.to.summary(output.itemCount, output.sectionCount)}
                </p>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                  <button
                    type="button"
                    className={`btn ${stage === "download" ? "btn-primary" : "btn-quiet"}`}
                    {...(stage === "download" ? { "data-primary": "" } : {})}
                    data-testid="download"
                    onClick={() => {
                      downloadMemoryFile(output.file);
                      setDownloaded(true);
                    }}
                  >
                    {downloaded ? <CheckIcon /> : <DownloadIcon />}
                    <span dir="ltr">{t.to.download}</span>
                  </button>
                  {canShare ? (
                    <button type="button" className="link" onClick={() => void shareMemoryFile(output.file)}>
                      {t.to.share}
                    </button>
                  ) : null}
                </div>
                <p className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
                  <button
                    type="button"
                    className="link"
                    aria-expanded={preview}
                    onClick={() => setPreview((v) => !v)}
                  >
                    {preview ? t.to.hidePreview : t.to.preview}
                  </button>
                </p>
                {preview ? (
                  <div className="space-y-3">
                    <div className="prompt" dir="ltr">
                      <pre tabIndex={0} dir="auto" data-testid="file-preview" className="max-h-[26rem] overflow-y-auto">
                        {output.file}
                      </pre>
                    </div>
                    <CopyButton getText={() => output.file} label={t.to.copyFile} />
                  </div>
                ) : null}
              </Step>

              <Step number={2} title={t.to.step2}>
                <PromptCopy
                  text={output.dryRunPrompt}
                  label={t.to.copyImport}
                  emphasis={stage === "copy"}
                  primaryAction={stage === "copy"}
                  onCopied={() => setCopied(true)}
                />
              </Step>
            </Steps>

            <div className="mt-12 max-w-[38rem] space-y-3 border-t border-line pt-8">
              <p className="text-lg">
                <span dir="auto">{t.to.instruction(name)}</span>
              </p>
              <p className="text-sm text-muted">{t.to.vendorNote}</p>
              {agent?.url ? (
                <p>
                  <a
                    className="link inline-flex items-center gap-1.5"
                    href={agent.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t.to.open(agent.name)}
                    <ExternalIcon size={17} className="flip-rtl" />
                  </a>
                </p>
              ) : null}
            </div>
          </div>
        )}
      </StepBody>

      <ActionBar emphasis={stage === "continue"} disabled={!ready || empty} />
    </>
  );
}
