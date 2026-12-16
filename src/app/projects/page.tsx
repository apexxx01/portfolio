import Link from "next/link";
import { draftMode } from "next/headers";
import { JsonLd } from "@/components/json-ld";
import { listProjects } from "@/lib/data/projects";
import { buildBreadcrumbJsonLd } from "@/lib/seo/jsonld";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const revalidate = 60;

export const metadata = buildPageMetadata({
  path: "/projects",
  title: "Projects — Shridhar Raikar (Apex)",
  description: "Projects built by Shridhar Raikar (Apex).",
  ogBadge: "projects",
});

export default async function ProjectsPage() {
  const { isEnabled: includeDrafts } = await draftMode();
  const { items } = await listProjects({ limit: 100, includeDrafts });

  return (
    <main data-page="projects" className="pf-main pf-projects">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Projects", path: "/projects" },
        ])}
      />

      <h1>Projects</h1>
      {includeDrafts ? <p data-draft-mode="true">Draft preview enabled</p> : null}

      <ul data-list="projects" className="pf-project-list">
        {items.map((project) => (
          <li
            key={project.slug}
            data-entity="project"
            data-project-slug={project.slug}
            data-project-status={project.effectiveStatus}
            data-project-featured={String(project.featured)}
            data-project-hackathon={project.hackathon ?? ""}
            className="pf-project-item"
          >
            <article>
              <h2>
                <Link href={`/projects/${project.slug}`} className="pf-project-link">
                  {project.title}
                </Link>
              </h2>
              <p data-field="tagline">{project.tagline}</p>
              <dl className="pf-project-meta">
                <dt>Status</dt>
                <dd data-field="status">{project.effectiveStatus}</dd>
                {project.hackathon ? (
                  <>
                    <dt>Hackathon</dt>
                    <dd data-field="hackathon">{project.hackathon}</dd>
                  </>
                ) : null}
                {project.github.stars !== null ? (
                  <>
                    <dt>Stars</dt>
                    <dd data-field="stars">{project.github.stars}</dd>
                  </>
                ) : null}
              </dl>
              <p className="pf-project-links">
                {project.liveUrl && project.isLive ? (
                  <a href={`/go/${project.slug}`} data-action="visit-live">
                    Live
                  </a>
                ) : null}{" "}
                {project.repoUrl ? (
                  <a href={project.repoUrl} rel="noopener noreferrer" data-action="visit-repo">
                    Repo
                  </a>
                ) : null}{" "}
                {project.writeupUrl ? (
                  <a
                    href={project.writeupUrl}
                    rel="noopener noreferrer"
                    data-action="visit-writeup"
                  >
                    Writeup
                  </a>
                ) : null}
              </p>
            </article>
          </li>
        ))}
      </ul>
    </main>
  );
}
