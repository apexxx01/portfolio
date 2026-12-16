import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { SpiralGallery } from "@/components/spiral-gallery";
import { getProfile } from "@/lib/data/profile";
import { listProjects } from "@/lib/data/projects";
import { getLinkHealthSummary } from "@/lib/data/status";
import { listWriting } from "@/lib/data/writing";
import { buildBreadcrumbJsonLd, buildPersonJsonLd } from "@/lib/seo/jsonld";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const revalidate = 60;

export const metadata = buildPageMetadata({
  path: "/",
  title: "Shridhar Raikar (Apex)",
  description: "Shridhar Raikar (Apex), Bangalore — projects and writing.",
  ogBadge: "home",
});

export default async function HomePage() {
  const [{ profile }, allProjects, writingResult, { summary: health }] = await Promise.all([
    getProfile(),
    listProjects({ limit: 100, sort: "sortOrder", order: "asc" }),
    listWriting({ limit: 5 }),
    getLinkHealthSummary(),
  ]);

  const featuredCount = allProjects.items.filter((p) => p.featured).length;
  const hackathonCount = allProjects.items.filter((p) => p.hackathon !== null).length;

  return (
    <main data-page="home" className="pf-main pf-home">
      <JsonLd data={buildPersonJsonLd(profile)} />
      <JsonLd data={buildBreadcrumbJsonLd([{ name: "Home", path: "/" }])} />

      <section data-section="profile" className="pf-hero-grid pf-profile">
        <div>
          <p className="pf-eyebrow">
            <span className="pf-pulse-dot" data-state={health.overall} />
            <span>
              {profile.location} · LIVE BACKEND TELEMETRY · ⌘K COMMAND PALETTE
            </span>
          </p>

          <h1 className="pf-hero-title" data-field="name">
            {profile.name}
            <br />
            <span className="pf-hero-handle" data-field="handle">
              ({profile.handle})
            </span>
          </h1>

          <p
            data-field="bio"
            style={{
              maxWidth: 620,
              color: "var(--text-secondary)",
              fontSize: 16,
              lineHeight: 1.6,
              margin: 0,
            }}
          >
            {profile.bio}
          </p>

          <div className="pf-hero-meta">
            <Link href="/projects" className="pf-btn-primary" data-cursor="EXPLORE">
              EXPLORE ALL {allProjects.total} PROJECTS →
            </Link>
            <Link href="/contact" className="pf-btn-ghost" data-cursor="PING">
              INITIATE CONTACT
            </Link>
            <a href="/github" className="pf-chip" data-cursor="GH">
              GitHub ↗
            </a>
            <a href="/devto" className="pf-chip" data-cursor="DEV">
              dev.to ↗
            </a>
            <a href="/hf" className="pf-chip" data-cursor="HF">
              Hugging Face ↗
            </a>
            <a href="/kaggle" className="pf-chip" data-cursor="KGL">
              Kaggle ↗
            </a>
          </div>
        </div>

        <aside
          data-section="status-summary"
          data-health-overall={health.overall}
          className="pf-telemetry-panel pf-status-summary"
        >
          <div className="pf-telemetry-row">
            <span className="pf-telemetry-label">System Status</span>
            <span className="pf-telemetry-val" style={{ color: "var(--accent-ok)" }}>
              {health.overall.toUpperCase()} ({health.healthyCount}/{health.totalMonitored})
            </span>
          </div>
          <div className="pf-telemetry-row">
            <span className="pf-telemetry-label">Location</span>
            <span className="pf-telemetry-val" data-field="location">
              {profile.location}
            </span>
          </div>
          <div className="pf-telemetry-row">
            <span className="pf-telemetry-label">Indexed Projects</span>
            <span className="pf-telemetry-val">
              {allProjects.total} TOTAL · {featuredCount} FEATURED
            </span>
          </div>
          <div className="pf-telemetry-row">
            <span className="pf-telemetry-label">Hackathon Builds</span>
            <span className="pf-telemetry-val" style={{ color: "var(--accent-cyan)" }}>
              {hackathonCount} SHIPPED
            </span>
          </div>
          <div className="pf-telemetry-row">
            <span className="pf-telemetry-label">Public API</span>
            <a
              href="/api/v1/openapi.json"
              className="pf-telemetry-val"
              style={{ color: "var(--accent-acid)" }}
            >
              /api/v1/openapi.json ↗
            </a>
          </div>
        </aside>
      </section>

      <SpiralGallery
        projects={allProjects.items}
        title="INFINITE 3D ACTION SPIRAL"
        initialMode="helix"
      />

      <section
        data-section="recent-writing"
        className="pf-recent-writing"
        style={{ marginTop: 64 }}
      >
        <div className="pf-section-bar">
          <div>
            <p className="pf-eyebrow" style={{ marginBottom: 4 }}>
              {"//"} DEV.TO SYNC FEED · @apexdoesstuff
            </p>
            <h2 className="pf-section-heading">RECENT WRITING</h2>
          </div>
          <Link href="/writing" className="pf-btn-ghost" data-cursor="READ">
            ALL WRITING →
          </Link>
        </div>

        {writingResult.items.length === 0 ? (
          <div className="pf-panel" data-empty="writing">
            <p style={{ margin: 0, fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--text-secondary)" }}>
              No synced dev.to posts yet. Trigger <code>/api/cron/sync-devto</code> after connecting Postgres.
            </p>
          </div>
        ) : (
          <ul
            className="pf-matrix-grid pf-writing-list"
            style={{ listStyle: "none", padding: 0, margin: 0 }}
          >
            {writingResult.items.map((post) => (
              <li
                key={post.slug}
                data-entity="writing"
                data-writing-slug={post.slug}
                className="pf-matrix-card pf-writing-item"
              >
                <div>
                  <h3 className="pf-card-title" style={{ fontSize: 20 }}>
                    <Link href={`/writing/${post.slug}`} data-cursor="READ">
                      {post.title}
                    </Link>
                  </h3>
                  <p className="pf-card-tagline">{post.description}</p>
                </div>
                <div className="pf-card-actions">
                  <span>{post.publishedAt ? post.publishedAt.slice(0, 10) : "SYNCED"}</span>
                  <Link href={`/writing/${post.slug}`} style={{ color: "var(--accent-acid)" }}>
                    Read →
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
