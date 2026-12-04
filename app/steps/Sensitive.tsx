"use client";

import { useMemo } from "react";
import { useT } from "../i18n";
import { isSensitive, useMemory, useStore } from "../store";
import { ActionBar, StepBody } from "../ui/frame";
import { ItemRow } from "../ui/item-row";

/**
 * Screen 4. Health, money and family details. Everything starts switched off,
 * so sharing any of it with a new vendor is a choice.
 */
export function Sensitive() {
  const t = useT();
  const memory = useMemory();
  const setKeep = useStore((s) => s.setKeep);
  const items = useMemo(() => memory.items.filter(isSensitive), [memory.items]);
  const kept = items.filter((i) => i.keep).length;

  return (
    <>
      <StepBody
        title={t.sensitive.title}
        lead={
          <>
            <p>{t.sensitive.lead}</p>
            {items.length > 0 ? <p className="mt-2 text-base">{t.sensitive.note}</p> : null}
          </>
        }
      >
        {items.length === 0 ? (
          <p className="max-w-[38rem]">{t.sensitive.empty}</p>
        ) : (
          <>
            <p className="mb-4">
              <button
                type="button"
                className="link"
                data-testid="toggle-sensitive"
                onClick={() => setKeep(items.map((i) => i.id), kept === 0)}
              >
                {kept === 0 ? t.sensitive.all : t.sensitive.none}
              </button>
            </p>
            <ul className="divide-y divide-line border-y border-line">
              {items.map((item) => (
                <ItemRow key={item.id} item={item} offStyle="plain" />
              ))}
            </ul>
          </>
        )}
      </StepBody>

      <ActionBar
        status={
          items.length > 0 ? (
            <span data-testid="sensitive-count" className="font-semibold">
              {kept > 0 ? (
                <span className="mark mark-solid">{t.sensitive.count(kept, items.length)}</span>
              ) : (
                t.sensitive.count(kept, items.length)
              )}
            </span>
          ) : undefined
        }
      />
    </>
  );
}
