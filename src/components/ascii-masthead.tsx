"use client";

import { useEffect, useRef } from "react";

const GLYPHS = ["@", "#", "8", "0", "G", "C", "L", "f", "t", "1", ";", ":", "."];
const DEFAULT_REFERENCE_TEXT = "SHRIDHAR H RAIKAR";

interface GlyphParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  glyphIdx: number;
  threshold: number;
  phase: number;
}

interface GlyphBox {
  canvas: HTMLCanvasElement;
  minX: number;
  minY: number;
  cropW: number;
  cropH: number;
  isPunct: boolean;
}

interface AsciiMastheadProps {
  text: string;
  /** Canonical reference string whose glyph scale & boldness is shared across all mastheads */
  referenceText?: string;
  /** 0 = dense bold ASCII particles, 1 = dispersed & barely visible */
  dissolve?: number;
  /** Height in px (desktop) */
  height?: number;
  /** Base inter-letter tracking ratio for the reference string */
  tracking?: number;
  className?: string;
}

function measureGlyphBox(
  ch: string,
  fontSpec: string,
): GlyphBox | null {
  const size = 340;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#ffffff";
  ctx.font = fontSpec;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(ch, size * 0.5, size * 0.52);

  const data = ctx.getImageData(0, 0, size, size).data;
  let minX = size;
  let maxX = 0;
  let minY = size;
  let maxY = 0;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if ((data[(y * size + x) * 4] ?? 0) > 64) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) return null;

  return {
    canvas: c,
    minX,
    minY,
    cropW: maxX - minX + 1,
    cropH: maxY - minY + 1,
    isPunct: ch === "'" || ch === "." || ch === "," || ch === "’",
  };
}

/**
 * Full-width DRUK / APEX-proportioned bold ASCII-particle display masthead.
 * - Locks identical glyph width, height, and stroke boldness across all headings
 *   via a shared canonical reference string ("SHRIDHAR H RAIKAR").
 * - Normalizes every letter's vertical cap-box individually so curved letters
 *   like 'S' never overshoot or appear taller than 'H', 'R', 'I', 'A', etc.
 * - Justifies shorter headings ("ARCHIVE", "LET'S TALK") edge-to-edge by
 *   expanding inter-letter spacing rather than stretching glyph thickness.
 */
export function AsciiMasthead({
  text,
  referenceText = DEFAULT_REFERENCE_TEXT,
  dissolve = 0,
  height = 168,
  tracking = 0.085,
  className = "",
}: AsciiMastheadProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dissolveRef = useRef<number>(dissolve);

  useEffect(() => {
    dissolveRef.current = Math.max(0, Math.min(1, dissolve));
  }, [dissolve]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = Math.max(320, wrap.clientWidth);
    let h = Math.max(110, wrap.clientHeight || height);
    let particles: GlyphParticle[] = [];
    let pointer = { x: -9999, y: -9999 };
    let rafId = 0;

    const sampleParticles = () => {
      w = Math.max(320, wrap.clientWidth);
      h = Math.max(110, wrap.clientHeight || height);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const fontSize = 240;
      const fontSpec = `900 ${fontSize}px "Impact", "Arial Black", "Helvetica Neue", sans-serif`;

      const cache = new Map<string, GlyphBox | null>();
      const getGlyph = (ch: string): GlyphBox | null => {
        if (!cache.has(ch)) {
          cache.set(ch, measureGlyphBox(ch, fontSpec));
        }
        return cache.get(ch) ?? null;
      };

      const padX = Math.max(10, Math.floor(w * 0.012));
      const padY = Math.max(6, Math.floor(h * 0.05));
      const drawW = Math.max(200, w - padX * 2);
      const drawH = Math.max(60, h - padY * 2);

      // Reference flat cap height ("H") so punctuation (' . ,) scales accurately
      const refH = getGlyph("H");
      const refMinY = refH ? refH.minY : 40;
      const refCapH = refH ? refH.cropH : 180;

      // 1. Compute canonical horizontal glyph scale from referenceText
      //    so SHRIDHAR H RAIKAR, ARCHIVE, and LET'S TALK share IDENTICAL
      //    glyph width & stroke boldness.
      const refChars = Array.from(referenceText.toUpperCase());
      const baseGap = fontSize * tracking;
      const baseSpace = fontSize * 0.34;
      let refNaturalW = 0;
      for (let i = 0; i < refChars.length; i += 1) {
        const ch = refChars[i] ?? "";
        if (ch === " ") {
          refNaturalW += baseSpace;
        } else {
          const g = getGlyph(ch);
          refNaturalW += g ? g.cropW : fontSize * 0.5;
        }
        if (i < refChars.length - 1) {
          refNaturalW += baseGap;
        }
      }

      // Parse target text into non-space tokens + inter-token weights
      const rawChars = Array.from(text.toUpperCase());
      const tokens: { ch: string; box: GlyphBox; gapWeightAfter: number }[] = [];
      let pendingSpace = false;

      for (const ch of rawChars) {
        if (ch === " ") {
          pendingSpace = true;
          continue;
        }
        const box = getGlyph(ch);
        if (!box) continue;
        if (tokens.length > 0) {
          const prev = tokens[tokens.length - 1];
          if (prev) {
            prev.gapWeightAfter = pendingSpace ? 2.25 : 1.0;
          }
        }
        pendingSpace = false;
        tokens.push({ ch, box, gapWeightAfter: 0 });
      }

      if (tokens.length === 0) {
        particles = [];
        return;
      }

      // Canonical glyph scaleX from referenceText; clamp down only if target text
      // happens to be longer than referenceText so it never clips.
      let scaleX = drawW / Math.max(1, refNaturalW);
      const totalGlyphNaturalW = tokens.reduce((sum, t) => sum + t.box.cropW, 0);
      const minRequiredGap =
        tokens.reduce((sum, t) => sum + t.gapWeightAfter, 0) * (baseGap * 0.65);
      if ((totalGlyphNaturalW + minRequiredGap) * scaleX > drawW) {
        scaleX = drawW / Math.max(1, totalGlyphNaturalW + minRequiredGap);
      }

      // 2. Justify edge-to-edge by distributing remaining width BETWEEN letters
      const totalRenderedGlyphW = totalGlyphNaturalW * scaleX;
      const remainingW = Math.max(0, drawW - totalRenderedGlyphW);
      const totalWeight = tokens.reduce((sum, t) => sum + t.gapWeightAfter, 0);

      const off = document.createElement("canvas");
      off.width = Math.floor(w);
      off.height = Math.floor(h);
      const octx = off.getContext("2d");
      if (!octx) return;

      octx.fillStyle = "#000000";
      octx.fillRect(0, 0, off.width, off.height);

      let cursorX = padX;
      for (let i = 0; i < tokens.length; i += 1) {
        const tok = tokens[i];
        if (!tok) continue;
        const { box } = tok;
        const gw = box.cropW * scaleX;

        if (box.isPunct) {
          const punctH = Math.max(14, (box.cropH / refCapH) * drawH);
          const punctY = padY + ((box.minY - refMinY) / refCapH) * drawH;
          octx.drawImage(
            box.canvas,
            box.minX,
            box.minY,
            box.cropW,
            box.cropH,
            cursorX,
            punctY,
            gw,
            punctH,
          );
        } else {
          // Exact per-glyph vertical normalization: S, C, O, H, R, A, E all
          // share the EXACT same top (padY) and bottom (padY + drawH) bounds.
          octx.drawImage(
            box.canvas,
            box.minX,
            box.minY,
            box.cropW,
            box.cropH,
            cursorX,
            padY,
            gw,
            drawH,
          );
        }

        const slotGap =
          totalWeight > 0 ? remainingW * (tok.gapWeightAfter / totalWeight) : 0;
        cursorX += gw + slotGap;
      }

      // 3. Sample onto a uniform ASCII particle grid aligned cleanly to padY
      const img = octx.getImageData(0, 0, off.width, off.height).data;
      const step = Math.max(6, Math.min(7, Math.floor(h / 24)));
      const next: GlyphParticle[] = [];

      let seed = text.length * 1337 + 77;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      const startY = Math.max(0, padY + Math.floor(step * 0.4));
      const endY = Math.min(off.height, padY + drawH + 1);

      for (let py = startY; py < endY; py += step) {
        for (let px = padX; px < off.width - padX + 1; px += step) {
          const lum = img[(py * off.width + px) * 4] ?? 0;
          if (lum > 76) {
            const ang = rand() * Math.PI * 2;
            const spd = 34 + rand() * 165;
            next.push({
              x: px,
              y: py,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - (28 + rand() * 65),
              glyphIdx: Math.floor(rand() * 4),
              threshold: rand(),
              phase: rand() * Math.PI * 2,
            });
          }
        }
      }
      particles = next;
    };

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onLeave = () => {
      pointer = { x: -9999, y: -9999 };
    };

    sampleParticles();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => sampleParticles());
    }

    window.addEventListener("resize", sampleParticles);
    wrap.addEventListener("pointermove", onMove, { passive: true });
    wrap.addEventListener("pointerleave", onLeave);

    const tick = (now: number) => {
      const t = now * 0.001;
      const d = dissolveRef.current;

      ctx.clearRect(0, 0, w, h);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const glyphSize = Math.max(8, Math.min(11, Math.floor(h / 16)));
      ctx.font = `700 ${glyphSize}px "IBM Plex Mono", monospace`;

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        if (!p) continue;

        const startAt = p.threshold * 0.48;
        const dropProgress =
          d <= 0.005 ? 0 : Math.max(0, (d - startAt) / Math.max(0.01, 1 - startAt));

        let px = p.x;
        let py = p.y;
        let alpha = 0.96;

        if (dropProgress > 0) {
          const scatter = Math.pow(dropProgress, 1.18) * 1.95;
          px += p.vx * scatter;
          py += p.vy * scatter;
          alpha = Math.max(0, (1 - dropProgress * 1.12) * 0.92);
        } else if (!reduced) {
          px += Math.sin(t * 1.7 + p.phase) * (0.4 + d * 1.8);
          py += Math.cos(t * 1.4 + p.phase) * (0.4 + d * 1.8);
        }

        const dx = px - pointer.x;
        const dy = py - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 76 && dist > 0.1) {
          const push = (1 - dist / 76) * 15;
          px += (dx / dist) * push;
          py += (dy / dist) * push;
        }

        if (alpha <= 0.02) continue;

        const wave = Math.sin(p.x * 0.015 - t * 2.8 + p.phase);
        const gIdx = reduced
          ? p.glyphIdx
          : Math.min(
              GLYPHS.length - 1,
              Math.max(
                0,
                p.glyphIdx +
                  Math.floor(d * 6) +
                  (wave > 0.76 ? -1 : wave < -0.76 ? 2 : 0),
              ),
            );

        ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
        ctx.fillText(GLYPHS[gIdx] ?? "@", px, py);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", sampleParticles);
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
    };
  }, [text, referenceText, height, tracking]);

  return (
    <div
      ref={wrapRef}
      className={`pf-ascii-masthead ${className}`.trim()}
      style={{ height }}
    >
      <canvas ref={canvasRef} className="pf-ascii-masthead-canvas" aria-hidden="true" />
      <span className="pf-sr-only">{text}</span>
    </div>
  );
}
