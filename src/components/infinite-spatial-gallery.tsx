"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AsciiMasthead } from "@/components/ascii-masthead";
import type { PublicProject } from "@/lib/data/projects";
import {
  drawProjectArtwork,
  extractProjectStack,
  summarizeProject,
} from "@/lib/project-art";
import { playClick, playHoverTick } from "@/lib/sound";

interface InfiniteSpatialGalleryProps {
  projects: PublicProject[];
  fullPage?: boolean;
}

const CELL_W = 360;
const CELL_H = 420;
const GAP = 48;
const STEP_X = CELL_W + GAP;
const STEP_Y = CELL_H + GAP;

interface VisibleTile {
  key: string;
  col: number;
  row: number;
  x: number;
  y: number;
  project: PublicProject;
  projectIndex: number;
}

function TileArtCanvas({ slug, index }: { slug: string; index: number }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawProjectArtwork(ctx, slug, 0, 0, canvas.width, canvas.height, index * 0.72);
  }, [slug, index]);

  return (
    <canvas
      ref={ref}
      width={360}
      height={208}
      className="pf-spatial-art"
      aria-hidden="true"
    />
  );
}

/**
 * Full-page omnidirectional 2D Infinite Project Archive.
 * Borderless gallery exhibition plates with generative monochrome artwork,
 * Syne display typography, inertia pan/scroll, and sharp detail drawer.
 */
export function InfiniteSpatialGallery({
  projects,
  fullPage = false,
}: InfiniteSpatialGalleryProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const planeRef = useRef<HTMLDivElement | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [autoDrift, setAutoDrift] = useState<boolean>(true);
  const [selectedProject, setSelectedProject] = useState<PublicProject | null>(
    null,
  );
  const [viewport, setViewport] = useState({ w: 1280, h: 800 });
  const [gridOrigin, setGridOrigin] = useState({ col: 0, row: 0 });

  const camRef = useRef({ x: 0, y: 0 });
  const velRef = useRef({ x: 0, y: 0 });
  const draggingRef = useRef(false);
  const dragMovedRef = useRef(false);
  const lastPtrRef = useRef({ x: 0, y: 0 });
  const autoDriftRef = useRef(autoDrift);
  const selectedRef = useRef<PublicProject | null>(selectedProject);

  useEffect(() => {
    autoDriftRef.current = autoDrift;
  }, [autoDrift]);

  useEffect(() => {
    selectedRef.current = selectedProject;
  }, [selectedProject]);

  const filtered = useMemo(() => {
    if (statusFilter === "all") return projects;
    return projects.filter((p) => p.effectiveStatus === statusFilter);
  }, [projects, statusFilter]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setViewport({ w: Math.max(320, r.width), h: Math.max(400, r.height) });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastCol = 0;
    let lastRow = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const tick = () => {
      if (!draggingRef.current) {
        if (autoDriftRef.current && !selectedRef.current && !reduced) {
          camRef.current.x += 0.36;
          camRef.current.y += 0.1;
        }
        camRef.current.x += velRef.current.x;
        camRef.current.y += velRef.current.y;
        velRef.current.x *= 0.92;
        velRef.current.y *= 0.92;
      }

      const cx = camRef.current.x;
      const cy = camRef.current.y;
      const vx = velRef.current.x;
      const vy = velRef.current.y;
      const speed = Math.hypot(vx, vy);

      if (planeRef.current) {
        const tiltY = Math.max(-5.5, Math.min(5.5, vx * 0.18));
        const tiltX = Math.max(-5.5, Math.min(5.5, -vy * 0.18));
        const scale = Math.max(0.95, 1 - Math.min(0.05, speed * 0.002));
        planeRef.current.style.transform = `perspective(1600px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) scale(${scale.toFixed(4)}) translate3d(${(-cx).toFixed(1)}px, ${(-cy).toFixed(1)}px, 0)`;
      }

      const curCol = Math.floor(cx / STEP_X);
      const curRow = Math.floor(cy / STEP_Y);
      if (curCol !== lastCol || curRow !== lastRow) {
        lastCol = curCol;
        lastRow = curRow;
        setGridOrigin({ col: curCol, row: curRow });
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const tiles = useMemo<VisibleTile[]>(() => {
    if (filtered.length === 0) return [];
    const colsHalf = Math.ceil(viewport.w / STEP_X / 2) + 2;
    const rowsHalf = Math.ceil(viewport.h / STEP_Y / 2) + 2;
    const out: VisibleTile[] = [];
    const n = filtered.length;

    for (let r = gridOrigin.row - rowsHalf; r <= gridOrigin.row + rowsHalf; r += 1) {
      for (let c = gridOrigin.col - colsHalf; c <= gridOrigin.col + colsHalf; c += 1) {
        const rawIdx = (c * 5 + r * 3) % n;
        const idx = rawIdx < 0 ? rawIdx + n : rawIdx;
        const project = filtered[idx];
        if (!project) continue;

        const staggerY = ((c % 2) + 2) % 2 === 1 ? STEP_Y * 0.44 : 0;
        out.push({
          key: `${c}:${r}`,
          col: c,
          row: r,
          x: c * STEP_X + viewport.w * 0.5 - CELL_W * 0.5,
          y: r * STEP_Y + staggerY + viewport.h * 0.5 - CELL_H * 0.5,
          project,
          projectIndex: idx,
        });
      }
    }
    return out;
  }, [filtered, gridOrigin, viewport]);

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      if (selectedRef.current) return;
      if (fullPage) {
        e.preventDefault();
        velRef.current.x += e.deltaX * 0.18;
        velRef.current.y += e.deltaY * 0.18;
      } else if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) {
        e.preventDefault();
        velRef.current.x +=
          (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * 0.22;
      }
    },
    [fullPage],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("a, button, .pf-specimen-drawer")) return;
    draggingRef.current = true;
    dragMovedRef.current = false;
    lastPtrRef.current = { x: e.clientX, y: e.clientY };
    velRef.current = { x: 0, y: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastPtrRef.current.x;
    const dy = e.clientY - lastPtrRef.current.y;
    if (Math.hypot(dx, dy) > 5) dragMovedRef.current = true;
    lastPtrRef.current = { x: e.clientX, y: e.clientY };
    camRef.current.x -= dx * 1.15;
    camRef.current.y -= dy * 1.15;
    velRef.current.x = -dx * 0.32;
    velRef.current.y = -dy * 0.32;
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  const resetOrigin = () => {
    playClick();
    camRef.current = { x: 0, y: 0 };
    velRef.current = { x: 0, y: 0 };
  };

  return (
    <section
      id="archive"
      data-section="featured-projects"
      className={`pf-spatial-root ${fullPage ? "pf-spatial-fullpage" : "pf-spatial-portal"}`}
    >
      {/* DEDICATED NON-OVERLAPPING ARCHIVE HEADER BAND (SITS CLEANLY ABOVE GALLERY) */}
      <div className="pf-archive-header-band">
        <h2 className="pf-hero-display-name">
          <AsciiMasthead text="ARCHIVE" height={168} tracking={0.055} />
        </h2>

        <div className="pf-archive-toolbar">
          <div className="pf-archive-filter-group" role="group" aria-label="Filter archive by status">
            {(
              [
                ["all", "ALL", projects.length],
                ["live", "LIVE", projects.filter((p) => p.effectiveStatus === "live").length],
                ["no-demo", "NO-DEMO", projects.filter((p) => p.effectiveStatus === "no-demo").length],
                ["wip", "WIP", projects.filter((p) => p.effectiveStatus === "wip").length],
              ] as const
            ).map(([status, label, cnt]) => (
              <button
                key={status}
                type="button"
                className="pf-archive-ctrl"
                data-active={String(statusFilter === status)}
                onMouseEnter={() => playHoverTick()}
                onClick={() => {
                  playClick();
                  setStatusFilter(status);
                }}
              >
                <span className="pf-ctrl-dot" aria-hidden="true" />
                <span>{label}</span>
                <span className="pf-ctrl-count">{String(cnt).padStart(2, "0")}</span>
              </button>
            ))}
          </div>

          <div className="pf-archive-action-group">
            <button
              type="button"
              className="pf-archive-ctrl"
              data-active={String(autoDrift)}
              onMouseEnter={() => playHoverTick()}
              onClick={() => {
                playClick();
                setAutoDrift((v) => !v);
              }}
            >
              <span className="pf-ctrl-dot" aria-hidden="true" />
              <span>AUTO DRIFT</span>
              <span className="pf-ctrl-count">{autoDrift ? "ON" : "OFF"}</span>
            </button>

            <button
              type="button"
              className="pf-archive-ctrl"
              onMouseEnter={() => playHoverTick()}
              onClick={resetOrigin}
            >
              <span>↺ CENTER</span>
            </button>

            {!fullPage ? (
              <Link
                href="/projects"
                className="pf-archive-launch"
                onMouseEnter={() => playHoverTick()}
                onClick={() => playClick()}
              >
                <span>OPEN FULL ARCHIVE</span>
                <span className="pf-archive-launch-arrow" aria-hidden="true">↗</span>
              </Link>
            ) : null}
          </div>
        </div>
      </div>

      {/* OMNIDIRECTIONAL INFINITE 2D VIEWPORT */}
      <div
        ref={containerRef}
        className="pf-spatial-viewport"
        data-cursor="DRAG"
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div className="pf-spatial-crosshair" aria-hidden="true" />

        <div ref={planeRef} className="pf-spatial-plane" data-list="projects">
          {tiles.map((tile) => {
            const p = tile.project;
            const stack = extractProjectStack(p);
            const summary = summarizeProject(p);
            return (
              <article
                key={tile.key}
                className="pf-spatial-plate"
                style={{
                  transform: `translate3d(${tile.x}px, ${tile.y}px, 0)`,
                  width: CELL_W,
                  height: CELL_H,
                }}
                data-entity="project"
                data-project-slug={p.slug}
                data-project-status={p.effectiveStatus}
                data-project-featured={String(p.featured)}
                onMouseEnter={() => playHoverTick()}
                onMouseMove={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  e.currentTarget.style.setProperty(
                    "--mx",
                    `${e.clientX - r.left}px`,
                  );
                  e.currentTarget.style.setProperty(
                    "--my",
                    `${e.clientY - r.top}px`,
                  );
                }}
                onClick={() => {
                  if (dragMovedRef.current) return;
                  playClick();
                  setSelectedProject(p);
                }}
              >
                <div className="pf-plate-head">
                  <span>
                    {String(tile.projectIndex + 1).padStart(2, "0")} /{" "}
                    {String(filtered.length).padStart(2, "0")}
                  </span>
                  <span style={{ color: p.isLive ? "#ffffff" : "var(--ink-secondary)" }}>
                    {p.isLive ? "● LIVE" : p.effectiveStatus.toUpperCase()}
                  </span>
                </div>

                <div className="pf-plate-art-wrap">
                  <TileArtCanvas slug={p.slug} index={tile.projectIndex} />
                  <span className="pf-plate-hover-tag">OPEN ↗</span>
                </div>

                <div className="pf-plate-body">
                  <h3 className="pf-plate-title">{p.title}</h3>
                  {p.hackathon ? (
                    <p className="pf-plate-event" data-field="hackathon">
                      {p.hackathon}
                    </p>
                  ) : null}
                  <p className="pf-plate-summary" data-field="tagline">
                    {summary}
                  </p>
                  {stack.length > 0 ? (
                    <p className="pf-plate-stack">
                      {stack.slice(0, 4).join(" / ")}
                    </p>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* SHARP ARCHITECTURAL DETAIL DRAWER */}
      {selectedProject ? (
        <aside
          className="pf-specimen-drawer"
          role="dialog"
          aria-label={selectedProject.title}
        >
          <div className="pf-specimen-drawer-head">
            <span>
              {selectedProject.isLive
                ? "● LIVE"
                : selectedProject.effectiveStatus.toUpperCase()}
              {selectedProject.hackathon ? ` · ${selectedProject.hackathon}` : ""}
            </span>
            <button
              type="button"
              className="pf-tab-btn"
              data-active="true"
              onClick={() => {
                playClick();
                setSelectedProject(null);
              }}
            >
              CLOSE ×
            </button>
          </div>

          <h2 className="pf-specimen-drawer-title">{selectedProject.title}</h2>

          <p className="pf-specimen-drawer-summary">
            {selectedProject.longDescription || summarizeProject(selectedProject)}
          </p>

          <p className="pf-plate-stack" style={{ marginTop: 14 }}>
            {extractProjectStack(selectedProject).join(" / ")}
          </p>

          <div className="pf-specimen-drawer-actions">
            {selectedProject.liveUrl && selectedProject.isLive ? (
              <a
                href={`/go/${selectedProject.slug}`}
                rel="noopener noreferrer"
                className="pf-btn-sharp"
                data-action="visit-live"
                onClick={() => playClick()}
              >
                LAUNCH LIVE ↗
              </a>
            ) : null}
            {selectedProject.repoUrl ? (
              <a
                href={selectedProject.repoUrl}
                rel="noopener noreferrer"
                className="pf-inline-link"
                data-primary="true"
                data-action="visit-repo"
                onClick={() => playClick()}
              >
                GITHUB ↗
              </a>
            ) : null}
            <Link
              href={`/projects/${selectedProject.slug}`}
              className="pf-inline-link"
              onClick={() => playClick()}
            >
              FULL PAGE →
            </Link>
          </div>
        </aside>
      ) : null}
    </section>
  );
}
