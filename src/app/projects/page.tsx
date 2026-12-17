import { draftMode } from "next/headers";
import { InfiniteSpatialGallery } from "@/components/infinite-spatial-gallery";
import { JsonLd } from "@/components/json-ld";
import { listProjects } from "@/lib/data/projects";
import { buildBreadcrumbJsonLd } from "@/lib/seo/jsonld";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const revalidate = 60;

export const metadata = buildPageMetadata({
  path: "/projects",
  title: "Infinite Archive — Shridhar Raikar (Apex)",
  description: "Full-page omnidirectional infinite project archive of Shridhar Raikar (Apex).",
  ogBadge: "projects",
});

export default async function ProjectsPage() {
  const { isEnabled: includeDrafts } = await draftMode();
  const { items } = await listProjects({ limit: 100, includeDrafts });

  return (
    <main data-page="projects" className="pf-main-full pf-projects">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Projects", path: "/projects" },
        ])}
      />
      <InfiniteSpatialGallery projects={items} fullPage />
    </main>
  );
}
