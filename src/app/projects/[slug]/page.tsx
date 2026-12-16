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

      <p>
        <Link href="/projects" className="pf-back-link">
          Back to projects
        </Link>
      </p>

      <article data-entity="project" className="pf-project-article">
        <header>
          <h1 data-field="title">{project.title}</h1>
          <p data-field="tagline">{project.tagline}</p>
        </header>

        <dl className="pf-project-meta">
          <dt>Status</dt>
          <dd data-field="status">{project.effectiveStatus}</dd>
          <dt>Featured</dt>
          <dd data-field="featured">{String(project.featured)}</dd>
          {project.hackathon ? (
            <>
              <dt>Hackathon</dt>
              <dd data-field="hackathon">{project.hackathon}</dd>
            </>
          ) : null}
          {project.tags.length > 0 ? (
            <>
              <dt>Tags</dt>
              <dd data-field="tags">{project.tags.join(", ")}</dd>
            </>
          ) : null}
          {project.techStack.length > 0 ? (
            <>
              <dt>Tech Stack</dt>
              <dd data-field="techStack">{project.techStack.join(", ")}</dd>
            </>
          ) : null}
          {project.github.stars !== null ? (
            <>
              <dt>GitHub Stars</dt>
              <dd data-field="githubStars">{project.github.stars}</dd>
            </>
          ) : null}
          {project.github.lastPushAt ? (
            <>
              <dt>Last Push</dt>
              <dd data-field="githubLastPushAt">{project.github.lastPushAt}</dd>
            </>
          ) : null}
        </dl>

        <nav aria-label="Project links" className="pf-project-links">
          <ul>
            {project.liveUrl && project.isLive ? (
              <li>
                <a href={`/go/${project.slug}`} data-action="visit-live">
                  Live site ({project.liveUrl})
                </a>
              </li>
            ) : null}
            {project.repoUrl ? (
              <li>
                <a href={project.repoUrl} rel="noopener noreferrer" data-action="visit-repo">
                  Repository ({project.repoUrl})
                </a>
              </li>
            ) : null}
            {project.demoVideoUrl ? (
              <li>
                <a
                  href={project.demoVideoUrl}
                  rel="noopener noreferrer"
                  data-action="visit-demo"
                >
                  Demo video
                </a>
              </li>
            ) : null}
            {project.writeupUrl ? (
              <li>
                <a
                  href={project.writeupUrl}
                  rel="noopener noreferrer"
                  data-action="visit-writeup"
                >
                  Writeup / Model
                </a>
              </li>
            ) : null}
          </ul>
        </nav>

        <section
          data-field="longDescription"
          className="pf-markdown"
          dangerouslySetInnerHTML={{ __html: renderedHtml }}
        />
      </article>
    </main>
  );
}
