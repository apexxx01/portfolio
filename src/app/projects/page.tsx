import { draftMode } from "next/headers";
import { JsonLd } from "@/components/json-ld";
import { ProjectsExplorer } from "@/components/projects-explorer";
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

      <header style={{ marginBottom: 28 }}>
        <p className="pf-eyebrow">{"//"} FULL INDEX · FILTER · SPIN · LAUNCH</p>
        <h1 className="pf-hero-title" style={{ fontSize: "clamp(36px, 5vw, 68px)" }}>
          PROJECTS
        </h1>
        {includeDrafts ? (
          <p data-draft-mode="true" className="pf-chip pf-chip-accent">
            Draft preview enabled
          </p>
        ) : null}
      </header>

      <ProjectsExplorer projects={items} />
    </main>
  );
}
