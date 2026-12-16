"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { PublicProject } from "@/lib/data/projects";
import { playClick, playHoverTick } from "@/lib/sound";

interface ProjectsExplorerProps {
  projects: PublicProject[];
  initialStatus?: string;
  initialTag?: string;
  initialHackathon?: string;
  initialFeatured?: boolean;
}

export function ProjectsExplorer({
  projects,
  initialStatus,
  initialTag,
  initialHackathon,
  initialFeatured,
}: ProjectsExplorerProps) {
  const [query, setQuery] = useState(initialTag ?? initialHackathon ?? "");
  const [statusFilter, setStatusFilter] = useState<string>(initialStatus ?? "all");
  const [featuredOnly, setFeaturedOnly] = useState<boolean>(initialFeatured ?? false);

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

  return (
    <div>
      <div className="pf-filter-bar">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="FILTER BY TITLE, SLUG, HACKATHON, TAG..."
          className="pf-input"
          style={{ maxWidth: 380 }}
          aria-label="Filter projects"
        />

        <div className="pf-seg-group">
          {(["all", "live", "no-demo", "wip", "archived"] as const).map((status) => (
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

        <span
          style={{
            marginLeft: "auto",
            fontFamily: "var(--font-mono)",
            fontSize: 11,
            color: "var(--ink-secondary)",
            letterSpacing: "0.1em",
          }}
        >
          {filtered.length} / {projects.length} NODES
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="pf-panel" data-empty="projects">
          <p
            style={{
              margin: 0,
              fontFamily: "var(--font-mono)",
              fontSize: 12,
              color: "var(--ink-secondary)",
            }}
          >
            NO PROJECTS MATCH THE CURRENT FILTER.
          </p>
        </div>
      ) : (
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
      )}
    </div>
  );
}
