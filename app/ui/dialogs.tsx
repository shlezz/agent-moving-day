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

export function DeleteDialog({
  open,
  onClose,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const t = useT();
  return (
    <Sheet open={open} onClose={onClose} labelledBy="delete-title">
      <h2 id="delete-title" className="display text-[1.75rem]">
        {t.deleteDialog.title}
      </h2>
      <p className="mt-3 text-muted">{t.deleteDialog.body}</p>
      <div className="mt-7 flex flex-wrap-reverse items-center justify-end gap-x-6 gap-y-3">
        <button type="button" className="link min-h-11 text-muted" onClick={onClose} autoFocus>
          {t.common.cancel}
        </button>
        <button type="button" className="btn btn-quiet" data-testid="confirm-delete" onClick={onConfirm}>
          {t.deleteDialog.confirm}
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
          <li key={item} className="border-s-2 border-line-strong ps-4">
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
