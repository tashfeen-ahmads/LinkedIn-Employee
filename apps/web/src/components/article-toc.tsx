"use client";

import { useEffect, useState } from "react";

/*
 * The rail beside an article: where you are in it, and a way to jump.
 *
 * Built from the page's own headings after it loads, never typed, so a
 * section added to a guide is in the list the moment it ships. The entries
 * are buttons rather than links: the page carries no extra URLs (each URL
 * once, no self links, docs/seo/RULEBOOK.md) and the prerendered text is
 * exactly the article. Without a script the rail is an empty card, and the
 * article reads the same.
 */
interface Entry {
  key: string;
  text: string;
}

const SELECTOR = ".ar-main .article-body > h2, .ar-main .article-faq > h2, .ar-main .article-conclusion > h2";

export function ArticleToc() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const headings = [...document.querySelectorAll<HTMLElement>(SELECTOR)];
    setEntries(headings.map((h, i) => ({ key: `${i}-${h.textContent ?? ""}`, text: h.textContent ?? "" })));

    let frame = 0;
    const measure = () => {
      frame = 0;
      const main = document.querySelector<HTMLElement>(".ar-main");
      if (main) {
        const box = main.getBoundingClientRect();
        const span = Math.max(1, box.height - window.innerHeight * 0.6);
        setProgress(Math.min(1, Math.max(0, -box.top / span)));
      }
      let current = 0;
      headings.forEach((h, i) => {
        if (h.getBoundingClientRect().top < window.innerHeight * 0.3) current = i;
      });
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const jump = (index: number) => {
    const target = document.querySelectorAll<HTMLElement>(SELECTOR)[index];
    if (!target) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  };

  // Nothing until the headings are read, so the prerendered page carries
  // exactly the article's own words and no empty card.
  if (!entries.length) return null;
  return (
    <>
      <p className="ar-rail-title">On this page</p>
      <div className="ar-toc-meter" aria-hidden="true">
        <span style={{ transform: `scaleX(${progress})` }} />
      </div>
      <ol className="ar-toc">
        {entries.map((entry, index) => (
          <li key={entry.key}>
            <button
              type="button"
              className={index === active ? "ar-toc-item is-active" : "ar-toc-item"}
              aria-current={index === active ? "location" : undefined}
              onClick={() => jump(index)}
            >
              {entry.text}
            </button>
          </li>
        ))}
      </ol>
    </>
  );
}
