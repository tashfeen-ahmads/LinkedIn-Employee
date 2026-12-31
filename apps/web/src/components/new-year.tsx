"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { BRAND } from "@le/shared";
import { NEW_YEAR, clockFace, newYearPhase, secondsToMidnight, type NewYearPhase } from "@/lib/season";
import type { SkyPlace } from "./new-year-sky";

/*
 * New Year 2027, on the public site and in the dashboard (owner, 31 Dec 2026).
 *
 * The public pages are prerendered, so the server cannot know what day it is
 * for the reader. Nothing about the season is in their markup: this looks at
 * the reader's own clock once the page is up, and outside the window it renders
 * nothing and never downloads the fireworks. Everything it adds is laid over a
 * hero's existing space, so no word on the page moves when it arrives.
 */

const Sky = dynamic(() => import("./new-year-sky"), { ssr: false });

const PAUSE_KEY = "nora:new-year-paused";
const PAUSE_EVENT = "nora:new-year-pause";

/** One switch for every sky on the page, remembered in this browser. */
function usePaused(): [boolean, () => void] {
  const paused = useSyncExternalStore(
    (changed) => {
      window.addEventListener(PAUSE_EVENT, changed);
      return () => window.removeEventListener(PAUSE_EVENT, changed);
    },
    () => {
      try {
        return localStorage.getItem(PAUSE_KEY) === "1";
      } catch {
        return false;
      }
    },
    () => false,
  );
  return [
    paused,
    () => {
      try {
        localStorage.setItem(PAUSE_KEY, paused ? "0" : "1");
      } catch {
        // Private windows may refuse storage; the button then does nothing.
      }
      window.dispatchEvent(new Event(PAUSE_EVENT));
    },
  ];
}

/** Which day it is for the reader, and the clock running down to midnight. */
function useNewYear(timeZone?: string | null) {
  const [state, setState] = useState<{ phase: NewYearPhase | null; left: number; crossed: boolean }>({
    phase: null,
    left: 0,
    crossed: false,
  });

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const read = () => {
      const now = new Date();
      const phase = newYearPhase(now, timeZone);
      setState((was) => ({
        phase,
        left: secondsToMidnight(now, timeZone),
        crossed: was.crossed || (was.phase === "eve" && phase === "day"),
      }));
      if (phase !== "eve") clearInterval(timer);
    };
    // After the page has settled, so the sky never competes with its words.
    const first = setTimeout(() => {
      read();
      if (newYearPhase(new Date(), timeZone) === "eve") timer = setInterval(read, 1000);
    }, 900);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [timeZone]);

  return state;
}

function PauseButton({ paused, toggle }: { paused: boolean; toggle: () => void }) {
  return (
    <button type="button" className="ny-pause" onClick={toggle} aria-label={paused ? "Play the fireworks" : "Pause the fireworks"}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        {paused ? <path d="M5 3.2v9.6L12.6 8z" /> : <path d="M4 3h3v10H4zM9 3h3v10H9z" />}
      </svg>
    </button>
  );
}

function Countdown({ left }: { left: number }) {
  return (
    <>
      {NEW_YEAR.year} starts in{" "}
      {/* Read out once, not every second. */}
      <time className="ny-clock" role="timer" aria-live="off">
        {clockFace(left)}
      </time>
    </>
  );
}

/**
 * The night sky of a public page. `greet` puts the greeting at the top of the
 * hero; the closing band has the sky alone.
 */
export function NewYearNight({ place, greet = false }: { place: Exclude<SkyPlace, "app">; greet?: boolean }) {
  const { phase, left, crossed } = useNewYear();
  const [paused, toggle] = usePaused();

  // The page's highlights turn gold with it (globals.css, `[data-new-year]`).
  useEffect(() => {
    if (!greet || !phase) return;
    document.documentElement.dataset.newYear = phase;
    return () => {
      delete document.documentElement.dataset.newYear;
    };
  }, [greet, phase]);

  if (!phase) return null;
  return (
    <>
      <Sky place={place} paused={paused} finale={crossed} />
      {place === "home" ? <Skyline /> : null}
      {greet ? (
        <div className="ny-ribbon">
          <p>
            <span className="ny-star" aria-hidden="true" />
            {phase === "eve" ? <Countdown left={left} /> : `Happy New Year ${NEW_YEAR.year} from ${BRAND.name}`}
          </p>
          <PauseButton paused={paused} toggle={toggle} />
        </div>
      ) : null}
    </>
  );
}

/** The dashboard's sky, behind the greeting. The page has already checked the day. */
export function NewYearDashboard({ timeZone, phase }: { timeZone: string | null; phase: NewYearPhase }) {
  const { left, crossed } = useNewYear(timeZone);
  const [paused, toggle] = usePaused();
  const router = useRouter();

  // At midnight the greeting itself changes, and that one is the server's.
  useEffect(() => {
    if (crossed) router.refresh();
  }, [crossed, router]);

  return (
    <>
      <Sky place="app" paused={paused} finale={crossed} />
      <div className="ny-app-line">
        <p className="ny-app-eyebrow">
          <span className="ny-star" aria-hidden="true" />
          {phase === "day" || crossed ? (
            `${NEW_YEAR.year} is here`
          ) : left ? (
            <Countdown left={left} />
          ) : (
            `The last day of ${NEW_YEAR.year - 1}`
          )}
        </p>
        <PauseButton paused={paused} toggle={toggle} />
      </div>
    </>
  );
}

/*
 * A city under the display, along the foot of the home page's hero. The
 * heights are written down rather than drawn at random so it is the same city
 * on every visit.
 */
const TOWERS = [34, 52, 41, 66, 48, 30, 58, 84, 62, 44, 72, 50, 38, 92, 68, 46, 56, 78, 40, 60, 88, 54, 36, 70, 48, 64, 42, 80, 58, 34, 50, 74, 46, 62, 38, 54];
const LOT = 40;

function Skyline() {
  return (
    <svg className="ny-skyline" viewBox={`0 0 ${TOWERS.length * LOT} 100`} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {TOWERS.map((height, i) => (
        <g key={i}>
          <rect className="ny-tower" x={i * LOT + (i % 3)} y={100 - height} width={LOT - 3 - (i % 4) * 2} height={height} />
          {height > 76 ? <rect className="ny-tower" x={i * LOT + 15} y={100 - height - 9} width={2} height={9} /> : null}
          {Array.from({ length: Math.floor(height / 11) }, (_, row) =>
            [0, 1, 2].map((col) =>
              (i * 7 + row * 5 + col * 3) % 4 === 0 ? (
                <rect key={`${row}-${col}`} className="ny-window" x={i * LOT + 7 + col * 8} y={100 - height + 7 + row * 11} width={3} height={4} />
              ) : null,
            ),
          )}
        </g>
      ))}
    </svg>
  );
}
