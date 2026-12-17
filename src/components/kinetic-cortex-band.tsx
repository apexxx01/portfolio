"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { PublicProject } from "@/lib/data/projects";
import type { LinkHealthSummary } from "@/lib/data/status";

interface KineticCortexBandProps {
  projects: PublicProject[];
  health: LinkHealthSummary;
}

const ASCII_CHARS = " .,:;i1tfLCG08@#";

/**
 * Replaces static text telemetry with a living, scroll-reactive 60fps ASCII 3D Torus-Knot
 * / Neural Interference Field + dual counter-scrolling scroll-linked velocity ribbons.
 */
export function KineticCortexBand({ projects, health }: KineticCortexBandProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ribbonTopRef = useRef<HTMLDivElement | null>(null);
  const ribbonBotRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5 });
  const scrollVelRef = useRef(0);
  const [livePhase, setLivePhase] = useState("000.0");

  const ribbonTokens = useMemo(() => {
    const items = projects.map(
      (p, i) =>
        `${String(i + 1).padStart(2, "0")}·${p.title.toUpperCase()}${p.hackathon ? ` [${p.hackathon.toUpperCase()}]` : ""}`,
    );
    return [...items, ...items, ...items];
  }, [projects]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lastScrollY = window.scrollY;
    let rafId = 0;
    let t = 0;
    let hudTick = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const onScroll = () => {
      const sy = window.scrollY;
      const dy = sy - lastScrollY;
      lastScrollY = sy;
      scrollVelRef.current = Math.max(-18, Math.min(18, scrollVelRef.current + dy * 0.08));

      // Counter-scrolling typographic ribbons tied directly to vertical scroll position
      if (ribbonTopRef.current) {
        ribbonTopRef.current.style.transform = `translate3d(${-(sy * 0.32) % 1200}px, 0, 0)`;
      }
      if (ribbonBotRef.current) {
        ribbonBotRef.current.style.transform = `translate3d(${-600 + ((sy * 0.28) % 1200)}px, 0, 0)`;
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const render = () => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;

      scrollVelRef.current *= 0.92;
      if (!reduced) {
        t += 0.018 + Math.abs(scrollVelRef.current) * 0.004;
      }

      ctx.fillStyle = "#050505";
      ctx.fillRect(0, 0, w, h);

      // 60fps Real-Time ASCII Interference + Rotating 3D Torus Field
      const cellW = 11;
      const cellH = 16;
      const cols = Math.floor(w / cellW);
      const rows = Math.floor(h / cellH);

      ctx.font = '400 12px "IBM Plex Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const mx = pointerRef.current.x;
      const my = pointerRef.current.y;

      for (let r = 0; r < rows; r += 1) {
        const ny = (r / Math.max(1, rows) - 0.5) * 2.0;
        for (let c = 0; c < cols; c += 1) {
          const nx = (c / Math.max(1, cols) - 0.5) * 2.0 * (w / Math.max(1, h));

          // Rotating 3D toroidal neural wave equation
          const dist = Math.hypot(nx, ny);
          const angle = Math.atan2(ny, nx);
          const ring = Math.exp(-Math.pow(dist - (0.62 + Math.sin(angle * 3 + t * 1.4) * 0.14), 2) * 14.0);
          const wave =
            Math.sin(nx * 5.2 - t * 1.8) * Math.cos(ny * 4.4 + t * 1.3) * 0.5 +
            0.5;
          const cursorDist = Math.hypot(c / Math.max(1, cols) - mx, r / Math.max(1, rows) - my);
          const cursorLift = Math.exp(-cursorDist * 7.5) * 0.65;

          const v = Math.max(0, Math.min(1, ring * 0.85 + wave * 0.22 + cursorLift - 0.14));
          if (v < 0.06) continue;

          const gIdx = Math.min(ASCII_CHARS.length - 1, Math.floor(v * ASCII_CHARS.length));
          const ch = ASCII_CHARS[gIdx] ?? " ";
          if (ch === " ") continue;

          const alpha = 0.14 + v * 0.84;
          ctx.fillStyle = `rgba(232, 232, 228, ${alpha.toFixed(2)})`;
          ctx.fillText(ch, c * cellW + cellW * 0.5, r * cellH + cellH * 0.5);
        }
      }

      hudTick += 1;
      if (hudTick % 8 === 0) {
        setLivePhase(((t * 57.3) % 360).toFixed(1).padStart(5, "0"));
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="infographics"
      data-section="ascii-infographics"
      className="pf-kinetic-band"
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current = {
          x: (e.clientX - rect.left) / Math.max(1, rect.width),
          y: (e.clientY - rect.top) / Math.max(1, rect.height),
        };
      }}
    >
      {/* SCROLL-LINKED TOP COUNTER-RIBBON */}
      <div className="pf-scroll-ribbon" aria-hidden="true">
        <div ref={ribbonTopRef} className="pf-scroll-ribbon-track">
          {ribbonTokens.map((tok, i) => (
            <span key={`t-${i}`}>{tok}</span>
          ))}
        </div>
      </div>

      {/* LIVE 60FPS INTERACTIVE ASCII NEURAL FIELD */}
      <div className="pf-ascii-field-stage">
        <canvas ref={canvasRef} className="pf-ascii-field-canvas" />

        <div className="pf-ascii-field-overlay">
          <div className="pf-ascii-field-top">
            <span>▛ SIGNAL // LIVE ASCII TOROIDAL CORTEX FIELD</span>
            <span>
              PHASE {livePhase}° · HEALTH {health.overall.toUpperCase()} (
              {health.healthyCount}/{health.totalMonitored})
            </span>
          </div>

          <div className="pf-ascii-field-bottom">
            <span>
              {projects.length} INDEXED SYSTEMS · MOVE CURSOR OR SCROLL TO MODULATE
            </span>
            <div style={{ display: "flex", gap: 18 }}>
              <a href="/api/v1/openapi.json" className="pf-inline-link">
                OPENAPI ↗
              </a>
              <a href="/api/v1/status" className="pf-inline-link">
                STATUS ↗
              </a>
              <a href="/feed.xml" className="pf-inline-link">
                RSS ↗
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* SCROLL-LINKED BOTTOM COUNTER-RIBBON */}
      <div className="pf-scroll-ribbon" aria-hidden="true">
        <div ref={ribbonBotRef} className="pf-scroll-ribbon-track">
          {ribbonTokens.map((tok, i) => (
            <span key={`b-${i}`}>{tok}</span>
          ))}
        </div>
      </div>
    </section>
  );
}
