"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PublicProject } from "@/lib/data/projects";
import { playClick, playHoverTick, playSpiralSnap } from "@/lib/sound";

type ViewMode = "helix" | "orbit" | "matrix";

interface SpiralGalleryProps {
  projects: PublicProject[];
  title?: string;
  initialMode?: ViewMode;
}

export function SpiralGallery({
  projects,
  title = "3D ACTION SPIRAL",
  initialMode = "helix",
}: SpiralGalleryProps) {
  const [mode, setMode] = useState<ViewMode>(initialMode);
  const [autoOrbit, setAutoOrbit] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);

  // Continuous virtual index for smooth infinite wrapping
  const positionRef = useRef(0);
  const targetRef = useRef(0);
  const velocityRef = useRef(0);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);
  const lastYRef = useRef(0);
  const lastSnappedRef = useRef(0);

  const [renderPos, setRenderPos] = useState(0);

  const count = Math.max(1, projects.length);

  const normalizedIndex = useMemo(() => {
    const raw = Math.round(renderPos) % count;
    return raw < 0 ? raw + count : raw;
  }, [renderPos, count]);

  useEffect(() => {
    setActiveIndex(normalizedIndex);
    if (normalizedIndex !== lastSnappedRef.current) {
      lastSnappedRef.current = normalizedIndex;
      playSpiralSnap();
    }
  }, [normalizedIndex]);

  useEffect(() => {
    if (mode === "matrix") return;

    let rafId = 0;
    const tick = () => {
      if (!draggingRef.current) {
        if (autoOrbit) {
          targetRef.current += 0.0045;
        }
        if (Math.abs(velocityRef.current) > 0.0005) {
          targetRef.current += velocityRef.current;
          velocityRef.current *= 0.92;
        }
      }

      const diff = targetRef.current - positionRef.current;
      positionRef.current += diff * 0.11;
      setRenderPos(positionRef.current);

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [mode, autoOrbit]);

  const stepBy = useCallback((delta: number) => {
    playClick();
    setAutoOrbit(false);
    targetRef.current = Math.round(targetRef.current) + delta;
  }, []);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (mode === "matrix") return;
    e.preventDefault();
    setAutoOrbit(false);
    const delta = (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * 0.0032;
    targetRef.current += delta;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("a, button")) return;
    draggingRef.current = true;
    setAutoOrbit(false);
    lastXRef.current = e.clientX;
    lastYRef.current = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastXRef.current;
    const dy = e.clientY - lastYRef.current;
    lastXRef.current = e.clientX;
    lastYRef.current = e.clientY;
    const delta = mode === "helix" ? (-dy - dx * 0.65) * 0.007 : -dx * 0.007;
    targetRef.current += delta;
    velocityRef.current = delta * 0.45;
  };

  const handlePointerUp = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    targetRef.current = Math.round(targetRef.current);
  };

  const handleCardMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    e.currentTarget.style.setProperty("--mx", `${x}%`);
    e.currentTarget.style.setProperty("--my", `${y}%`);
  };

  const focusedProject = projects[activeIndex] ?? projects[0];

  return (
    <section
      data-section="featured-projects"
      className="pf-spiral-section pf-featured-projects"
    >
      <div className="pf-section-bar">
        <div>
          <p className="pf-eyebrow" style={{ marginBottom: 4 }}>
            {"//"} INTERACTIVE 3D ARCHIVE · {projects.length} MODULES
          </p>
          <h2 className="pf-section-heading">{title}</h2>
        </div>

        <div className="pf-mode-tabs" role="tablist" aria-label="Gallery view mode">
          {(
            [
              ["helix", "HELIX 3D"],
              ["orbit", "ORBIT RING"],
              ["matrix", "MATRIX"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={mode === key}
              data-active={String(mode === key)}
              className="pf-mode-tab"
              onClick={() => {
                playClick();
                setMode(key);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {mode === "matrix" ? (
        <ul data-list="projects" className="pf-matrix-grid" style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {projects.map((project, idx) => (
            <li
              key={project.slug}
              data-entity="project"
              data-project-slug={project.slug}
              data-project-status={project.effectiveStatus}
              data-project-featured={String(project.featured)}
              data-project-hackathon={project.hackathon ?? ""}
              className="pf-matrix-card pf-project-card"
              onMouseEnter={() => playHoverTick()}
            >
              <div>
                <div className="pf-card-top">
                  <span className="pf-card-index">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span
                    className="pf-status-badge"
                    data-status={project.effectiveStatus}
                    data-field="status"
                  >
                    <span
                      className="pf-pulse-dot"
                      data-state={project.isLive ? "operational" : "degraded"}
                    />
                    {project.effectiveStatus}
                  </span>
                </div>
                <h3 className="pf-card-title" style={{ marginTop: 12 }}>
                  <Link
                    href={`/projects/${project.slug}`}
                    className="pf-project-link"
                    data-cursor="OPEN"
                  >
                    {project.title}
                  </Link>
                </h3>
                {project.hackathon ? (
                  <p className="pf-card-hackathon" data-field="hackathon">
                    ★ {project.hackathon}
                  </p>
                ) : null}
                <p className="pf-card-tagline" data-field="tagline">
                  {project.tagline}
                </p>
              </div>

              <div className="pf-card-actions">
                <Link
                  href={`/projects/${project.slug}`}
                  data-cursor="INSPECT"
                  onClick={() => playClick()}
                >
                  Inspect →
                </Link>
                <div style={{ display: "flex", gap: 12 }}>
                  {project.liveUrl && project.isLive ? (
                    <a
                      href={`/go/${project.slug}`}
                      rel="noopener noreferrer"
                      data-action="visit-live"
                      data-cursor="LAUNCH"
                      style={{ color: "var(--accent-acid)" }}
                      onClick={() => playClick()}
                    >
                      Live ↗
                    </a>
                  ) : null}
                  {project.repoUrl ? (
                    <a
                      href={project.repoUrl}
                      rel="noopener noreferrer"
                      data-action="visit-repo"
                      data-cursor="CODE"
                      onClick={() => playClick()}
                    >
                      Repo ↗
                    </a>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div
          className="pf-spiral-stage"
          data-cursor="DRAG"
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          tabIndex={0}
          aria-label="3D Infinite Project Spiral. Use arrow keys, scroll, or drag to spin."
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowDown") {
              e.preventDefault();
              stepBy(1);
            } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
              e.preventDefault();
              stepBy(-1);
            }
          }}
        >
          <div className="pf-spiral-world">
            {projects.map((project, idx) => {
              // Shortest signed wrapped distance in infinite ring
              let rel = (idx - renderPos) % count;
              if (rel > count / 2) rel -= count;
              if (rel < -count / 2) rel += count;

              const absRel = Math.abs(rel);
              if (absRel > 4.6) return null;

              const isFocused = absRel < 0.45;
              const angleRad = rel * (mode === "helix" ? 0.68 : 0.56);
              const radiusX = mode === "helix" ? 410 : 470;
              const radiusZ = mode === "helix" ? 360 : 390;

              const tx = Math.sin(angleRad) * radiusX;
              const ty = mode === "helix" ? rel * 112 : Math.abs(rel) * 14;
              const tz = Math.cos(angleRad) * radiusZ - radiusZ;
              const ry = -(angleRad * 180) / Math.PI;
              const rz = mode === "helix" ? rel * -3.5 : 0;
              const scale = Math.max(0.62, 1 - absRel * 0.085);
              const opacity = Math.max(0.12, 1 - absRel * 0.22);

              return (
                <article
                  key={project.slug}
                  data-entity="project"
                  data-project-slug={project.slug}
                  data-project-status={project.effectiveStatus}
                  data-project-featured={String(project.featured)}
                  data-focused={String(isFocused)}
                  className="pf-spiral-card pf-project-card"
                  onMouseMove={handleCardMouseMove}
                  onMouseEnter={() => playHoverTick()}
                  onClick={() => {
                    if (!isFocused) {
                      playClick();
                      setAutoOrbit(false);
                      targetRef.current = renderPos + rel;
                    }
                  }}
                  style={{
                    transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, ${tz.toFixed(1)}px) rotateY(${ry.toFixed(1)}deg) rotateZ(${rz.toFixed(1)}deg) scale(${scale.toFixed(3)})`,
                    opacity,
                    zIndex: Math.round(100 - absRel * 20),
                  }}
                >
                  <div>
                    <div className="pf-card-top">
                      <span className="pf-card-index">
                        {String(idx + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
                      </span>
                      <span
                        className="pf-status-badge"
                        data-status={project.effectiveStatus}
                        data-field="status"
                      >
                        <span
                          className="pf-pulse-dot"
                          data-state={project.isLive ? "operational" : "degraded"}
                        />
                        {project.effectiveStatus}
                      </span>
                    </div>

                    <h3 className="pf-card-title" style={{ marginTop: 14 }}>
                      <Link
                        href={`/projects/${project.slug}`}
                        className="pf-project-link"
                        data-cursor="OPEN"
                        onClick={() => playClick()}
                      >
                        {project.title}
                      </Link>
                    </h3>

                    {project.hackathon ? (
                      <p className="pf-card-hackathon" data-field="hackathon">
                        ★ {project.hackathon}
                      </p>
                    ) : null}

                    <p className="pf-card-tagline" data-field="tagline">
                      {project.tagline}
                    </p>
                  </div>

                  <div className="pf-card-actions">
                    <Link
                      href={`/projects/${project.slug}`}
                      data-cursor="OPEN"
                      onClick={() => playClick()}
                    >
                      Dossier →
                    </Link>

                    <div style={{ display: "flex", gap: 12 }}>
                      {project.liveUrl && project.isLive ? (
                        <a
                          href={`/go/${project.slug}`}
                          rel="noopener noreferrer"
                          data-action="visit-live"
                          data-cursor="LAUNCH"
                          style={{ color: "var(--accent-acid)" }}
                          onClick={() => playClick()}
                        >
                          Live ↗
                        </a>
                      ) : null}
                      {project.repoUrl ? (
                        <a
                          href={project.repoUrl}
                          rel="noopener noreferrer"
                          data-action="visit-repo"
                          data-cursor="CODE"
                          onClick={() => playClick()}
                        >
                          Repo ↗
                        </a>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="pf-spiral-hud">
            <div>
              <span>
                ACTIVE:{" "}
                <strong style={{ color: "var(--accent-acid)" }}>
                  {focusedProject?.title ?? "—"}
                </strong>{" "}
                · DRAG / WHEEL / ARROWS
              </span>
            </div>

            <div className="pf-spiral-hud-controls">
              <button
                type="button"
                className="pf-hud-btn"
                onClick={() => stepBy(-1)}
                data-cursor="PREV"
              >
                ← PREV
              </button>
              <button
                type="button"
                className="pf-hud-btn"
                onClick={() => {
                  playClick();
                  setAutoOrbit((v) => !v);
                }}
                data-cursor="ORBIT"
              >
                {autoOrbit ? "PAUSE ORBIT" : "AUTO ORBIT"}
              </button>
              <button
                type="button"
                className="pf-hud-btn"
                onClick={() => stepBy(1)}
                data-cursor="NEXT"
              >
                NEXT →
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
