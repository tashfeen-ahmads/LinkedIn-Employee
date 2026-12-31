"use client";

import { useEffect, useRef } from "react";
import { FireworkSky, type SkyColours, type SkyOptions } from "@/lib/fireworks";
import { NEW_YEAR } from "@/lib/season";

export type SkyPlace = "home" | "page" | "closing" | "app";

/**
 * How each place is lit. On a hero the shells keep to the right of the words
 * (the mask in globals.css dims the rest); the closing band and the dashboard
 * have open sky, so those are where the year is written.
 */
const PLACES: Record<SkyPlace, Omit<SkyOptions, "colours" | "density">> = {
  // Between the words and the cards, and beyond the cards: where there is sky.
  home: { every: 0.75, zones: [[0.36, 0.55], [0.4, 0.52], [0.86, 0.98]] },
  page: { every: 1.3, zones: [[0.44, 0.6], [0.6, 0.97]] },
  closing: { every: 2.1, zones: [[0.03, 0.12], [0.4, 0.97]], numerals: { text: String(NEW_YEAR.year), x: 0.6, y: 0.5, size: 0.42 } },
  app: { every: 1.9, zones: [[0.56, 0.97]], numerals: { text: String(NEW_YEAR.year), x: 0.79, y: 0.47, size: 0.46 } },
};

function colours(node: Element): SkyColours {
  const css = getComputedStyle(node);
  const read = (name: string) => css.getPropertyValue(name).trim();
  return {
    gold: read("--nx-gold"),
    goldSoft: read("--nx-gold-soft"),
    violet: read("--nx-violet-ink"),
    cyan: read("--nx-cyan"),
    magenta: read("--nx-magenta"),
    white: read("--nx-text"),
  };
}

/** The canvas. Runs only while it is on screen, in a tab somebody is looking at. */
export default function NewYearSky({ place, paused, finale }: { place: SkyPlace; paused: boolean; finale: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const sky = useRef<FireworkSky | null>(null);
  const isPaused = useRef(paused);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const small = window.innerWidth < 700;
    const { numerals, ...rest } = PLACES[place];
    const made = new FireworkSky(canvas, {
      ...rest,
      every: small ? rest.every * 1.5 : rest.every,
      zones: small ? [[0.08, 0.92]] : rest.zones,
      density: small ? 0.6 : 1.15,
      // On a phone the words fill the width, so the year would sit behind them.
      numerals: small ? undefined : numerals,
      colours: colours(canvas),
    });
    sky.current = made;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      made.still();
      return;
    }

    let visible = false;
    const settle = () => (visible && !document.hidden && !isPaused.current ? made.start() : made.stop());
    const seen = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      settle();
    });
    const sized = new ResizeObserver(() => made.resize());
    seen.observe(canvas);
    sized.observe(canvas);
    document.addEventListener("visibilitychange", settle);
    canvas.addEventListener("ny-settle", settle);
    return () => {
      made.stop();
      seen.disconnect();
      sized.disconnect();
      document.removeEventListener("visibilitychange", settle);
      canvas.removeEventListener("ny-settle", settle);
    };
  }, [place]);

  useEffect(() => {
    isPaused.current = paused;
    ref.current?.dispatchEvent(new Event("ny-settle"));
  }, [paused]);

  useEffect(() => {
    if (finale) sky.current?.finale();
  }, [finale]);

  return <canvas ref={ref} className={`ny-canvas is-${place}`} aria-hidden="true" />;
}
