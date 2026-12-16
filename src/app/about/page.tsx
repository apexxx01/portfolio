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

      <h1>About</h1>
      <dl data-entity="profile" className="pf-profile-details">
        <dt>Name</dt>
        <dd data-field="name">{profile.name}</dd>
        <dt>Handle</dt>
        <dd data-field="handle">{profile.handle}</dd>
        <dt>Location</dt>
        <dd data-field="location">{profile.location}</dd>
        <dt>Bio</dt>
        <dd data-field="bio">{profile.bio}</dd>
      </dl>

      <section data-section="social-links" className="pf-social-links">
        <h2>Links</h2>
        <ul>
          {Object.entries(profile.socialLinks).map(([key, url]) =>
            url ? (
              <li key={key} data-social={key}>
                <a href={url} rel="noopener noreferrer">
                  {key}: {url}
                </a>
              </li>
            ) : null,
          )}
        </ul>
      </section>

      <section data-section="vanity-redirects" className="pf-vanity-redirects">
        <h2>Vanity Redirects</h2>
        <ul>
          {redirects
            .filter((r) => r.isActive)
            .map((r) => (
              <li key={r.slug} data-redirect-slug={r.slug}>
                <a href={`/${r.slug}`}>/{r.slug}</a> → {r.targetUrl}
              </li>
            ))}
        </ul>
      </section>
    </main>
  );
}
