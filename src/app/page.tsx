import Link from "next/link";
import { AsciiInfographics } from "@/components/ascii-infographics";
import { CortexWebGL } from "@/components/cortex-webgl";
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

      {/* FULL-BLEED 100VH REAL-TIME WEBGL CNS + INFINITE 3D SPIRAL + GLSL ASCII SHADER */}
      <CortexWebGL
        projects={allProjects.items}
        profileName={profile.name}
        profileHandle={profile.handle}
        profileLocation={profile.location}
        healthyCount={health.healthyCount}
        totalMonitored={health.totalMonitored}
      />

      {/* MONOCHROME ASCII INFOGRAPHIC ARCHITECTURE + 16-NODE SWISS SPEC LEDGER */}
      <AsciiInfographics projects={allProjects.items} health={health} />

      {/* SECTION 03: DISPATCHES & PERIPHERAL INDEX */}
      <div className="pf-main" style={{ paddingTop: 0 }}>
        <section data-section="recent-writing" className="pf-recent-writing">
          <div className="pf-section-header">
            <div>
              <p className="pf-section-index">
                SECTION 03 // DEV.TO SYNC FEED · @apexdoesstuff
              </p>
              <h2 className="pf-section-title">RECENT WRITING</h2>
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
                  fontSize: 12,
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
                    <td style={{ fontWeight: 600 }}>
                      <Link href={`/writing/${post.slug}`} data-cursor="READ">
                        {post.title}
                      </Link>
                    </td>
                    <td className="pf-muted-cell">{post.description}</td>
                    <td style={{ textAlign: "right" }}>
                      <Link href={`/writing/${post.slug}`}>[READ →]</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* SECTION 04: PROFILE & PERIPHERALS */}
        <section
          data-section="profile"
          className="pf-profile"
          style={{ marginTop: 64 }}
        >
          <div className="pf-infographic-grid">
            <div className="pf-infographic-cell">
              <div className="pf-infographic-label">
                <span>IDENTITY</span>
                <span data-field="location">{profile.location.toUpperCase()}</span>
              </div>
              <p
                data-field="bio"
                style={{
                  margin: 0,
                  fontFamily: "var(--font-mono)",
                  fontSize: 12,
                  lineHeight: 1.65,
                  color: "var(--ink-secondary)",
                }}
              >
                {profile.bio}
              </p>
              <Link href="/about" className="pf-btn-ghost">
                OPEN FULL DOSSIER →
              </Link>
            </div>

            <div
              className="pf-infographic-cell"
              data-section="status-summary"
              data-health-overall={health.overall}
            >
              <div className="pf-infographic-label">
                <span>PERIPHERAL CHANNELS</span>
                <span>VANITY /R/*</span>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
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
              <div className="pf-telemetry-kv" style={{ fontSize: 10 }}>
                <span>SYSTEM STATUS</span>
                <strong>
                  {health.overall.toUpperCase()} ({health.healthyCount}/
                  {health.totalMonitored})
                </strong>
              </div>
            </div>

            <div className="pf-infographic-cell">
              <div className="pf-infographic-label">
                <span>DIRECT TRANSMISSION</span>
                <span>RESEND + TURNSTILE</span>
              </div>
              <p
                style={{
                  margin: 0,
                  fontFamily: "var(--font-mono)",
                  fontSize: 12,
                  lineHeight: 1.65,
                  color: "var(--ink-secondary)",
                }}
              >
                RATE-LIMITED CONTACT ENDPOINT WITH ZOD VALIDATION, HONEYPOT,
                AND SERVER-SIDE DISPATCH.
              </p>
              <Link href="/contact" className="pf-btn-primary" data-cursor="PING">
                OPEN CONTACT CHANNEL →
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
