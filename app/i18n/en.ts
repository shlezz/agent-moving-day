import type { SectionId } from "@/core";

const n = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

export const en = {
  lang: "en",
  dir: "ltr" as "ltr" | "rtl",

  meta: {
    title: "Agent Moving Day: take what your AI assistant knows about you",
    description:
      "Move what one AI assistant knows about you to the next one. A guided, five-minute move with a review step in the middle. Runs in your browser. Nothing is uploaded.",
  },

  common: {
    appName: "Agent Moving Day",
    back: "Back",
    continue: "Continue",
    copied: "Copied",
    copyFailed: "Couldn't copy on its own. The full text is open below: select it and copy it by hand.",
    showFullPrompt: "Show full prompt",
    showLess: "Show less",
    other: "Other",
    close: "Close",
    cancel: "Cancel",
    yourNewAssistant: "your new assistant",
    skipToContent: "Skip to content",
    progress: "Progress through the move",
    loading: "Opening your move…",
    noscript: "Agent Moving Day runs entirely in your browser, so it needs JavaScript switched on.",
  },

  header: {
    startOver: "Start over",
    toDark: "Switch to dark theme",
    toLight: "Switch to light theme",
  },

  footer: {
    local: "Runs in your browser. Nothing is uploaded.",
    deleteAll: "Delete everything from this browser",
    limits: "What to expect",
  },

  steps: {
    start: "Start",
    from: "Where from",
    export: "Export",
    review: "Review",
    sensitive: "Sensitive",
    overlaps: "Overlaps",
    to: "Where to",
    finish: "Finish",
  },

  stepOf: (step: number, total: number) => `Step ${step} of ${total}`,

  sections: {
    1: "Profile",
    2: "Interests and personal preferences",
    3: "Communication preferences",
    4: "Projects",
    5: "People",
    6: "Tools and accounts",
    7: "Routines and standing responsibilities",
    8: "Open commitments",
    9: "Rules and boundaries",
    10: "Sensitive",
    11: "Skills and workflows",
    other: "Other",
  } as Record<SectionId, string>,

  start: {
    title: "Moving to a new AI assistant? Take what it knows about you.",
    tagline: "No boxes, no bubble wrap. About five minutes.",
    cta: "Start moving day",
    note: "Runs in your browser. Nothing is uploaded.",
  },

  from: {
    title: "Where from?",
    lead: "Pick the assistant that knows you. If you use several, pick them all.",
    otherLabel: "What is it called?",
    otherPlaceholder: "Assistant name",
  },

  export: {
    title: (name: string) => `Export from ${name}`,
    counter: (index: number, total: number) => `Assistant ${index} of ${total}`,
    step1: "Copy the export prompt",
    copyPrompt: "Copy prompt",
    step2: (name: string) => `Paste it into ${name} and send it`,
    open: (name: string) => `Open ${name}`,
    step3: "Bring the reply back",
    dropLabel: "Paste the reply here, or drop the .md file",
    dropActive: "Drop the file",
    chooseFile: "Choose a file",
    dropHint: "It stays in this browser tab.",
    found: (items: number, sections: number) =>
      `Found ${n(items, "item", "items")} in ${n(sections, "section", "sections")}.`,
    notExport:
      "That doesn't look like an export yet. Paste the assistant's whole reply, or drop the memory-export.md file it gave you.",
    unparsed: (count: number) =>
      count === 1
        ? "1 line didn't look like a memory item, so it was left out."
        : `${count} lines didn't look like memory items, so they were left out.`,
    showLines: "Show them",
    hideLines: "Hide them",
    copyFixup: "Copy fix-up prompt",
    fixupHint: "Send it to the same assistant, then paste its reply below.",
    gapLink: "Ask if anything is missing",
    gapHint: "Send it to the same assistant, then paste its reply below.",
    addLabel: "Paste a follow-up reply to add its items",
    added: (added: number, total: number) => `Added ${n(added, "item", "items")}. ${total} in total.`,
    nothingAdded: "Nothing new in that reply.",
    replace: "Start this export again",
    skip: "Skip this assistant",
    honest:
      "An assistant reports only what it can retrieve. It can miss things and it can invent things. You check every item next.",
  },

  review: {
    title: "Review what moves",
    lead: "Switch off anything that is wrong, out of date or not yours. Any line can be edited. Assistants sometimes state guesses as facts.",
    removeGuesses: "Remove all guesses",
    restoreGuesses: "Bring back all guesses",
    removeOthers: "Remove everything marked as maybe someone else's",
    restoreOthers: "Bring back everything marked as maybe someone else's",
    count: (kept: number, total: number) => `${kept} of ${n(total, "item", "items")} will move.`,
    sectionCount: (kept: number, total: number) => `${kept} of ${total}`,
    badge: {
      stated: "you said",
      inferred: "assistant guessed",
      untagged: "no label",
      other: "maybe someone else's",
    },
    keep: "Move this item",
    alsoFrom: (names: string) => `also in ${names}`,
    status: "Status",
    noProject: "Not under a project",
    when: "When",
    noSkill: "Not under a skill",
    skillsHint:
      "These move as written instructions, not as working skills. Your new assistant needs its own tools to carry them out.",
    otherHint: "These didn't fit a category. Keep what matters.",
    emptySections: (names: string) => `Nothing came back for ${names}.`,
    sensitiveNext: (count: number) =>
      count === 1 ? "1 sensitive item is on the next screen." : `${count} sensitive items are on the next screen.`,
    edited: "Item text",
  },

  sensitive: {
    title: "Sensitive",
    lead: "These are about health, money or family members. Choose what moves.",
    note: "Everything here starts switched off. What you switch on is shared with the company behind your new assistant.",
    empty:
      "Nothing was filed as sensitive. Assistants don't always sort these correctly, so if you saw health, money or family details on the last screen, go back and switch them off.",
    count: (kept: number, total: number) => `${kept} of ${n(total, "sensitive item", "sensitive items")} will move.`,
    all: "Move all of these",
    none: "Move none of these",
  },

  overlaps: {
    title: "Sort out overlaps",
    lead: (count: number) =>
      `Your ${count} assistants may know the same thing twice, or disagree. Spotting that takes judgement, so an assistant does it and you decide.`,
    step1: "Copy the overlap prompt",
    copyPrompt: "Copy prompt",
    promptNote: "It lists only the items you are keeping.",
    step2: "Run it in your new assistant, or any assistant you trust",
    step3: "Paste the reply here",
    dropLabel: "Paste the reply here",
    found: (duplicates: number, conflicts: number) =>
      `Found ${n(duplicates, "duplicate", "duplicates")} and ${n(conflicts, "conflict", "conflicts")}.`,
    none: "No overlaps in that reply. Nothing to sort out.",
    notReply:
      "That reply has no lines starting with DUPLICATE or CONFLICT. If the assistant found nothing, carry on.",
    cardOf: (index: number, total: number) => `${index} of ${total}`,
    duplicateTitle: "These look like the same thing.",
    conflictTitle: "These disagree.",
    differs: (note: string) => `What differs: ${note}`,
    keepThis: "Keep this one",
    keepBoth: "Keep both",
    suggestedStated: "Suggested, because you said this one yourself.",
    suggestedNewer: "Suggested, because this one is newer.",
    editHint: "You can edit either line before choosing.",
    chosen: "Kept",
    dropped: "Removed",
    previous: "Previous",
    next: "Next",
    done: (count: number) => (count === 1 ? "That one is sorted." : `All ${count} are sorted.`),
    remaining: (count: number) => (count === 1 ? "1 left to sort." : `${count} left to sort.`),
    redo: "Paste a different reply",
    skip: "Skip this step",
    skipNote: "If you skip, both versions move and your new assistant is told to ask you.",
  },

  to: {
    title: "Where to?",
    lead: "Pick your new assistant.",
    otherLabel: "What is it called?",
    otherPlaceholder: "Assistant name",
    step1: "Download your memory file",
    download: "Download my-memory.md",
    downloaded: "Downloaded",
    summary: (items: number, sections: number) =>
      `${n(items, "item", "items")} in ${n(sections, "section", "sections")}.`,
    preview: "See what's in the file",
    hidePreview: "Hide the file",
    copyFile: "Copy the file's text instead",
    share: "Share the file",
    step2: "Copy the import prompt",
    copyImport: "Copy import prompt",
    instruction: (name: string) =>
      `Give ${name} the file and the prompt. It will tell you what it would save before saving anything.`,
    vendorNote: "Whatever you give a new assistant is shared with the company behind it.",
    empty: "Nothing is switched on to move. Go back to Review and keep at least one item.",
    open: (name: string) => `Open ${name}`,
  },

  finish: {
    title: "Confirm and finish",
    lead: (name: string) =>
      `When ${name} has shown you what it would save and it looks right, send it this.`,
    copyFinal: "Copy final prompt",
    doneTitle: "You're moved in.",
    goodbye: (from: string, to: string) =>
      `Hope you said a nice goodbye to ${from}. And go easy on ${to}, it's only day one.`,
    keepSafe: "Keep my-memory.md somewhere safe. It is yours and works with any assistant.",
    limits:
      "Your new assistant decides how much it actually stores. The final prompt asks it to report what it could not save.",
    startOver: "Start over",
  },

  restartDialog: {
    title: "Start over?",
    body: "This clears the exports you pasted and every choice you made, and takes you back to the first screen. Files you already downloaded are not touched.",
    confirm: "Start over",
  },

  deleteDialog: {
    title: "Delete everything from this browser?",
    body: "This removes every export you pasted and every choice you made here. Files you already downloaded are not touched.",
    confirm: "Delete everything",
    done: "Deleted. Nothing is stored in this browser.",
  },

  limitsDialog: {
    title: "What to expect",
    items: [
      "This is a one-time move, not a live sync.",
      "You get what the assistant is able and willing to report. Expect gaps.",
      "Assistants sometimes state guesses as facts. That is why there is a review step.",
      "Skills and workflows move as written instructions. The new assistant needs its own tools to carry them out.",
      "The new assistant decides how much it actually stores. The final prompt asks it to report what it could not save.",
      "Pasting your memory into a new assistant shares it with that company. The Sensitive screen exists so that this is a choice.",
    ],
    privacy:
      "The app itself has no server, no account and no analytics. What you paste stays in this browser until you delete it.",
  },
};

export type Dictionary = typeof en;
