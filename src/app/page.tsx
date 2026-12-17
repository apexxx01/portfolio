import Link from "next/link";
import { CortexWebGL } from "@/components/cortex-webgl";
import { InfiniteSpatialGallery } from "@/components/infinite-spatial-gallery";
import { JsonLd } from "@/components/json-ld";
import { KineticCortexBand } from "@/components/kinetic-cortex-band";
import { getProfile } from "@/lib/data/profile";
import { listProjects } from "@/lib/data/projects";
import { getLinkHealthSummary } from "@/lib/data/status";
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
  const [{ profile }, allProjects, { summary: health }] = await Promise.all([
    getProfile(),
    listProjects({ limit: 100, sort: "sortOrder", order: "asc" }),
    getLinkHealthSummary(),
  ]);

  return (
    <main data-page="home" className="pf-main-full pf-home">
      <JsonLd data={buildPersonJsonLd(profile)} />
      <JsonLd data={buildBreadcrumbJsonLd([{ name: "Home", path: "/" }])} />

      {/* 600VH SCROLL-DRIVEN VOLUMETRIC 3D CNS + LIVING SPECIMEN SPIRAL + GLSL ASCII SHADER */}
      <CortexWebGL
        projects={allProjects.items}
        profileName={profile.name}
        profileHandle={profile.handle}
        profileLocation={profile.location}
        healthyCount={health.healthyCount}
        totalMonitored={health.totalMonitored}
      />

      {/* LIVE 60FPS INTERACTIVE ASCII TOROIDAL NEURAL FIELD + SCROLL-LINKED COUNTER-RIBBONS */}
      <KineticCortexBand projects={allProjects.items} health={health} />

      {/* FULL-BLEED 100VH OMNIDIRECTIONAL 2D INFINITE SPATIAL ARCHIVE PORTAL */}
      <InfiniteSpatialGallery projects={allProjects.items} fullPage={false} />

      {/* MINIMAL IDENTITY & DIRECT CONTACT STRIP */}
      <div className="pf-main" style={{ paddingTop: 56, paddingBottom: 64 }}>
        <section data-section="profile" className="pf-profile">
          <div className="pf-open-infographics">
            <div className="pf-open-col">
              <div className="pf-open-label">
                <span>▛ IDENTITY</span>
                <span data-field="location">{profile.location.toUpperCase()}</span>
              </div>
              <p
                style={{
                  margin: 0,
                  fontSize: 13,
                  fontWeight: 500,
                  letterSpacing: "0.1em",
                  color: "var(--ink-peak)",
                }}
              >
                {profile.name.toUpperCase()} {"//"} {profile.handle.toUpperCase()}
              </p>
              <p
                data-field="bio"
                style={{
                  margin: 0,
                  fontSize: 11.5,
                  lineHeight: 1.7,
                  color: "var(--ink-secondary)",
                }}
              >
                {profile.bio}
              </p>
            </div>

            <div
              className="pf-open-col"
              data-section="status-summary"
              data-health-overall={health.overall}
            >
              <div className="pf-open-label">
                <span>DIRECT CONTACT</span>
                <span>BLR · IST</span>
              </div>
              <a
                href="tel:799606088"
                className="pf-inline-link"
                data-primary="true"
                style={{ width: "fit-content", fontSize: 13, letterSpacing: "0.14em" }}
              >
                TEL {"//"} 799606088
              </a>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px 18px", marginTop: 4 }}>
                <a href="/github" className="pf-chip" data-cursor="GH">
                  GITHUB /apexxx01 ↗
                </a>
                <a href="/devto" className="pf-chip" data-cursor="DEV">
                  DEV.TO /apexdoesstuff ↗
                </a>
                <a href="/hf" className="pf-chip" data-cursor="HF">
                  HF /theundisputedgoat ↗
                </a>
                <a href="/kaggle" className="pf-chip" data-cursor="KGL">
                  KAGGLE /apex001 ↗
                </a>
                <a href="/resume" className="pf-chip" data-cursor="CV">
                  RESUME ↗
                </a>
              </div>
            </div>

            <div className="pf-open-col">
              <div className="pf-open-label">
                <span>ARCHIVE &amp; TELEMETRY</span>
                <span>
                  {health.healthyCount}/{health.totalMonitored} LIVE
                </span>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginTop: 4 }}>
                <Link href="/projects" className="pf-btn-primary">
                  OPEN FULL-PAGE ARCHIVE →
                </Link>
                <Link href="/contact" className="pf-btn-ghost">
                  CONTACT CHANNEL →
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
