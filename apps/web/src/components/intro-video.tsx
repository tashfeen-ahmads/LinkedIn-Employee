"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { INTRO_VIDEO } from "@/lib/intro-video";

/*
 * The film under the hero. Nothing of it is downloaded until somebody presses
 * play: the poster is a small image and the video says preload="none", so the
 * page's first paint costs what it did before. Before hydration, and without
 * JavaScript, the link under the button opens the file itself.
 *
 * The narration is captioned in the picture, and written out in full under
 * the film (`IntroTranscript` in home.tsx).
 */
export function IntroPlayer() {
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  return (
    <div className="hm-film">
      <video
        ref={video}
        className="hm-film-video"
        src={INTRO_VIDEO.src}
        width={1920}
        height={1080}
        preload="none"
        playsInline
        controls={started}
        tabIndex={started ? 0 : -1}
        aria-label={INTRO_VIDEO.name}
        onPlay={() => setStarted(true)}
      />
      {started ? null : (
        <a
          href={INTRO_VIDEO.src}
          className="hm-film-cover"
          aria-label={`Play the video: ${INTRO_VIDEO.name}, ${INTRO_VIDEO.lengthLabel}`}
          onClick={(event) => {
            const player = video.current;
            if (!player) return;
            event.preventDefault();
            setStarted(true);
            player.focus();
            // A browser that refuses still shows its own controls.
            void player.play().catch(() => undefined);
          }}
        >
          <Image
            src={INTRO_VIDEO.poster}
            alt="A Nora campaign with sample data: people invited, accepted, replied and booked"
            fill
            sizes="(min-width: 1200px) 1120px, 94vw"
            className="hm-film-poster"
          />
          <span className="hm-film-play" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor">
              <path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.9-6.8a.8.8 0 0 0 0-1.4L9.2 4.5a.8.8 0 0 0-1.2.7z" />
            </svg>
          </span>
          <span className="hm-film-length mk-num" aria-hidden="true">
            {INTRO_VIDEO.lengthLabel}
          </span>
        </a>
      )}
    </div>
  );
}
