"use client";

import { useMemo, useState } from "react";
import {
  PROJECTS_SECTION,
  SECTION_ORDER,
  SKILLS_SECTION,
  type MemoryItem,
  type Project,
  type SectionId,
  type Skill,
} from "@/core";
import { useT } from "../i18n";
import { isSensitive, useMemory, useStore } from "../store";
import { ActionBar, StepBody } from "../ui/frame";
import { ChevronIcon } from "../ui/icons";
import { ItemRow } from "../ui/item-row";

interface Group {
  section: SectionId;
  items: MemoryItem[];
}

/**
 * Screen 3, the heart of the app. Every item is one row: edit it, or switch
 * it off. Sensitive items have their own screen and are not shown here.
 */
export function Review() {
  const t = useT();
  const memory = useMemory();
  const setKeep = useStore((s) => s.setKeep);

  const items = useMemo(() => memory.items.filter((i) => !isSensitive(i)), [memory.items]);
  const sensitiveCount = memory.items.length - items.length;

  const groups = useMemo<Group[]>(
    () =>
      SECTION_ORDER.filter((s) => s !== 10)
        .map((section) => ({ section, items: items.filter((i) => i.section === section) }))
        .filter((g) => g.items.length > 0),
    [items],
  );

  const emptySections = SECTION_ORDER.filter(
    (s) => s !== 10 && s !== "other" && !groups.some((g) => g.section === s),
  );

  // Collapsed by default, except the first section that has anything in it.
  const [open, setOpen] = useState<Set<SectionId>>(() => new Set(groups[0] ? [groups[0].section] : []));
  const toggle = (section: SectionId) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(section)) next.delete(section);
      else next.add(section);
      return next;
    });

  const kept = items.filter((i) => i.keep).length;
  const guesses = items.filter((i) => i.tag === "inferred");
  const others = items.filter((i) => i.maybeOther);
  const guessesOn = guesses.some((i) => i.keep);
  // Bringing guesses back must not switch on the ones that may be someone
  // else's: those start off and have their own control.
  const ownGuesses = guesses.filter((i) => !i.maybeOther);
  const restorableGuesses = ownGuesses.length > 0 ? ownGuesses : guesses;
  const othersOn = others.some((i) => i.keep);

  return (
    <>
      <StepBody title={t.review.title} lead={t.review.lead}>
        {guesses.length > 0 || others.length > 0 ? (
          <div className="mb-8 flex flex-col items-start gap-2.5">
            {guesses.length > 0 ? (
              <button
                type="button"
                className="link"
                data-testid="toggle-guesses"
                onClick={() => setKeep((guessesOn ? guesses : restorableGuesses).map((i) => i.id), !guessesOn)}
              >
                {guessesOn ? t.review.removeGuesses : t.review.restoreGuesses}
              </button>
            ) : null}
            {others.length > 0 ? (
              <button
                type="button"
                className="link"
                data-testid="toggle-others"
                onClick={() => setKeep(others.map((i) => i.id), !othersOn)}
              >
                {othersOn ? t.review.removeOthers : t.review.restoreOthers}
              </button>
            ) : null}
          </div>
        ) : null}

        <div className="border-b border-line">
          {groups.map((group) => (
            <Section
              key={String(group.section)}
              group={group}
              projects={memory.projects}
              skills={memory.skills ?? []}
              open={open.has(group.section)}
              onToggle={() => toggle(group.section)}
            />
          ))}
        </div>

        <div className="mt-8 space-y-2 text-sm text-muted">
          {emptySections.length > 0 ? (
            <p>{t.review.emptySections(listOf(emptySections.map((s) => t.sections[s])))}</p>
          ) : null}
          {sensitiveCount > 0 ? <p>{t.review.sensitiveNext(sensitiveCount)}</p> : null}
        </div>
      </StepBody>

      <ActionBar
        status={
          <span data-testid="review-count" className="font-semibold">
            <span className="mark mark-solid">{t.review.count(kept, items.length)}</span>
          </span>
        }
      />
    </>
  );
}

function listOf(names: string[]): string {
  return names.join(", ");
}

function Section({
  group,
  projects,
  skills,
  open,
  onToggle,
}: {
  group: Group;
  projects: Project[];
  skills: Skill[];
  open: boolean;
  onToggle: () => void;
}) {
  const t = useT();
  const id = `section-${group.section}`;
  const kept = group.items.filter((i) => i.keep).length;

  return (
    <section className="border-t border-line" data-section={group.section}>
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={onToggle}
          className="flex w-full items-center gap-3 py-4 text-start"
        >
          <ChevronIcon size={18} className="chevron flex-none text-muted" />
          <span className="flex-1 text-lg font-bold leading-snug">{t.sections[group.section]}</span>
          <span className="flex-none text-sm text-muted tabular-nums">
            {t.review.sectionCount(kept, group.items.length)}
          </span>
        </button>
      </h2>
      {open ? (
        <div id={id} className="pb-5 ps-[1.875rem]">
          {group.section === "other" ? <p className="mb-2 text-sm text-muted">{t.review.otherHint}</p> : null}
          {group.section === SKILLS_SECTION ? (
            <p className="mb-2 max-w-[36rem] text-sm text-muted">{t.review.skillsHint}</p>
          ) : null}
          {group.section === PROJECTS_SECTION ? (
            <GroupedLists
              items={group.items}
              groups={projects.map((p) => ({ name: p.name, note: p.status }))}
              groupOf={(i) => i.project}
              noteLabel={t.review.status}
              looseLabel={t.review.noProject}
            />
          ) : group.section === SKILLS_SECTION ? (
            <GroupedLists
              items={group.items}
              groups={skills.map((k) => ({ name: k.name, note: k.when }))}
              groupOf={(i) => i.skill}
              noteLabel={t.review.when}
              looseLabel={t.review.noSkill}
            />
          ) : (
            <ul className="divide-y divide-line">
              {group.items.map((item) => (
                <ItemRow key={item.id} item={item} />
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </section>
  );
}

interface GroupInfo {
  name: string;
  /** The line under the heading: a project's status, a skill's "when". */
  note?: string;
}

/** Items under named sub-headings: projects, or skills and workflows. */
function GroupedLists({
  items,
  groups,
  groupOf,
  noteLabel,
  looseLabel,
}: {
  items: MemoryItem[];
  groups: GroupInfo[];
  groupOf: (item: MemoryItem) => string | undefined;
  noteLabel: string;
  looseLabel: string;
}) {
  const names = [...new Set(items.map((i) => groupOf(i) ?? ""))];

  return (
    <div className="space-y-6">
      {names.map((name) => {
        const note = groups.find((g) => g.name === name)?.note;
        return (
          <div key={name || "-"} data-group={name}>
            <h3 className="page-start pt-2 text-base font-bold" dir="auto">
              {name || looseLabel}
            </h3>
            {note ? (
              <p className="mt-0.5 text-sm text-muted">
                {noteLabel}: <span dir="auto">{note}</span>
              </p>
            ) : null}
            <ul className="mt-1 divide-y divide-line">
              {items
                .filter((i) => (groupOf(i) ?? "") === name)
                .map((item) => (
                  <ItemRow key={item.id} item={item} />
                ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
