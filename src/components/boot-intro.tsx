"use client";

import { useEffect, useState } from "react";
import { playClick } from "@/lib/sound";

const SEEN_KEY = "pf_boot_seen_v1";

function renderAsciiTorusFrame(a: number, b: number): string {
  const width = 56;
  const height = 22;
  const output = new Array<string>(width * height).fill(" ");
  const zbuf = new Array<number>(width * height).fill(0);
  const shades = ".,-~:;=!*#$@";

  for (let j = 0; j < 6.28; j += 0.1) {
    for (let i = 0; i < 6.28; i += 0.04) {
      const c = Math.sin(i);
      const d = Math.cos(j);
      const e = Math.sin(a);
      const f = Math.sin(j);
      const g = Math.cos(a);
      const h = d + 2;
      const D = 1 / (c * h * e + f * g + 5);
      const l = Math.cos(i);
      const m = Math.cos(b);
      const n = Math.sin(b);
      const t = c * h * g - f * e;

      const x = Math.floor(width / 2 + 24 * D * (l * h * m - t * n));
      const y = Math.floor(height / 2 + 12 * D * (l * h * n + t * m));
      const o = x + width * y;
      const N = Math.floor(
        8 * ((f * e - c * d * g) * m - c * d * e - f * g - l * d * n),
      );

      if (y >= 0 && y < height && x >= 0 && x < width && D > (zbuf[o] ?? 0)) {
        zbuf[o] = D;
        output[o] = shades[Math.max(0, Math.min(shades.length - 1, N))] ?? ".";
      }
    }
  }

  let frame = "";
  for (let row = 0; row < height; row += 1) {
    frame += output.slice(row * width, (row + 1) * width).join("") + "\n";
  }
  return frame;
}

export function BootIntro() {
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [progress, setProgress] = useState(0);
  const [ascii, setAscii] = useState("");

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced && !window.sessionStorage.getItem(SEEN_KEY)) {
      setVisible(true);
    }

    const onReplay = () => {
      setProgress(0);
      setLeaving(false);
      setVisible(true);
    };
    window.addEventListener("pf:replay-intro", onReplay);
    return () => window.removeEventListener("pf:replay-intro", onReplay);
  }, []);

  useEffect(() => {
    if (!visible) return;
    let a = 0.6;
    let b = 0.3;
    let p = 0;

    const timer = window.setInterval(() => {
      a += 0.12;
      b += 0.08;
      p = Math.min(100, p + 5);
      setAscii(renderAsciiTorusFrame(a, b));
      setProgress(p);

      if (p >= 100) {
        window.clearInterval(timer);
        window.sessionStorage.setItem(SEEN_KEY, "1");
        setLeaving(true);
        window.setTimeout(() => setVisible(false), 850);
      }
    }, 55);

    return () => window.clearInterval(timer);
  }, [visible]);

  if (!visible) return null;

  const skip = () => {
    playClick();
    window.sessionStorage.setItem(SEEN_KEY, "1");
    setLeaving(true);
    window.setTimeout(() => setVisible(false), 450);
  };

  return (
    <div
      className="pf-boot-curtain"
      data-leaving={String(leaving)}
      role="dialog"
      aria-label="Portfolio Boot Sequence"
    >
      <pre className="pf-boot-ascii" aria-hidden="true">
        {ascii}
      </pre>
      <div className="pf-boot-status">
        <span>APEX // SHRIDHAR RAIKAR</span>
        <span>{progress}%</span>
      </div>
      <div className="pf-boot-bar-track">
        <div className="pf-boot-bar-fill" style={{ width: `${progress}%` }} />
      </div>
      <button type="button" className="pf-hud-btn" onClick={skip}>
        [SKIP INTRO]
      </button>
    </div>
  );
}
