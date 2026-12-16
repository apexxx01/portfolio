"use client";

import { useMemo, useState } from "react";
import { SpiralGallery } from "@/components/spiral-gallery";
import type { PublicProject } from "@/lib/data/projects";
import { playClick } from "@/lib/sound";

const STATUS_FILTERS = ["all", "live", "wip", "no-demo", "archived"] as const;

export function ProjectsExplorer({ projects }: { projects: PublicProject[] }) {
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]>("all");
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (featuredOnly && !p.featured) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        (p.hackathon?.toLowerCase().includes(q) ?? false) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [projects, statusFilter, featuredOnly, search]);

  return (
    <div>
      <div className="pf-filter-bar">
        <div style={{ flex: "1 1 240px", maxWidth: 360 }}>
          <input
            type="search"
            className="pf-input"
            placeholder="Filter by name, slug, hackathon, tag..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Filter projects"
          />
        </div>

        <div className="pf-mode-tabs" role="group" aria-label="Filter by status">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              className="pf-mode-tab"
              data-active={String(statusFilter === st)}
              onClick={() => {
                playClick();
                setStatusFilter(st);
              }}
            >
              {st}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="pf-hud-btn"
          style={
            featuredOnly
              ? { borderColor: "var(--accent-acid)", color: "var(--accent-acid)" }
              : undefined
          }
          onClick={() => {
            playClick();
            setFeaturedOnly((v) => !v);
          }}
        >
          ★ FEATURED ONLY
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="pf-panel">
          <p style={{ fontFamily: "var(--font-mono)", color: "var(--text-secondary)", margin: 0 }}>
            No projects match the current filter.
          </p>
        </div>
      ) : (
        <SpiralGallery
          projects={filtered}
          title={`PROJECTS ARCHIVE (${filtered.length})`}
          initialMode="helix"
        />
      )}
    </div>
  );
}
