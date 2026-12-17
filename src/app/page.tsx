import { ContactShowcase } from "@/components/contact-showcase";
import { CortexWebGL } from "@/components/cortex-webgl";
import { InfiniteSpatialGallery } from "@/components/infinite-spatial-gallery";
import { JsonLd } from "@/components/json-ld";
import { getProfile } from "@/lib/data/profile";
import { listProjects } from "@/lib/data/projects";
import { getLinkHealthSummary } from "@/lib/data/status";
import { buildBreadcrumbJsonLd, buildPersonJsonLd } from "@/lib/seo/jsonld";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const revalidate = 60;

export const metadata = buildPageMetadata({
  path: "/",
  title: "Shridhar H Raikar — Portfolio",
  description:
    "Shridhar H Raikar — BTech CS (Applied AI) at Polaris School of Technology, Bangalore. Projects, systems, and contact.",
  ogBadge: "home",
});

export default async function HomePage() {
  const [{ profile }, allProjects, { summary: health }] = await Promise.all([
    getProfile(),
    listProjects({ limit: 100, sort: "sortOrder", order: "asc" }),
    getLinkHealthSummary(),
  ]);

  return (
    <main data-page="home" className="pf-main-full pf-home">
      <JsonLd data={buildPersonJsonLd(profile)} />
      <JsonLd data={buildBreadcrumbJsonLd([{ name: "Home", path: "/" }])} />

      {/* 600VH SCROLL-DRIVEN 3D SHOWCASE WITH 3 TOGGLABLE CONCEPTS + COMPACT GLASS CARDS */}
      <CortexWebGL
        projects={allProjects.items}
        profileName={profile.name}
        profileLocation={profile.location}
      />

      {/* FULL-BLEED 100VH OMNIDIRECTIONAL 2D INFINITE ARCHIVE */}
      <InfiniteSpatialGallery projects={allProjects.items} fullPage={false} />

      {/* BOLD, UNMISSABLE CONTACT & RESUME CREDENTIALS SHOWCASE */}
      <ContactShowcase
        healthyCount={health.healthyCount}
        totalMonitored={health.totalMonitored}
        overallHealth={health.overall}
      />
    </main>
  );
}
