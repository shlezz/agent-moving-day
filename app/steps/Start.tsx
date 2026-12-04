"use client";

import { useT } from "../i18n";
import { useNav } from "../ui/frame";

/** Screen 0. One sentence, one button. */
export function Start() {
  const t = useT();
  const nav = useNav();

  return (
    <div className="step-enter mx-auto flex w-full max-w-[60rem] flex-1 flex-col justify-center px-5 pb-[12vh] pt-[8vh] sm:px-8">
      <h1 className="display hero max-w-[17ch]">{t.start.title}</h1>
      <p className="mt-6 max-w-[34rem] text-xl text-muted sm:mt-8">{t.start.tagline}</p>
      <div className="mt-9 sm:mt-11">
        <button type="button" data-primary="" onClick={nav.next} className="btn btn-primary min-h-[3.75rem] px-8 text-xl">
          {t.start.cta}
        </button>
        <p className="mt-5 text-base text-muted">{t.start.note}</p>
      </div>
    </div>
  );
}
