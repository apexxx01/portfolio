"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { PublicProject } from "@/lib/data/projects";
import type { LinkHealthSummary } from "@/lib/data/status";
import { playClick, playHoverTick } from "@/lib/sound";

interface AsciiInfographicsProps {
  projects: PublicProject[];
  health: LinkHealthSummary;
}

function makeAsciiBar(value: number, max: number, width = 18): string {
  const filled = max > 0 ? Math.round((value / max) * width) : 0;
  return "█".repeat(filled) + "░".repeat(Math.max(0, width - filled));
}

export function AsciiInfographics({ projects, health }: AsciiInfographicsProps) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [featuredOnly, setFeaturedOnly] = useState(false);

  const stats = useMemo(() => {
    const live = projects.filter((p) => p.status === "live").length;
    const noDemo = projects.filter((p) => p.status === "no-demo").length;
    const wip = projects.filter((p) => p.status === "wip").length;
    const archived = projects.filter((p) => p.status === "archived").length;
    const hackathons = projects.filter((p) => p.hackathon !== null);
    const featured = projects.filter((p) => p.featured).length;
    return { live, noDemo, wip, archived, hackathons, featured };
  }, [projects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== "all" && p.effectiveStatus !== statusFilter) {
        return false;
      }
      if (featuredOnly && !p.featured) {
        return false;
      }
      if (!q) return true;
      const hay = [
        p.title,
        p.slug,
        p.tagline,
        p.hackathon ?? "",
        p.tags.join(" "),
        p.techStack.join(" "),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [projects, query, statusFilter, featuredOnly]);

  const topologyAscii = [
    "  ┌─────────────────────────────────────────┐",
    "  │  CORTEX // NEXT.JS APP ROUTER + GLSL    │",
    "  └───────────────────┬─────────────────────┘",
    "          ┌───────────┴───────────┐          ",
    "  ┌───────▼────────┐     ┌────────▼───────┐  ",
    "  │ PUBLIC API /V1 │     │ TRACKED /GO/*  │  ",
    "  │ OPENAPI + ETAG │     │ HASHED-IP LOGS │  ",
    "  └───────┬────────┘     └────────┬───────┘  ",
    "          └───────────┬───────────┘          ",
    "  ┌───────────────────▼─────────────────────┐",
    "  │  SPINE // POSTGRES + DRIZZLE + LKG      │",
    "  └───────┬───────────┬───────────┬─────────┘",
    "     [GITHUB]     [DEV.TO]    [LINK-CRON]    ",
  ].join("\n");

  const distributionAscii = [
    `LIVE     ${makeAsciiBar(stats.live, projects.length)} ${String(stats.live).padStart(2, "0")}/${projects.length}`,
    `NO-DEMO  ${makeAsciiBar(stats.noDemo, projects.length)} ${String(stats.noDemo).padStart(2, "0")}/${projects.length}`,
    `WIP      ${makeAsciiBar(stats.wip, projects.length)} ${String(stats.wip).padStart(2, "0")}/${projects.length}`,
    `FEATURED ${makeAsciiBar(stats.featured, projects.length)} ${String(stats.featured).padStart(2, "0")}/${projects.length}`,
    `EVENTS   ${makeAsciiBar(stats.hackathons.length, projects.length)} ${String(stats.hackathons.length).padStart(2, "0")}/${projects.length}`,
    "─────────────────────────────────────────",
    `HEALTH   ${health.overall.toUpperCase()} (${health.healthyCount}/${health.totalMonitored} PASSING)`,
    `COLD-STR 90S RENDER TOLERANCE ACTIVE`,
  ].join("\n");

  const hackathonAscii = stats.hackathons
    .slice(0, 8)
    .map((p, idx) => {
      const prefix = idx === Math.min(7, stats.hackathons.length - 1) ? "└─" : "├─";
      return `${prefix} ${p.title.padEnd(16).slice(0, 16)} ── ${p.hackathon ?? ""}`;
    })
    .join("\n");

  return (
    <div id="infographics" className="pf-main">
      {/* SECTION 01: MONOCHROME ASCII INFOGRAPHIC ARCHITECTURE */}
      <section data-section="ascii-infographics" style={{ marginBottom: 64 }}>
        <div className="pf-section-header">
          <div>
            <p className="pf-section-index">SECTION 01 // SYSTEM SCHEMATICS & TELEMETRY</p>
            <h2 className="pf-section-title">ARCHITECTURAL INFOGRAPHICS</h2>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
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

        <div className="pf-infographic-grid">
          <article className="pf-infographic-cell">
            <div className="pf-infographic-label">
              <span>FIG. 02 // BACKEND TOPOLOGY</span>
              <span>ISR + LKG</span>
            </div>
            <pre className="pf-ascii-diagram">{topologyAscii}</pre>
            <div className="pf-telemetry-kv" style={{ fontSize: 10 }}>
              <span>DATA LAYER</span>
              <strong>DECOUPLED SRC/LIB/DATA/*</strong>
            </div>
          </article>

          <article className="pf-infographic-cell">
            <div className="pf-infographic-label">
              <span>FIG. 03 // PORTFOLIO DISTRIBUTION</span>
              <span>{projects.length} NODES</span>
            </div>
            <pre className="pf-ascii-diagram">{distributionAscii}</pre>
            <div className="pf-telemetry-kv" style={{ fontSize: 10 }}>
              <span>MONITORED LIVE</span>
              <strong>
                {health.healthyCount}/{health.totalMonitored} OPERATIONAL
              </strong>
            </div>
          </article>

          <article className="pf-infographic-cell">
            <div className="pf-infographic-label">
              <span>FIG. 04 // HACKATHON MATRIX</span>
              <span>{stats.hackathons.length} SHIPPED</span>
            </div>
            <pre className="pf-ascii-diagram">
              {"CORTEX.EVENTS\n" + hackathonAscii}
            </pre>
            <div className="pf-telemetry-kv" style={{ fontSize: 10 }}>
              <span>COVERAGE</span>
              <strong>
                {Math.round((stats.hackathons.length / Math.max(1, projects.length)) * 100)}%
                COMPETITION BUILDS
              </strong>
            </div>
          </article>
        </div>
      </section>

      {/* SECTION 02: COMPLETE 16-NODE SWISS MONOCHROME SPEC LEDGER */}
      <section data-section="featured-projects" className="pf-featured-projects">
        <div className="pf-section-header">
          <div>
            <p className="pf-section-index">
              SECTION 02 // COMPLETE ARCHIVE SPECIFICATION ({filtered.length}/{projects.length})
            </p>
            <h2 className="pf-section-title">PROJECT SPEC LEDGER</h2>
          </div>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <Link href="/projects" className="pf-btn-ghost">
              FULL ARCHIVE VIEW →
            </Link>
          </div>
        </div>

        <div className="pf-filter-bar">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="FILTER NODES BY TITLE, SLUG, HACKATHON..."
            className="pf-input"
            style={{ maxWidth: 360 }}
            aria-label="Filter projects"
          />

          <div className="pf-seg-group">
            {(["all", "live", "no-demo", "wip"] as const).map((status) => (
              <button
                key={status}
                type="button"
                className="pf-seg-btn"
                data-active={String(statusFilter === status)}
                onClick={() => {
                  playClick();
                  setStatusFilter(status);
                }}
              >
                {status.toUpperCase()}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="pf-hud-btn"
            data-active={String(featuredOnly)}
            onClick={() => {
              playClick();
              setFeaturedOnly((v) => !v);
            }}
          >
            ★ FEATURED ONLY
          </button>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table className="pf-ledger" data-list="projects">
            <thead>
              <tr>
                <th>IDX</th>
                <th>NODE / TITLE</th>
                <th>STATUS</th>
                <th>EVENT / HACKATHON</th>
                <th>TAGLINE</th>
                <th style={{ textAlign: "right" }}>LINKS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((project, idx) => (
                <tr
                  key={project.slug}
                  data-entity="project"
                  data-project-slug={project.slug}
                  data-project-status={project.effectiveStatus}
                  data-project-featured={String(project.featured)}
                  data-project-hackathon={project.hackathon ?? ""}
                  onMouseEnter={() => playHoverTick()}
                >
                  <td className="pf-muted-cell">
                    {String(idx + 1).padStart(2, "0")}
                    {project.featured ? "★" : ""}
                  </td>
                  <td style={{ fontWeight: 600 }}>
                    <Link
                      href={`/projects/${project.slug}`}
                      className="pf-project-link"
                      data-cursor="OPEN"
                      onClick={() => playClick()}
                    >
                      {project.title.toUpperCase()}
                    </Link>
                  </td>
                  <td>
                    <span
                      className="pf-status-tag"
                      data-status={project.effectiveStatus}
                      data-field="status"
                    >
                      {project.effectiveStatus}
                    </span>
                  </td>
                  <td className="pf-muted-cell" data-field="hackathon">
                    {project.hackathon ?? "—"}
                  </td>
                  <td className="pf-muted-cell" data-field="tagline">
                    {project.tagline}
                  </td>
                  <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                    <span style={{ display: "inline-flex", gap: 12 }}>
                      <Link
                        href={`/projects/${project.slug}`}
                        onClick={() => playClick()}
                      >
                        [DOSSIER]
                      </Link>
                      {project.liveUrl && project.isLive ? (
                        <a
                          href={`/go/${project.slug}`}
                          rel="noopener noreferrer"
                          data-action="visit-live"
                          onClick={() => playClick()}
                        >
                          [LIVE ↗]
                        </a>
                      ) : null}
                      {project.repoUrl ? (
                        <a
                          href={project.repoUrl}
                          rel="noopener noreferrer"
                          data-action="visit-repo"
                          onClick={() => playClick()}
                        >
                          [REPO ↗]
                        </a>
                      ) : null}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
