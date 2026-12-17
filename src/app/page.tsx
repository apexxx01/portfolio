import Link from "next/link";
import { AsciiInfographics } from "@/components/ascii-infographics";
import { CortexWebGL } from "@/components/cortex-webgl";
import { InfiniteArchive } from "@/components/infinite-archive";
import { JsonLd } from "@/components/json-ld";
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
  const [{ profile }, allProjects, writingResult, { summary: health }] =
    await Promise.all([
      getProfile(),
      listProjects({ limit: 100, sort: "sortOrder", order: "asc" }),
      listWriting({ limit: 5 }),
      getLinkHealthSummary(),
    ]);

  return (
    <main data-page="home" className="pf-main-full pf-home">
      <JsonLd data={buildPersonJsonLd(profile)} />
      <JsonLd data={buildBreadcrumbJsonLd([{ name: "Home", path: "/" }])} />

      {/* 460VH SCROLL-DRIVEN 3D CNS + COMPACT ACTION SPIRAL + GLSL ASCII SHADER */}
      <CortexWebGL
        projects={allProjects.items}
        profileName={profile.name}
        profileHandle={profile.handle}
        profileLocation={profile.location}
        healthyCount={health.healthyCount}
        totalMonitored={health.totalMonitored}
      />

      {/* KINETIC VELOCITY MARQUEE + BORDERLESS ASCII ARCHITECTURE SCHEMATICS */}
      <AsciiInfographics projects={allProjects.items} health={health} />

      {/* SEAMLESS INFINITE ARCHIVE GALLERY OF ALL 16 PROJECTS */}
      <InfiniteArchive
        projects={allProjects.items}
        heading="Infinite Archive"
        eyebrow="02 // CONTINUOUS LOOP GALLERY · DRAG, SCROLL, OR GLIDE"
      />

      {/* SECTION 03: DISPATCHES & BORDERLESS PERIPHERAL INDEX */}
      <div className="pf-main" style={{ paddingTop: 24 }}>
        <section data-section="recent-writing" className="pf-recent-writing">
          <div className="pf-section-header">
            <div>
              <p className="pf-section-index">
                03 // DEV.TO SYNC FEED · @apexdoesstuff
              </p>
              <h2 className="pf-section-title">Recent Writing</h2>
            </div>
            <Link href="/writing" className="pf-btn-ghost" data-cursor="READ">
              ALL WRITING →
            </Link>
          </div>

          {writingResult.items.length === 0 ? (
            <div className="pf-panel" data-empty="writing">
              <p
                style={{
                  margin: 0,
                  fontFamily: "var(--font-mono)",
                  fontSize: 11.5,
                  color: "var(--ink-secondary)",
                }}
              >
                NO SYNCED DEV.TO POSTS YET. TRIGGER{" "}
                <code>/api/cron/sync-devto</code> AFTER CONNECTING POSTGRES.
              </p>
            </div>
          ) : (
            <table className="pf-ledger pf-writing-list">
              <thead>
                <tr>
                  <th>DATE</th>
                  <th>TITLE</th>
                  <th>SUMMARY</th>
                  <th style={{ textAlign: "right" }}>OPEN</th>
                </tr>
              </thead>
              <tbody>
                {writingResult.items.map((post) => (
                  <tr
                    key={post.slug}
                    data-entity="writing"
                    data-writing-slug={post.slug}
                    className="pf-writing-item"
                  >
                    <td className="pf-muted-cell" style={{ whiteSpace: "nowrap" }}>
                      {post.publishedAt ? post.publishedAt.slice(0, 10) : "SYNCED"}
                    </td>
                    <td style={{ fontWeight: 400, color: "var(--ink-peak)" }}>
                      <Link href={`/writing/${post.slug}`} data-cursor="READ">
                        {post.title}
                      </Link>
                    </td>
                    <td className="pf-muted-cell">{post.description}</td>
                    <td style={{ textAlign: "right" }}>
                      <Link href={`/writing/${post.slug}`} className="pf-inline-link">
                        Read →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* SECTION 04: BORDERLESS PROFILE & PERIPHERALS */}
        <section
          data-section="profile"
          className="pf-profile"
          style={{ marginTop: 72 }}
        >
          <div className="pf-open-infographics">
            <div className="pf-open-col">
              <div className="pf-open-label">
                <span>IDENTITY</span>
                <span data-field="location">{profile.location.toUpperCase()}</span>
              </div>
              <p
                data-field="bio"
                style={{
                  margin: 0,
                  fontFamily: "var(--font-sans)",
                  fontSize: 13.5,
                  fontWeight: 300,
                  lineHeight: 1.7,
                  color: "var(--ink-secondary)",
                }}
              >
                {profile.bio}
              </p>
              <div style={{ marginTop: "auto", paddingTop: 12 }}>
                <Link href="/about" className="pf-btn-ghost">
                  OPEN FULL DOSSIER →
                </Link>
              </div>
            </div>

            <div
              className="pf-open-col"
              data-section="status-summary"
              data-health-overall={health.overall}
            >
              <div className="pf-open-label">
                <span>PERIPHERAL CHANNELS</span>
                <span>VANITY /R/*</span>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px 18px" }}>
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
              <div className="pf-open-label" style={{ marginTop: "auto", paddingTop: 12 }}>
                <span>SYSTEM STATUS</span>
                <span>
                  {health.overall.toUpperCase()} ({health.healthyCount}/
                  {health.totalMonitored})
                </span>
              </div>
            </div>

            <div className="pf-open-col">
              <div className="pf-open-label">
                <span>DIRECT TRANSMISSION</span>
                <span>RESEND + TURNSTILE</span>
              </div>
              <p
                style={{
                  margin: 0,
                  fontFamily: "var(--font-sans)",
                  fontSize: 13.5,
                  fontWeight: 300,
                  lineHeight: 1.7,
                  color: "var(--ink-secondary)",
                }}
              >
                Rate-limited contact endpoint with Zod validation, honeypot, and
                server-side dispatch.
              </p>
              <div style={{ marginTop: "auto", paddingTop: 12 }}>
                <Link href="/contact" className="pf-btn-primary" data-cursor="PING">
                  OPEN CONTACT CHANNEL →
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
