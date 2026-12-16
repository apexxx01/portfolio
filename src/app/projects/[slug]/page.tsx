import type { Metadata } from "next";
import Link from "next/link";
import { draftMode } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { getProfile } from "@/lib/data/profile";
import { getProjectBySlug } from "@/lib/data/projects";
import { renderSafeMarkdown } from "@/lib/security/markdown";
import { buildBreadcrumbJsonLd, buildProjectJsonLd } from "@/lib/seo/jsonld";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const revalidate = 60;

const LANG_COLORS = ["#c8ff00", "#00f0ff", "#ff7a00", "#a78bfa", "#f472b6"];

export async function generateMetadata(context: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await context.params;
  const { isEnabled: includeDrafts } = await draftMode();
  const result = await getProjectBySlug(slug, { includeDrafts });

  if (result.kind !== "found") {
    return buildPageMetadata({
      path: `/projects/${slug}`,
      title: "Project — Not Found",
      description: "Project record unavailable.",
      noIndex: true,
    });
  }

  return buildPageMetadata({
    path: `/projects/${result.project.slug}`,
    title: `${result.project.title} — Shridhar Raikar (Apex)`,
    description: result.project.tagline || result.project.title,
    ogBadge: result.project.effectiveStatus,
  });
}

export default async function ProjectDetailPage(context: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await context.params;
  const { isEnabled: includeDrafts } = await draftMode();
  const [result, { profile }] = await Promise.all([
    getProjectBySlug(slug, { includeDrafts }),
    getProfile(),
  ]);

  if (result.kind === "redirect") {
    permanentRedirect(`/projects/${result.toSlug}`);
  }
  if (result.kind === "gone") {
    permanentRedirect(`/api/gone?path=${encodeURIComponent(`/projects/${slug}`)}`);
  }
  if (result.kind === "not_found") {
    notFound();
  }

  const { project } = result;
  const renderedHtml = renderSafeMarkdown(project.longDescription);

  const langEntries = Object.entries(project.github.languages ?? {});
  const totalLangBytes = langEntries.reduce((acc, [, bytes]) => acc + bytes, 0);

  return (
    <main
      data-page="project-detail"
      data-project-slug={project.slug}
      data-project-status={project.effectiveStatus}
      className="pf-main pf-project-detail"
    >
      <JsonLd data={buildProjectJsonLd(project, profile.name)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Projects", path: "/projects" },
          { name: project.title, path: `/projects/${project.slug}` },
        ])}
      />

      <nav
        aria-label="Breadcrumb"
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: 12,
          color: "var(--text-muted)",
          marginBottom: 20,
        }}
      >
        <Link href="/">Home</Link> / <Link href="/projects">Projects</Link> /{" "}
        <span style={{ color: "var(--accent-acid)" }}>{project.title}</span>
      </nav>

      <div className="pf-detail-grid">
        <article data-entity="project" className="pf-panel pf-project-article">
          <header style={{ borderBottom: "1px solid var(--border-subtle)", paddingBottom: 24 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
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
              {project.hackathon ? (
                <span className="pf-chip pf-chip-accent" data-field="hackathon">
                  ★ {project.hackathon}
                </span>
              ) : null}
              {project.featured ? <span className="pf-chip">FEATURED</span> : null}
            </div>

            <h1
              className="pf-hero-title"
              data-field="title"
              style={{ fontSize: "clamp(34px, 5vw, 68px)", marginBottom: 12 }}
            >
              {project.title}
            </h1>

            <p
              data-field="tagline"
              style={{ fontSize: 17, color: "var(--text-secondary)", margin: 0 }}
            >
              {project.tagline}
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 22 }}>
              {project.liveUrl && project.isLive ? (
                <a
                  href={`/go/${project.slug}`}
                  data-action="visit-live"
                  data-cursor="LAUNCH"
                  className="pf-btn-primary"
                >
                  LAUNCH LIVE (/go/{project.slug}) ↗
                </a>
              ) : null}
              {project.repoUrl ? (
                <a
                  href={project.repoUrl}
                  rel="noopener noreferrer"
                  data-action="visit-repo"
                  data-cursor="CODE"
                  className="pf-btn-ghost"
                >
                  GITHUB REPO ↗
                </a>
              ) : null}
              {project.writeupUrl ? (
                <a
                  href={project.writeupUrl}
                  rel="noopener noreferrer"
                  data-action="visit-writeup"
                  data-cursor="OPEN"
                  className="pf-btn-ghost"
                >
                  MODEL / WRITEUP ↗
                </a>
              ) : null}
              {project.demoVideoUrl ? (
                <a
                  href={project.demoVideoUrl}
                  rel="noopener noreferrer"
                  data-action="visit-demo"
                  className="pf-btn-ghost"
                >
                  DEMO VIDEO ↗
                </a>
              ) : null}
            </div>
          </header>

          <section
            data-field="longDescription"
            className="pf-markdown"
            style={{ marginTop: 24 }}
            dangerouslySetInnerHTML={{ __html: renderedHtml }}
          />
        </article>

        <aside className="pf-sticky-rail">
          <div className="pf-telemetry-panel">
            <div className="pf-telemetry-row">
              <span className="pf-telemetry-label">Link Health</span>
              <span
                className="pf-telemetry-val"
                style={{
                  color: project.health.isHealthy ? "var(--accent-ok)" : "var(--accent-danger)",
                }}
              >
                {project.health.isHealthy ? "HEALTHY" : "DEGRADED"}
              </span>
            </div>
            <div className="pf-telemetry-row">
              <span className="pf-telemetry-label">Slug</span>
              <span className="pf-telemetry-val">{project.slug}</span>
            </div>
            {project.github.stars !== null ? (
              <div className="pf-telemetry-row">
                <span className="pf-telemetry-label">GitHub Stars</span>
                <span className="pf-telemetry-val" data-field="githubStars">
                  ★ {project.github.stars}
                </span>
              </div>
            ) : null}
            {project.github.lastPushAt ? (
              <div className="pf-telemetry-row">
                <span className="pf-telemetry-label">Last Push</span>
                <span className="pf-telemetry-val" data-field="githubLastPushAt">
                  {project.github.lastPushAt.slice(0, 10)}
                </span>
              </div>
            ) : null}
            {project.health.lastCheckedAt ? (
              <div className="pf-telemetry-row">
                <span className="pf-telemetry-label">Last Health Check</span>
                <span className="pf-telemetry-val">
                  {project.health.lastCheckedAt.slice(0, 19).replace("T", " ")}Z
                </span>
              </div>
            ) : null}

            {totalLangBytes > 0 ? (
              <div style={{ display: "grid", gap: 8, paddingTop: 4 }}>
                <span className="pf-telemetry-label">Languages</span>
                <div className="pf-lang-bar">
                  {langEntries.slice(0, 5).map(([lang, bytes], i) => (
                    <div
                      key={lang}
                      title={`${lang}: ${Math.round((bytes / totalLangBytes) * 100)}%`}
                      style={{
                        width: `${(bytes / totalLangBytes) * 100}%`,
                        background: LANG_COLORS[i % LANG_COLORS.length],
                      }}
                    />
                  ))}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, fontSize: 11 }}>
                  {langEntries.slice(0, 5).map(([lang, bytes]) => (
                    <span key={lang} style={{ color: "var(--text-secondary)" }}>
                      {lang} {Math.round((bytes / totalLangBytes) * 100)}%
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {project.tags.length > 0 || project.techStack.length > 0 ? (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, paddingTop: 4 }}>
                {[...project.tags, ...project.techStack].map((t) => (
                  <span key={t} className="pf-chip">
                    {t}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </aside>
      </div>
    </main>
  );
}
