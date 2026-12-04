"use client";

import { useEffect, useId, useRef, useState, type ClipboardEvent, type DragEvent } from "react";
import { useT } from "../i18n";
import { readFilesAsText } from "../lib/files";

/**
 * A place to paste text or drop a file. The moment content lands it is handed
 * to `onText`, which says whether it could be used. If it could not, the text
 * stays in the box so nothing the user pasted disappears.
 */
export function DropZone({
  label,
  hint,
  onText,
  rows = 6,
  allowFiles = true,
  testId,
}: {
  label: string;
  hint?: string;
  onText: (text: string) => boolean;
  rows?: number;
  allowFiles?: boolean;
  testId?: string;
}) {
  const t = useT();
  const [value, setValue] = useState("");
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const typingTimer = useRef<number | undefined>(undefined);
  const hintId = useId();

  useEffect(() => () => window.clearTimeout(typingTimer.current), []);

  const submit = (text: string) => {
    window.clearTimeout(typingTimer.current);
    if (!text.trim()) return;
    const accepted = onText(text);
    setValue(accepted ? "" : text);
  };

  const onPaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = event.clipboardData.files;
    if (allowFiles && files && files.length > 0) {
      event.preventDefault();
      void readFilesAsText(files).then(submit);
      return;
    }
    const text = event.clipboardData.getData("text/plain");
    if (!text) return;
    event.preventDefault();
    // Pasting into existing text adds to it, as it would in any text box.
    submit(value ? `${value}\n${text}` : text);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const { files } = event.dataTransfer;
    if (allowFiles && files && files.length > 0) {
      void readFilesAsText(files).then(submit);
      return;
    }
    const text = event.dataTransfer.getData("text/plain");
    if (text) submit(text);
  };

  return (
    <div>
      <div
        className="dropzone"
        data-dragging={dragging}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <textarea
          dir="auto"
          rows={rows}
          value={value}
          aria-label={label}
          aria-describedby={hint ? hintId : undefined}
          placeholder={dragging ? t.export.dropActive : label}
          data-testid={testId}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          className="px-4 py-3.5 text-base leading-normal"
          onPaste={onPaste}
          onChange={(e) => {
            const next = e.target.value;
            setValue(next);
            // Typed or dictated text: read it once the user pauses.
            window.clearTimeout(typingTimer.current);
            typingTimer.current = window.setTimeout(() => submit(next), 700);
          }}
          onBlur={() => {
            if (value.trim()) submit(value);
          }}
        />
      </div>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-sm text-muted">
        {hint ? <p id={hintId}>{hint}</p> : <span />}
        {allowFiles ? (
          <>
            <button type="button" className="link" onClick={() => fileInput.current?.click()}>
              {t.export.chooseFile}
            </button>
            <input
              ref={fileInput}
              type="file"
              accept=".md,.markdown,.txt,text/markdown,text/plain"
              multiple
              hidden
              tabIndex={-1}
              onChange={(e) => {
                const files = e.target.files;
                if (files && files.length > 0) void readFilesAsText(files).then(submit);
                e.target.value = "";
              }}
            />
          </>
        ) : null}
      </div>
    </div>
  );
}
