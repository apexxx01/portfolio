"use client";

import { useEffect, useState } from "react";

interface AsciiTitleProps {
  text: string;
  sublabel?: string;
  className?: string;
  as?: "h1" | "h2" | "h3";
}

const ASCII_GLYPHS = "░▒▓█▀▄▌▐/\\|:;=+*#01";

/**
 * Kinetic ASCII-decoded display typography:
 * Sweeps from dense monochrome ASCII block/halftone noise into crisp razor-sharp type
 * on mount and re-ripples on hover.
 */
export function AsciiTitle({
  text,
  sublabel,
  className = "pf-ascii-heading",
  as: Tag = "h2",
}: AsciiTitleProps) {
  const [display, setDisplay] = useState(text);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setDisplay(text);
      return;
    }

    let frame = 0;
    const totalFrames = Math.max(18, text.length * 2 + 8);
    let rafId = 0;

    const step = () => {
      frame += 1;
      const revealed = Math.floor((frame / totalFrames) * text.length);
      let out = "";
      for (let i = 0; i < text.length; i += 1) {
        const ch = text[i] ?? "";
        if (ch === " ") {
          out += " ";
        } else if (i < revealed) {
          out += ch;
        } else {
          const g = ASCII_GLYPHS[(frame * 3 + i * 5) % ASCII_GLYPHS.length] ?? "▒";
          out += g;
        }
      }
      setDisplay(out);
      if (frame < totalFrames) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setDisplay(text);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [text, tick]);

  return (
    <Tag
      className={className}
      onMouseEnter={() => setTick((t) => t + 1)}
      data-ascii-title="true"
    >
      <span className="pf-ascii-brackets" aria-hidden="true">
        ▛
      </span>
      <span>{display}</span>
      {sublabel ? (
        <span className="pf-ascii-sublabel">{sublabel}</span>
      ) : null}
      <span className="pf-ascii-brackets" aria-hidden="true">
        ▟
      </span>
    </Tag>
  );
}
