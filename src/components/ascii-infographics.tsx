"use client";

import { useEffect, useMemo, useRef } from "react";
import type { PublicProject } from "@/lib/data/projects";
import type { LinkHealthSummary } from "@/lib/data/status";

interface AsciiInfographicsProps {
  projects: PublicProject[];
  health: LinkHealthSummary;
}

function makeAsciiBar(value: number, max: number, width = 18): string {
  const filled = max > 0 ? Math.round((value / max) * width) : 0;
  return "█".repeat(filled) + "░".repeat(Math.max(0, width - filled));
}

export function AsciiInfographics({ projects, health }: AsciiInfographicsProps) {
  const revealRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = revealRef.current;
    if (!root) return;
    const targets = Array.from(root.querySelectorAll<HTMLElement>(".pf-reveal"));
    if (targets.length === 0) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || typeof IntersectionObserver === "undefined") {
      targets.forEach((el) => el.setAttribute("data-visible", "true"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute("data-visible", "true");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const stats = useMemo(() => {
    const live = projects.filter((p) => p.status === "live").length;
    const noDemo = projects.filter((p) => p.status === "no-demo").length;
    const wip = projects.filter((p) => p.status === "wip").length;
    const hackathons = projects.filter((p) => p.hackathon !== null);
    const featured = projects.filter((p) => p.featured).length;
    return { live, noDemo, wip, hackathons, featured };
  }, [projects]);

  const marqueeItems = useMemo(() => {
    const base = [
      `NODES ${String(projects.length).padStart(2, "0")}`,
      `LIVE ${String(stats.live).padStart(2, "0")}`,
      `FEATURED ${String(stats.featured).padStart(2, "0")}`,
      `HACKATHONS ${String(stats.hackathons.length).padStart(2, "0")}`,
      `HEALTH ${health.overall.toUpperCase()} (${health.healthyCount}/${health.totalMonitored})`,
      ...projects.map((p) => p.title.toUpperCase()),
    ];
    return [...base, ...base];
  }, [projects, stats, health]);

  const topologyAscii = [
    "  CORTEX // NEXT.JS APP ROUTER + GLSL",
    "               │",
    "      ┌────────┴────────┐",
    "      ▼                 ▼",
    "  PUBLIC API /V1    TRACKED /GO/*",
    "  OPENAPI + ETAG    HASHED-IP LOGS",
    "      └────────┬────────┘",
    "               ▼",
    "  SPINE // POSTGRES + DRIZZLE + LKG",
    "      ├────────┼────────┤",
    "   GITHUB   DEV.TO   LINK-CRON",
  ].join("\n");

  const distributionAscii = [
    `LIVE     ${makeAsciiBar(stats.live, projects.length)} ${String(stats.live).padStart(2, "0")}/${projects.length}`,
    `NO-DEMO  ${makeAsciiBar(stats.noDemo, projects.length)} ${String(stats.noDemo).padStart(2, "0")}/${projects.length}`,
    `WIP      ${makeAsciiBar(stats.wip, projects.length)} ${String(stats.wip).padStart(2, "0")}/${projects.length}`,
    `FEATURED ${makeAsciiBar(stats.featured, projects.length)} ${String(stats.featured).padStart(2, "0")}/${projects.length}`,
    `EVENTS   ${makeAsciiBar(stats.hackathons.length, projects.length)} ${String(stats.hackathons.length).padStart(2, "0")}/${projects.length}`,
    "───────────────────────────────────────",
    `HEALTH   ${health.overall.toUpperCase()} (${health.healthyCount}/${health.totalMonitored} PASSING)`,
    `RENDER   90S COLD-START TOLERANCE`,
  ].join("\n");

  const hackathonAscii = stats.hackathons
    .slice(0, 8)
    .map((p, idx) => {
      const prefix = idx === Math.min(7, stats.hackathons.length - 1) ? "└─" : "├─";
      return `${prefix} ${p.title.padEnd(16).slice(0, 16)} ── ${p.hackathon ?? ""}`;
    })
    .join("\n");

  return (
    <div id="infographics" ref={revealRef}>
      {/* KINETIC VELOCITY MARQUEE RIBBON */}
      <div className="pf-marquee-wrap" aria-hidden="true">
        <div className="pf-marquee-track">
          {marqueeItems.map((item, idx) => (
            <span key={`${item}-${idx}`}>
              <strong>{item}</strong> ·
            </span>
          ))}
        </div>
      </div>

      {/* SECTION 01: OPEN BORDERLESS ASCII SCHEMATICS */}
      <div className="pf-main" style={{ paddingBottom: 64 }}>
        <section
          data-section="ascii-infographics"
          className="pf-reveal"
          data-visible="false"
        >
          <div className="pf-section-header">
            <div>
              <p className="pf-section-index">
                01 // SYSTEM SCHEMATICS & TELEMETRY · 12.9716°N 77.5946°E
              </p>
              <h2 className="pf-section-title">Architecture &amp; Telemetry</h2>
            </div>
            <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
              <a href="/api/v1/openapi.json" className="pf-chip">
                OPENAPI.JSON ↗
              </a>
              <a href="/api/v1/status" className="pf-chip">
                STATUS.JSON ↗
              </a>
              <a href="/feed.xml" className="pf-chip">
                RSS.XML ↗
              </a>
            </div>
          </div>

          <div className="pf-open-infographics">
            <article className="pf-open-col">
              <div className="pf-open-label">
                <span>FIG. 01 // BACKEND TOPOLOGY</span>
                <span>ISR + LKG</span>
              </div>
              <pre className="pf-ascii-diagram">{topologyAscii}</pre>
              <div className="pf-open-label" style={{ marginTop: "auto" }}>
                <span>DATA LAYER</span>
                <span>DECOUPLED SRC/LIB/DATA/*</span>
              </div>
            </article>

            <article className="pf-open-col">
              <div className="pf-open-label">
                <span>FIG. 02 // PORTFOLIO DISTRIBUTION</span>
                <span>{projects.length} NODES</span>
              </div>
              <pre className="pf-ascii-diagram">{distributionAscii}</pre>
              <div className="pf-open-label" style={{ marginTop: "auto" }}>
                <span>MONITORED LIVE</span>
                <span>
                  {health.healthyCount}/{health.totalMonitored} OPERATIONAL
                </span>
              </div>
            </article>

            <article className="pf-open-col">
              <div className="pf-open-label">
                <span>FIG. 03 // HACKATHON MATRIX</span>
                <span>{stats.hackathons.length} SHIPPED</span>
              </div>
              <pre className="pf-ascii-diagram">
                {"CORTEX.EVENTS\n" + hackathonAscii}
              </pre>
              <div className="pf-open-label" style={{ marginTop: "auto" }}>
                <span>COVERAGE</span>
                <span>
                  {Math.round(
                    (stats.hackathons.length / Math.max(1, projects.length)) * 100,
                  )}
                  % COMPETITION BUILDS
                </span>
              </div>
            </article>
          </div>
        </section>
      </div>
    </div>
  );
}
