"use client";

import { memo, useLayoutEffect, useRef } from "react";
import type { MemoryItem } from "@/core";
import { useT } from "../i18n";
import { useStore } from "../store";
import { CheckIcon } from "./icons";

/** Grow a textarea with its content where CSS `field-sizing` is missing. */
function useAutosize(value: string) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof CSS !== "undefined" && CSS.supports("field-sizing", "content")) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return ref;
}

/** The editable text of one memory item. Direction follows the text itself. */
export function ItemText({ item, label }: { item: MemoryItem; label: string }) {
  const setText = useStore((s) => s.setText);
  const ref = useAutosize(item.text);
  return (
    <textarea
      ref={ref}
      dir="auto"
      rows={1}
      value={item.text}
      aria-label={label}
      spellCheck={false}
      className="line-edit item-text"
      onChange={(e) => setText(item.id, e.target.value)}
      onKeyDown={(e) => {
        // One item is one line. Enter finishes the edit.
        if (e.key === "Enter" && !e.nativeEvent.isComposing) {
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
    />
  );
}

/** Tag, source and date, in quiet text under an item. */
export function ItemMeta({ item }: { item: MemoryItem }) {
  const t = useT();
  const badge =
    item.tag === "stated" ? (
      <span className="badge">{t.review.badge.stated}</span>
    ) : item.tag === "inferred" ? (
      <span className="badge badge-guess">{t.review.badge.inferred}</span>
    ) : (
      <span className="badge badge-plain">{t.review.badge.untagged}</span>
    );

  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted">
      {badge}
      {item.maybeOther ? <span className="badge badge-other">{t.review.badge.other}</span> : null}
      <span dir="auto">{item.source}</span>
      {item.date ? (
        <span dir="ltr" className="tabular-nums">
          {item.date}
        </span>
      ) : null}
      {item.alsoFrom && item.alsoFrom.length > 0 ? (
        <span>{t.review.alsoFrom(item.alsoFrom.join(", "))}</span>
      ) : null}
    </div>
  );
}

/**
 * One row of the review list: a keep box, the text, and where it came from.
 * The box is yellow when the item moves.
 */
export const ItemRow = memo(function ItemRow({
  item,
  offStyle = "struck",
}: {
  item: MemoryItem;
  /**
   * How a switched-off row looks. In Review, off means "removed", so the
   * line is struck. On the Sensitive screen everything starts off and the
   * user is choosing what to add, so the text stays plain and readable.
   */
  offStyle?: "struck" | "plain";
}) {
  const t = useT();
  const setKeep = useStore((s) => s.setKeep);

  return (
    <li
      className={`flex items-start gap-4 py-3.5 ${item.keep || offStyle === "plain" ? "" : "is-off"}`}
      data-item={item.id}
      data-keep={item.keep}
    >
      <label className="keep mt-1">
        <input
          type="checkbox"
          checked={item.keep}
          aria-label={`${t.review.keep}: ${item.text}`}
          onChange={(e) => setKeep([item.id], e.target.checked)}
        />
        <span>
          <CheckIcon size={18} />
        </span>
      </label>
      <div className="min-w-0 flex-1">
        <ItemText item={item} label={t.review.edited} />
        <ItemMeta item={item} />
      </div>
    </li>
  );
});
