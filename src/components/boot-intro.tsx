"use client";

import { useEffect, useRef, useState } from "react";
import { playClick } from "@/lib/sound";

const SEEN_KEY = "pf_apex_particle_intro_v4";
const GLYPHS = ["@", "#", "8", "0", "G", "C", "L", "f", "t", "1", ";", ":", "."];

interface Particle {
  tx: number;
  ty: number;
  tz: number;
  sx: number;
  sy: number;
  sz: number;
  vx: number;
  vy: number;
  vz: number;
  glyphIdx: number;
  delay: number;
  phase: number;
}

export function BootIntro() {
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const skipTriggeredRef = useRef(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced && !window.sessionStorage.getItem(SEEN_KEY)) {
      setVisible(true);
    }

    const onReplay = () => {
      skipTriggeredRef.current = false;
      setFading(false);
      setVisible(true);
    };
    window.addEventListener("pf:replay-intro", onReplay);
    return () => window.removeEventListener("pf:replay-intro", onReplay);
  }, []);

  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = window.innerWidth;
    let h = window.innerHeight;

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // 1. Render ultra-bold "APEX" onto a scratch canvas and crop to exact pixel bounds
    const scratch = document.createElement("canvas");
    scratch.width = 1000;
    scratch.height = 420;
    const sctx = scratch.getContext("2d");

    const off = document.createElement("canvas");
    off.width = Math.max(320, Math.floor(w));
    off.height = Math.max(240, Math.floor(h));
    const octx = off.getContext("2d");

    const particles: Particle[] = [];

    if (sctx && octx) {
      sctx.fillStyle = "#000000";
      sctx.fillRect(0, 0, scratch.width, scratch.height);
      sctx.fillStyle = "#ffffff";
      sctx.textAlign = "center";
      sctx.textBaseline = "middle";
      sctx.font = '900 280px "Impact", "Arial Black", "Helvetica Neue", sans-serif';
      sctx.fillText("APEX", scratch.width * 0.5, scratch.height * 0.54);

      const sData = sctx.getImageData(0, 0, scratch.width, scratch.height).data;
      let minX = scratch.width;
      let minY = scratch.height;
      let maxX = 0;
      let maxY = 0;

      for (let sy = 0; sy < scratch.height; sy += 1) {
        for (let sx = 0; sx < scratch.width; sx += 1) {
          if ((sData[(sy * scratch.width + sx) * 4] ?? 0) > 64) {
            if (sx < minX) minX = sx;
            if (sx > maxX) maxX = sx;
            if (sy < minY) minY = sy;
            if (sy > maxY) maxY = sy;
          }
        }
      }

      const cropW = Math.max(1, maxX - minX + 1);
      const cropH = Math.max(1, maxY - minY + 1);

      // 2. Stretch exact pixel bounds 100% edge-to-edge: top border to bottom border, left border to right border
      octx.fillStyle = "#000000";
      octx.fillRect(0, 0, off.width, off.height);
      octx.drawImage(scratch, minX, minY, cropW, cropH, 0, 0, off.width, off.height);

      const img = octx.getImageData(0, 0, off.width, off.height).data;
      const step = Math.max(9, Math.floor(Math.min(w, h) / 74));

      for (let py = 0; py < off.height; py += step) {
        for (let px = 0; px < off.width; px += step) {
          const lum = img[(py * off.width + px) * 4] ?? 0;
          if (lum > 96) {
            const tx = px - w * 0.5;
            const ty = py - h * 0.5;
            const tz = (Math.random() - 0.5) * 28;
            const dist = Math.hypot(tx, ty) || 1;
            const dirX = tx / dist;
            const dirY = ty / dist;

            const spread = 560 + Math.random() * 840;
            const ang = Math.random() * Math.PI * 2;
            particles.push({
              tx,
              ty,
              tz,
              sx: tx + Math.cos(ang) * spread * 0.5,
              sy: ty + Math.sin(ang) * spread * 0.5,
              sz: -780 - Math.random() * 1100,
              vx: dirX * (300 + Math.random() * 760) + (Math.random() - 0.5) * 240,
              vy: dirY * (300 + Math.random() * 760) + (Math.random() - 0.5) * 240,
              vz: 420 + Math.random() * 1100,
              glyphIdx: Math.floor(Math.random() * 4),
              delay: (px / off.width) * 0.24 + Math.random() * 0.12,
              phase: Math.random() * Math.PI * 2,
            });
          }
        }
      }
    }

    const pointer = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / w - 0.5) * 2;
      pointer.y = (e.clientY / h - 0.5) * 2;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", resize);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        skipTriggeredRef.current = true;
      }
    };
    window.addEventListener("keydown", onKey);

    let rafId = 0;
    const startTime = performance.now();
    let disperseStart = 1.9;
    const focal = 960;

    const easeOutExpo = (t: number) =>
      t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);

    const tick = (now: number) => {
      const t = (now - startTime) * 0.001;
      if (skipTriggeredRef.current && t < disperseStart) {
        disperseStart = t;
      }

      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, w, h);

      const yaw = Math.sin(t * 1.1) * 0.075 + pointer.x * 0.11;
      const pitch = Math.cos(t * 0.85) * 0.04 - pointer.y * 0.07;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);

      const dispersing = t >= disperseStart;
      const dtDisp = dispersing ? t - disperseStart : 0;

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const baseFontSize = Math.max(10, Math.min(15, Math.floor(Math.min(w, h) / 56)));

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        if (!p) continue;

        let x = p.tx;
        let y = p.ty;
        let z = p.tz;
        let alpha = 1;
        let gIdx = p.glyphIdx;

        if (!dispersing) {
          const localT = Math.max(0, Math.min(1, (t - p.delay) / 0.78));
          const k = easeOutExpo(localT);
          x = p.sx + (p.tx - p.sx) * k;
          y = p.sy + (p.ty - p.sy) * k;
          z = p.sz + (p.tz - p.sz) * k + Math.sin(t * 3.4 + p.phase) * 12 * k;
          alpha = Math.min(1, localT * 1.5);

          const wave = Math.sin((p.tx / w) * 6.5 - t * 6.2);
          gIdx = wave > 0.7 ? 0 : (p.glyphIdx + Math.floor(t * 6 + p.phase)) % 5;
        } else {
          const swirl = dtDisp * 1.5;
          const easeD = dtDisp * dtDisp * 1.7 + dtDisp * 0.48;
          x = p.tx + p.vx * easeD + Math.sin(swirl + p.phase) * 34 * dtDisp;
          y = p.ty + p.vy * easeD + Math.cos(swirl + p.phase) * 34 * dtDisp;
          z = p.tz + p.vz * easeD;
          alpha = Math.max(0, 1 - dtDisp / 0.9);
          gIdx = Math.min(
            GLYPHS.length - 1,
            p.glyphIdx + Math.floor(dtDisp * 12),
          );
        }

        if (alpha <= 0.02) continue;

        const rx = x * cosY - z * sinY;
        const rz1 = x * sinY + z * cosY;
        const ry = y * cosP - rz1 * sinP;
        const rz = y * sinP + rz1 * cosP;

        const depth = focal - rz;
        if (depth <= 40) continue;

        const scale = focal / depth;
        const sx = w * 0.5 + rx * scale;
        const sy = h * 0.5 + ry * scale;

        if (sx < -40 || sx > w + 40 || sy < -40 || sy > h + 40) continue;

        const fontSize = Math.max(8, Math.min(30, baseFontSize * scale));
        const depthFade = Math.max(0.35, Math.min(1, scale * 0.96));

        ctx.font = `700 ${fontSize.toFixed(0)}px "IBM Plex Mono", monospace`;
        ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * depthFade).toFixed(3)})`;
        ctx.fillText(GLYPHS[gIdx] ?? "@", sx, sy);
      }

      if (dispersing && dtDisp > 0.52) {
        setFading(true);
      }

      if (dispersing && dtDisp >= 1.0) {
        window.sessionStorage.setItem(SEEN_KEY, "1");
        setVisible(false);
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onKey);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      className="pf-boot-apex"
      data-leaving={String(fading)}
      role="dialog"
      aria-label="APEX Intro"
      onClick={() => {
        playClick();
        skipTriggeredRef.current = true;
      }}
    >
      <canvas ref={canvasRef} className="pf-boot-apex-canvas" />
    </div>
  );
}
