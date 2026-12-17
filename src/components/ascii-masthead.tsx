"use client";

import { useEffect, useRef } from "react";

const GLYPHS = ["@", "#", "8", "0", "G", "C", "L", "f", "t", "1", ";", ":", "."];

interface GlyphParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  glyphIdx: number;
  threshold: number;
  phase: number;
}

interface AsciiMastheadProps {
  text: string;
  /** 0 = crisp intact ASCII particles, 1 = dispersed & barely visible */
  dissolve?: number;
  /** Height in px (desktop) */
  height?: number;
  /** Letter spacing multiplier relative to font size */
  tracking?: number;
  className?: string;
}

/**
 * Live ASCII-particle display masthead.
 * Renders tall, airy, generously spaced non-bold lettering made of luminous ASCII
 * particles (never a solid heavy white block). Supports scroll-driven particle
 * dispersion & dimming via `dissolve` (0..1) and subtle cursor-reactive shimmer.
 */
export function AsciiMasthead({
  text,
  dissolve = 0,
  height = 148,
  tracking = 0.14,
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
    let h = Math.max(76, wrap.clientHeight || height);
    let particles: GlyphParticle[] = [];
    let pointer = { x: -9999, y: -9999 };
    let rafId = 0;

    const sampleParticles = () => {
      w = Math.max(320, wrap.clientWidth);
      h = Math.max(76, wrap.clientHeight || height);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Render spaced, refined, non-bold lettering onto an offscreen canvas
      const scratch = document.createElement("canvas");
      scratch.width = 2400;
      scratch.height = 360;
      const sctx = scratch.getContext("2d");
      if (!sctx) return;

      const fontSize = 210;
      sctx.fillStyle = "#000000";
      sctx.fillRect(0, 0, scratch.width, scratch.height);
      sctx.fillStyle = "#ffffff";
      sctx.textBaseline = "middle";
      sctx.textAlign = "left";
      sctx.font = `400 ${fontSize}px "Space Grotesk", "Helvetica Neue", sans-serif`;

      const chars = Array.from(text.toUpperCase());
      const gap = fontSize * tracking;
      const widths = chars.map((ch) => sctx.measureText(ch).width);
      const totalWidth =
        widths.reduce((a, b) => a + b, 0) + gap * Math.max(0, chars.length - 1);

      let cursorX = (scratch.width - totalWidth) * 0.5;
      for (let i = 0; i < chars.length; i += 1) {
        const ch = chars[i] ?? "";
        sctx.fillText(ch, cursorX, scratch.height * 0.52);
        cursorX += (widths[i] ?? 0) + gap;
      }

      const sData = sctx.getImageData(0, 0, scratch.width, scratch.height).data;
      let minX = scratch.width;
      let maxX = 0;
      let minY = scratch.height;
      let maxY = 0;
      for (let sy = 0; sy < scratch.height; sy += 2) {
        for (let sx = 0; sx < scratch.width; sx += 2) {
          if ((sData[(sy * scratch.width + sx) * 4] ?? 0) > 64) {
            if (sx < minX) minX = sx;
            if (sx > maxX) maxX = sx;
            if (sy < minY) minY = sy;
            if (sy > maxY) maxY = sy;
          }
        }
      }

      const cropW = Math.max(1, maxX - minX + 2);
      const cropH = Math.max(1, maxY - minY + 2);

      // Fit cleanly inside the banner while preserving crisp, non-bloated letter proportions
      const padX = Math.max(18, w * 0.025);
      const padY = Math.max(8, h * 0.1);
      const availW = w - padX * 2;
      const availH = h - padY * 2;

      // Keep consistent slender aspect ratio across short ("ARCHIVE") & long ("SHRIDHAR H RAIKAR") titles
      const naturalScale = Math.min(availW / cropW, availH / cropH);
      const drawW = Math.min(availW, cropW * naturalScale * 1.15);
      const drawH = Math.min(availH, cropH * naturalScale * 1.12);
      const offsetX = (w - drawW) * 0.5;
      const offsetY = (h - drawH) * 0.5;

      const off = document.createElement("canvas");
      off.width = Math.floor(w);
      off.height = Math.floor(h);
      const octx = off.getContext("2d");
      if (!octx) return;

      octx.fillStyle = "#000000";
      octx.fillRect(0, 0, off.width, off.height);
      octx.drawImage(
        scratch,
        minX,
        minY,
        cropW,
        cropH,
        offsetX,
        offsetY,
        drawW,
        drawH,
      );

      const img = octx.getImageData(0, 0, off.width, off.height).data;
      const step = Math.max(6, Math.min(9, Math.floor(h / 18)));
      const next: GlyphParticle[] = [];

      // Deterministic pseudo-random for clean consistent scatter
      let seed = text.length * 1337 + 42;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      for (let py = 0; py < off.height; py += step) {
        for (let px = 0; px < off.width; px += step) {
          const lum = img[(py * off.width + px) * 4] ?? 0;
          if (lum > 78) {
            const ang = rand() * Math.PI * 2;
            const spd = 28 + rand() * 140;
            next.push({
              x: px,
              y: py,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - (24 + rand() * 55),
              glyphIdx: Math.floor(rand() * 5),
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

      const glyphSize = Math.max(7, Math.min(10, Math.floor(h / 15)));
      ctx.font = `500 ${glyphSize}px "IBM Plex Mono", monospace`;

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        if (!p) continue;

        // Progressive particle drop-off on scroll: up to 78% of particles peel off & fade away,
        // leaving a sparse, barely-visible ghostly trace when scrolled down.
        const dropProgress =
          d <= 0.01 ? 0 : Math.max(0, (d - p.threshold * 0.62) / 0.38);
        const isLost = p.threshold < d * 0.78;

        let px = p.x;
        let py = p.y;
        let alpha = 0.88 - d * 0.74; // dims down to ~0.14 when scrolled

        if (isLost) {
          const scatter = Math.min(1.5, dropProgress);
          px += p.vx * scatter;
          py += p.vy * scatter;
          alpha = Math.max(0, (1 - scatter * 1.15) * 0.65);
        } else if (!reduced) {
          // Subtle living drift
          px += Math.sin(t * 1.6 + p.phase) * (0.5 + d * 2.5);
          py += Math.cos(t * 1.3 + p.phase) * (0.5 + d * 2.5);
        }

        // Cursor repulsion ripple
        const dx = px - pointer.x;
        const dy = py - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 72 && dist > 0.1) {
          const push = (1 - dist / 72) * 14;
          px += (dx / dist) * push;
          py += (dy / dist) * push;
        }

        if (alpha <= 0.02) continue;

        // Subtle shimmer wave across glyphs
        const wave = Math.sin(p.x * 0.018 - t * 2.6 + p.phase);
        const gIdx = reduced
          ? p.glyphIdx
          : Math.min(
              GLYPHS.length - 1,
              Math.max(
                0,
                p.glyphIdx +
                  Math.floor(d * 6) +
                  (wave > 0.78 ? -1 : wave < -0.78 ? 2 : 0),
              ),
            );

        ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
        ctx.fillText(GLYPHS[gIdx] ?? "#", px, py);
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
  }, [text, height, tracking]);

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
