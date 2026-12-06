"use client";

import { useT } from "../i18n";
import { asset } from "../lib/asset";
import { useNav } from "../ui/frame";

/**
 * Screen 0. One sentence, one button, and the nomad who is moving house.
 * On wide screens the words sit in the open sky on the near side of the
 * picture; on a phone the picture follows them.
 */
export function Start() {
  const t = useT();
  const nav = useNav();

  return (
    <section className="hero-band step-enter">
      <div className="hero-copy">
        <h1 className="display hero-title">{t.start.title}</h1>
        <p className="mt-5 text-xl text-muted lg:mt-6">{t.start.tagline}</p>
        <div className="mt-8 lg:mt-10">
          <button
            type="button"
            data-primary=""
            onClick={nav.next}
            className="btn btn-primary min-h-[3.75rem] px-9 text-xl"
          >
            {t.start.cta}
          </button>
          <p className="mt-5 text-base text-muted">{t.start.note}</p>
        </div>
      </div>
      {/* Decorative. The sub-path prefix is added by hand, which next/image does not do for a static export. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="hero-art"
        src={asset("/art/desert-nomad.webp")}
        srcSet={`${asset("/art/desert-nomad-1100.webp")} 1100w, ${asset("/art/desert-nomad.webp")} 1774w`}
        sizes="100vw"
        width={1774}
        height={887}
        alt=""
        aria-hidden="true"
        decoding="async"
        fetchPriority="high"
        draggable={false}
      />
    </section>
  );
}
