"use client";

import { useEffect, useRef, useState } from "react";
import { playClick } from "@/lib/sound";

const SEEN_KEY = "pf_apex_particle_intro_v3";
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

    // Sample a monumental, edge-to-edge condensed "APEX" spanning the full screen
    const off = document.createElement("canvas");
    off.width = Math.max(320, Math.floor(w));
    off.height = Math.max(240, Math.floor(h));
    const octx = off.getContext("2d");

    const particles: Particle[] = [];

    if (octx) {
      octx.fillStyle = "#000000";
      octx.fillRect(0, 0, off.width, off.height);
      octx.fillStyle = "#ffffff";
      octx.textAlign = "center";
      octx.textBaseline = "middle";

      // Stretch vertically & fill horizontally like an ultra-condensed edge-to-edge poster
      const baseSize = 200;
      octx.font = `900 ${baseSize}px "Syne", "Impact", "Arial Black", sans-serif`;
      const measured = octx.measureText("APEX").width || 520;
      const scaleX = (off.width * 0.94) / measured;
      const scaleY = (off.height * 0.84) / (baseSize * 0.72);

      octx.save();
      octx.translate(off.width * 0.5, off.height * 0.52);
      octx.scale(scaleX, scaleY);
      octx.fillText("APEX", 0, 0);
      octx.restore();

      const img = octx.getImageData(0, 0, off.width, off.height).data;
      const step = Math.max(10, Math.floor(Math.min(w, h) / 68));

      for (let py = 0; py < off.height; py += step) {
        for (let px = 0; px < off.width; px += step) {
          const alphaIdx = (py * off.width + px) * 4;
          const lum = img[alphaIdx] ?? 0;
          if (lum > 110) {
            const tx = px - w * 0.5;
            const ty = py - h * 0.5;
            const tz = (Math.random() - 0.5) * 42;
            const dist = Math.hypot(tx, ty) || 1;
            const dirX = tx / dist;
            const dirY = ty / dist;

            // Spawn scattered deep in 3D space
            const spread = 600 + Math.random() * 900;
            const ang = Math.random() * Math.PI * 2;
            particles.push({
              tx,
              ty,
              tz,
              sx: tx + Math.cos(ang) * spread * 0.55,
              sy: ty + Math.sin(ang) * spread * 0.55,
              sz: -750 - Math.random() * 1100,
              vx: dirX * (260 + Math.random() * 680) + (Math.random() - 0.5) * 260,
              vy: dirY * (260 + Math.random() * 680) + (Math.random() - 0.5) * 260,
              vz: 380 + Math.random() * 1050,
              glyphIdx: Math.floor(Math.random() * 5),
              delay: ((px / off.width) * 0.28 + Math.random() * 0.14),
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
    let disperseStart = 1.95; // seconds
    const focal = 920;

    const easeOutExpo = (t: number) =>
      t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);

    const tick = (now: number) => {
      const t = (now - startTime) * 0.001;
      if (skipTriggeredRef.current && t < disperseStart) {
        disperseStart = t;
      }

      ctx.fillStyle = "#050507";
      ctx.fillRect(0, 0, w, h);

      // Smooth 3D camera sway around APEX
      const yaw = Math.sin(t * 1.15) * 0.14 + pointer.x * 0.16;
      const pitch = Math.cos(t * 0.9) * 0.07 - pointer.y * 0.1;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);

      const dispersing = t >= disperseStart;
      const dtDisp = dispersing ? t - disperseStart : 0;

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const baseFontSize = Math.max(9, Math.min(14, Math.floor(Math.min(w, h) / 62)));

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        if (!p) continue;

        let x = p.tx;
        let y = p.ty;
        let z = p.tz;
        let alpha = 1;
        let gIdx = p.glyphIdx;

        if (!dispersing) {
          const localT = Math.max(0, Math.min(1, (t - p.delay) / 0.85));
          const k = easeOutExpo(localT);
          x = p.sx + (p.tx - p.sx) * k;
          y = p.sy + (p.ty - p.sy) * k;
          z = p.sz + (p.tz - p.sz) * k + Math.sin(t * 3.2 + p.phase) * 14 * k;
          alpha = Math.min(1, localT * 1.4);

          // Live shimmer wave across APEX during hold
          const wave = Math.sin((p.tx / w) * 7.0 - t * 6.5);
          if (wave > 0.72) {
            gIdx = 0;
          } else {
            gIdx = (p.glyphIdx + Math.floor(t * 6 + p.phase)) % 6;
          }
        } else {
          // 3D outward particle dispersion + vortex swirl
          const swirl = dtDisp * 1.4;
          const easeD = dtDisp * dtDisp * 1.65 + dtDisp * 0.45;
          x = p.tx + p.vx * easeD + Math.sin(swirl + p.phase) * 32 * dtDisp;
          y = p.ty + p.vy * easeD + Math.cos(swirl + p.phase) * 32 * dtDisp;
          z = p.tz + p.vz * easeD;
          alpha = Math.max(0, 1 - dtDisp / 0.92);
          gIdx = Math.min(
            GLYPHS.length - 1,
            p.glyphIdx + Math.floor(dtDisp * 11),
          );
        }

        if (alpha <= 0.02) continue;

        // 3D Rotation (Yaw + Pitch)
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

        const fontSize = Math.max(7, Math.min(28, baseFontSize * scale));
        const depthFade = Math.max(0.25, Math.min(1, scale * 0.92));

        ctx.font = `600 ${fontSize.toFixed(0)}px "IBM Plex Mono", monospace`;
        ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * depthFade).toFixed(3)})`;
        ctx.fillText(GLYPHS[gIdx] ?? "@", sx, sy);
      }

      if (dispersing && dtDisp > 0.55) {
        setFading(true);
      }

      if (dispersing && dtDisp >= 1.05) {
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

  const triggerSkip = () => {
    playClick();
    skipTriggeredRef.current = true;
  };

  return (
    <div
      className="pf-boot-apex"
      data-leaving={String(fading)}
      role="dialog"
      aria-label="APEX Intro"
      onClick={triggerSkip}
    >
      <canvas ref={canvasRef} className="pf-boot-apex-canvas" />
      <div className="pf-boot-apex-footer">
        <span>SHRIDHAR H RAIKAR · BANGALORE</span>
        <span>CLICK OR PRESS ESC TO SKIP</span>
      </div>
    </div>
  );
}
