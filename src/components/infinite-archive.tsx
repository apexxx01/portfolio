"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { PublicProject } from "@/lib/data/projects";
import { playClick, playHoverTick } from "@/lib/sound";

interface InfiniteArchiveProps {
  projects: PublicProject[];
  heading?: string;
  eyebrow?: string;
}

function summarizeProject(p: PublicProject): string {
  const cleanTagline = p.tagline.trim();
  if (cleanTagline && !cleanTagline.startsWith("TODO")) {
    return cleanTagline;
  }
  const cleanLong = p.longDescription
    .replace(/[#*_`>\[\]()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (cleanLong && !cleanLong.startsWith("TODO")) {
    return cleanLong.slice(0, 140) + (cleanLong.length > 140 ? "…" : "");
  }
  return p.tagline || "TODO: write tagline";
}

function extractStack(p: PublicProject): string[] {
  const combined = new Set<string>();
  p.techStack.forEach((t) => combined.add(t));
  p.tags.forEach((t) => combined.add(t));
  if (p.github.languages) {
    Object.keys(p.github.languages)
      .slice(0, 4)
      .forEach((lang) => combined.add(lang));
  }
  if (combined.size === 0) {
    if (p.liveUrl?.includes("vercel.app")) combined.add("Vercel");
    if (p.liveUrl?.includes("onrender.com")) combined.add("Render");
    if (p.liveUrl?.includes("github.io")) combined.add("GitHub Pages");
    if (p.liveUrl?.includes("huggingface.co")) combined.add("Hugging Face");
    if (p.repoUrl) combined.add("GitHub");
  }
  return Array.from(combined).slice(0, 5);
}

export function InfiniteArchive({
  projects,
  heading = "Infinite Archive",
  eyebrow = "02 // CONTINUOUS LOOP GALLERY · DRAG OR SCROLL HORIZONTALLY",
}: InfiniteArchiveProps) {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [paused, setPaused] = useState<boolean>(false);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const offsetRef = useRef<number>(0);
  const velocityRef = useRef<number>(0);
  const draggingRef = useRef<boolean>(false);
  const lastXRef = useRef<number>(0);
  const pausedRef = useRef<boolean>(false);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  const filtered = useMemo(() => {
    if (statusFilter === "all") return projects;
    return projects.filter((p) => p.effectiveStatus === statusFilter);
  }, [projects, statusFilter]);

  // Duplicate list 3x for seamless infinite wrapping in both directions
  const looped = useMemo(
    () => (filtered.length > 0 ? [...filtered, ...filtered, ...filtered] : []),
    [filtered],
  );

  useEffect(() => {
    offsetRef.current = 0;
    velocityRef.current = 0;
  }, [statusFilter]);

  useEffect(() => {
    let rafId = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const tick = () => {
      const track = trackRef.current;
      if (track && filtered.length > 0) {
        const oneSetWidth = track.scrollWidth / 3;
        if (oneSetWidth > 0) {
          if (!draggingRef.current) {
            if (!pausedRef.current && !reduced) {
              offsetRef.current += 0.55;
            }
            if (Math.abs(velocityRef.current) > 0.05) {
              offsetRef.current += velocityRef.current;
              velocityRef.current *= 0.93;
            }
          }

          // Seamless modulo wrap
          while (offsetRef.current >= oneSetWidth) {
            offsetRef.current -= oneSetWidth;
          }
          while (offsetRef.current < 0) {
            offsetRef.current += oneSetWidth;
          }

          track.style.transform = `translate3d(-${offsetRef.current.toFixed(2)}px, 0, 0)`;
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [filtered.length]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    // Let horizontal trackpad gestures or shift+wheel scrub the infinite gallery effortlessly
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) {
      e.preventDefault();
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      offsetRef.current += delta * 0.9;
      velocityRef.current = delta * 0.12;
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("a, button")) return;
    draggingRef.current = true;
    lastXRef.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastXRef.current;
    lastXRef.current = e.clientX;
    offsetRef.current -= dx * 1.15;
    velocityRef.current = -dx * 0.35;
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  return (
    <section
      id="archive"
      data-section="featured-projects"
      className="pf-infinite-section pf-featured-projects"
    >
      <div className="pf-main" style={{ paddingTop: 0, paddingBottom: 0 }}>
        <div className="pf-section-header">
          <div>
            <p className="pf-section-index">{eyebrow}</p>
            <h2 className="pf-section-title">{heading}</h2>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 18,
              fontFamily: "var(--font-mono)",
              fontSize: 10,
              letterSpacing: "0.16em",
            }}
          >
            {(["all", "live", "no-demo", "wip"] as const).map((status) => (
              <button
                key={status}
                type="button"
                className="pf-shader-tab"
                data-active={String(statusFilter === status)}
                onClick={() => {
                  playClick();
                  setStatusFilter(status);
                }}
              >
                {status.toUpperCase()}
              </button>
            ))}
            <button
              type="button"
              className="pf-shader-tab"
              data-active={String(!paused)}
              onClick={() => {
                playClick();
                setPaused((v) => !v);
              }}
            >
              {paused ? "PLAY GLIDE" : "PAUSE GLIDE"}
            </button>
          </div>
        </div>
      </div>

      <div
        ref={viewportRef}
        className="pf-infinite-viewport"
        data-cursor="DRAG"
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => {
          draggingRef.current = false;
          setPaused(false);
        }}
      >
        <div ref={trackRef} className="pf-infinite-track" data-list="projects">
          {looped.map((project, idx) => {
            const realIndex = idx % Math.max(1, filtered.length);
            const stack = extractStack(project);
            const summary = summarizeProject(project);
            return (
              <article
                key={`${project.slug}-${idx}`}
                data-entity="project"
                data-project-slug={project.slug}
                data-project-status={project.effectiveStatus}
                data-project-featured={String(project.featured)}
                className="pf-gallery-slide"
                onMouseEnter={() => playHoverTick()}
              >
                <div>
                  <div className="pf-slide-num">
                    <span>
                      {String(realIndex + 1).padStart(2, "0")} /{" "}
                      {String(filtered.length).padStart(2, "0")}
                    </span>
                    <span>
                      {project.isLive ? "● " : "○ "}
                      {project.effectiveStatus.toUpperCase()}
                    </span>
                  </div>

                  <h3 className="pf-slide-title">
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
                    <p className="pf-slide-event" data-field="hackathon">
                      {project.hackathon}
                    </p>
                  ) : null}

                  <p className="pf-slide-summary" data-field="tagline">
                    {summary}
                  </p>

                  {stack.length > 0 ? (
                    <div className="pf-slide-stack">
                      {stack.map((tech) => (
                        <span key={tech}>· {tech}</span>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="pf-slide-actions">
                  <Link
                    href={`/projects/${project.slug}`}
                    className="pf-inline-link"
                    data-primary="true"
                    onClick={() => playClick()}
                  >
                    Dossier →
                  </Link>
                  <div style={{ display: "flex", gap: 14 }}>
                    {project.liveUrl && project.isLive ? (
                      <a
                        href={`/go/${project.slug}`}
                        rel="noopener noreferrer"
                        className="pf-inline-link"
                        data-action="visit-live"
                        onClick={() => playClick()}
                      >
                        Live ↗
                      </a>
                    ) : null}
                    {project.repoUrl ? (
                      <a
                        href={project.repoUrl}
                        rel="noopener noreferrer"
                        className="pf-inline-link"
                        data-action="visit-repo"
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
      </div>
    </section>
  );
}
