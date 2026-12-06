"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useT } from "../i18n";

/** A modal built on the native <dialog>: focus trap and Escape come free. */
function Sheet({
  open,
  onClose,
  labelledBy,
  children,
}: {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={labelledBy}
      onClose={onClose}
      onClick={(e) => {
        // A click on the backdrop lands on the dialog element itself.
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {open ? children : null}
    </dialog>
  );
}

/** A question with one consequence: a title, what will happen, and two ways out. */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  id,
  title,
  body,
  confirmLabel,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  /** Used for the heading id and the confirm button's test id. */
  id: string;
  title: string;
  body: string;
  confirmLabel: string;
}) {
  const t = useT();
  return (
    <Sheet open={open} onClose={onClose} labelledBy={`${id}-title`}>
      <h2 id={`${id}-title`} className="display text-[1.75rem]">
        {title}
      </h2>
      <p className="mt-3 text-muted">{body}</p>
      <div className="mt-7 flex flex-wrap-reverse items-center justify-end gap-x-6 gap-y-3">
        <button type="button" className="link min-h-11 text-muted" onClick={onClose} autoFocus>
          {t.common.cancel}
        </button>
        <button type="button" className="btn btn-quiet" data-testid={`confirm-${id}`} onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Sheet>
  );
}

export function LimitsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  return (
    <Sheet open={open} onClose={onClose} labelledBy="limits-title">
      <h2 id="limits-title" className="display text-[1.75rem]">
        {t.limitsDialog.title}
      </h2>
      <ul className="mt-5 space-y-3">
        {t.limitsDialog.items.map((item) => (
          <li key={item} className="border-s-[3px] border-olive ps-4">
            {item}
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm text-muted">{t.limitsDialog.privacy}</p>
      <div className="mt-7 flex justify-end">
        <button type="button" className="btn btn-quiet" onClick={onClose} autoFocus>
          {t.common.close}
        </button>
      </div>
    </Sheet>
  );
}
