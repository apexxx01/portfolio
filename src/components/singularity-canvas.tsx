"use client";

import { useEffect, useRef } from "react";

const GLYPHS = " .:-=+*#%@";

export function SingularityCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    let width = 0;
    let height = 0;
    let mouseX = -9999;
    let mouseY = -9999;
    let targetMx = -9999;
    let targetMy = -9999;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onMove = (e: PointerEvent) => {
      targetMx = e.clientX;
      targetMy = e.clientY;
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });

    let t = 0;
    const cellW = 18;
    const cellH = 22;

    const render = () => {
      t += reducedMotion ? 0.002 : 0.016;
      mouseX += (targetMx - mouseX) * 0.14;
      mouseY += (targetMy - mouseY) * 0.14;

      ctx.clearRect(0, 0, width, height);
      ctx.font = '12px ui-monospace, "JetBrains Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const cols = Math.ceil(width / cellW);
      const rows = Math.ceil(height / cellH);
      const cx = width * 0.5;
      const cy = height * 0.48;

      for (let r = 0; r < rows; r += 1) {
        const y = r * cellH + cellH * 0.5;
        for (let c = 0; c < cols; c += 1) {
          const x = c * cellW + cellW * 0.5;

          const nx = (x - cx) / Math.min(width, height);
          const ny = (y - cy) / Math.min(width, height);
          const dist = Math.hypot(nx, ny);
          const angle = Math.atan2(ny, nx);

          // Spiral interference wave + rotating 3-lobe torus knot harmonic
          const spiral = Math.sin(dist * 14 - t * 2.1 + angle * 3);
          const lattice = Math.cos(nx * 9 + t * 0.8) * Math.sin(ny * 9 - t * 0.7);

          // Cursor gravitational warp
          const mdx = x - mouseX;
          const mdy = y - mouseY;
          const mDist = Math.hypot(mdx, mdy);
          const cursorWave = mDist < 220 ? Math.exp(-mDist / 110) * 1.45 : 0;

          const energy = (spiral * 0.5 + lattice * 0.35 + 0.5) * Math.exp(-dist * 0.85) + cursorWave;

          if (energy < 0.22) continue;

          const idx = Math.min(
            GLYPHS.length - 1,
            Math.max(0, Math.floor(energy * (GLYPHS.length - 1))),
          );
          const ch = GLYPHS[idx];
          if (!ch || ch === " ") continue;

          if (cursorWave > 0.35) {
            ctx.fillStyle = `rgba(200, 255, 0, ${Math.min(0.85, energy * 0.7)})`;
          } else if (energy > 0.78) {
            ctx.fillStyle = `rgba(0, 240, 255, ${Math.min(0.55, energy * 0.42)})`;
          } else {
            ctx.fillStyle = `rgba(148, 163, 194, ${Math.min(0.32, energy * 0.28)})`;
          }

          ctx.fillText(ch, x, y);
        }
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return <canvas ref={canvasRef} className="pf-singularity-canvas" aria-hidden="true" />;
}
