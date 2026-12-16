"use client";

import { useRef, useState } from "react";
import { playHoverTick } from "@/lib/sound";

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+-_#*";

export function ScrambleText({ text }: { text: string }) {
  const [display, setDisplay] = useState(text);
  const frameRef = useRef<number | null>(null);

  const trigger = () => {
    playHoverTick();
    if (frameRef.current) window.cancelAnimationFrame(frameRef.current);

    let iteration = 0;
    const step = () => {
      setDisplay(
        text
          .split("")
          .map((char, idx) => {
            if (char === " ") return " ";
            if (idx < iteration) return text[idx] ?? char;
            return CHARS[Math.floor(Math.random() * CHARS.length)] ?? char;
          })
          .join(""),
      );
      iteration += 0.45;
      if (iteration < text.length) {
        frameRef.current = window.requestAnimationFrame(step);
      } else {
        setDisplay(text);
      }
    };

    frameRef.current = window.requestAnimationFrame(step);
  };

  return <span onMouseEnter={trigger}>{display}</span>;
}
