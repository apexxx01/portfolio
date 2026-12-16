import { JsonLd } from "@/components/json-ld";
import { getProfile } from "@/lib/data/profile";
import { listRedirects } from "@/lib/data/redirects";
import { buildBreadcrumbJsonLd, buildPersonJsonLd } from "@/lib/seo/jsonld";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const revalidate = 300;

export const metadata = buildPageMetadata({
  path: "/about",
  title: "About — Shridhar Raikar (Apex)",
  description: "About Shridhar Raikar (Apex), Bangalore.",
  ogBadge: "about",
});

export default async function AboutPage() {
  const [{ profile }, redirects] = await Promise.all([
    getProfile(),
    listRedirects(),
  ]);

  return (
    <main data-page="about" className="pf-main pf-about">
      <JsonLd data={buildPersonJsonLd(profile)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "About", path: "/about" },
        ])}
      />

      <header style={{ marginBottom: 32 }}>
        <p className="pf-eyebrow">{"//"} OPERATOR DOSSIER</p>
        <h1 className="pf-hero-title" style={{ fontSize: "clamp(36px, 5vw, 68px)" }}>
          ABOUT
        </h1>
      </header>

      <div className="pf-detail-grid">
        <section className="pf-panel" data-entity="profile">
          <div className="pf-telemetry-row">
            <span className="pf-telemetry-label">Name</span>
            <span className="pf-telemetry-val" data-field="name">
              {profile.name}
            </span>
          </div>
          <div className="pf-telemetry-row">
            <span className="pf-telemetry-label">Handle</span>
            <span className="pf-telemetry-val" style={{ color: "var(--accent-acid)" }} data-field="handle">
              {profile.handle}
            </span>
          </div>
          <div className="pf-telemetry-row">
            <span className="pf-telemetry-label">Location</span>
            <span className="pf-telemetry-val" data-field="location">
              {profile.location}
            </span>
          </div>
          <div style={{ paddingTop: 18 }}>
            <span className="pf-telemetry-label" style={{ display: "block", marginBottom: 8 }}>
              Bio
            </span>
            <p
              data-field="bio"
              style={{ margin: 0, color: "var(--text-secondary)", lineHeight: 1.7, fontSize: 15 }}
            >
              {profile.bio}
            </p>
          </div>
        </section>

        <aside style={{ display: "grid", gap: 20 }}>
          <section data-section="social-links" className="pf-panel pf-social-links">
            <h2 className="pf-section-heading" style={{ fontSize: 20, marginBottom: 14 }}>
              EXTERNAL PORTALS
            </h2>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 10 }}>
              {Object.entries(profile.socialLinks).map(([key, url]) =>
                url ? (
                  <li key={key} data-social={key}>
                    <a
                      href={url}
                      rel="noopener noreferrer"
                      className="pf-btn-ghost"
                      style={{ width: "100%", justifyContent: "space-between" }}
                      data-cursor="OPEN"
                    >
                      <span>{key.toUpperCase()}</span>
                      <span style={{ color: "var(--accent-acid)" }}>↗</span>
                    </a>
                  </li>
                ) : null,
              )}
            </ul>
          </section>

          <section data-section="vanity-redirects" className="pf-panel pf-vanity-redirects">
            <h2 className="pf-section-heading" style={{ fontSize: 20, marginBottom: 14 }}>
              VANITY REDIRECTS
            </h2>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 10, fontFamily: "var(--font-mono)", fontSize: 12 }}>
              {redirects
                .filter((r) => r.isActive)
                .map((r) => (
                  <li
                    key={r.slug}
                    data-redirect-slug={r.slug}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 8,
                      paddingBottom: 8,
                      borderBottom: "1px dashed var(--border-subtle)",
                    }}
                  >
                    <a href={`/${r.slug}`} style={{ color: "var(--accent-acid)" }}>
                      /{r.slug}
                    </a>
                    <span style={{ color: "var(--text-muted)", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {r.targetUrl}
                    </span>
                  </li>
                ))}
            </ul>
          </section>
        </aside>
      </div>
    </main>
  );
}
