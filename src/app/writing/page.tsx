import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { listWriting } from "@/lib/data/writing";
import { buildBreadcrumbJsonLd } from "@/lib/seo/jsonld";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const revalidate = 300;

export const metadata = buildPageMetadata({
  path: "/writing",
  title: "Writing — Shridhar Raikar (Apex)",
  description: "Posts synced from dev.to by Shridhar Raikar (Apex).",
  ogBadge: "writing",
});

export default async function WritingPage() {
  const { items } = await listWriting({ limit: 50 });

  return (
    <main data-page="writing" className="pf-main pf-writing">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Writing", path: "/writing" },
        ])}
      />

      <header style={{ marginBottom: 32 }}>
        <p className="pf-eyebrow">{"//"} SYNCED FROM DEV.TO · @apexdoesstuff</p>
        <h1 className="pf-hero-title" style={{ fontSize: "clamp(36px, 5vw, 68px)" }}>
          WRITING
        </h1>
      </header>

      {items.length === 0 ? (
        <div className="pf-panel" data-empty="writing">
          <p style={{ margin: 0, fontFamily: "var(--font-mono)", color: "var(--text-secondary)" }}>
            No synced posts yet.
          </p>
        </div>
      ) : (
        <ul
          data-list="writing"
          className="pf-matrix-grid pf-writing-list"
          style={{ listStyle: "none", padding: 0, margin: 0 }}
        >
          {items.map((post) => (
            <li
              key={post.slug}
              data-entity="writing"
              data-writing-slug={post.slug}
              className="pf-matrix-card pf-writing-item"
            >
              <div>
                <h2 className="pf-card-title" style={{ fontSize: 22 }}>
                  <Link
                    href={`/writing/${post.slug}`}
                    className="pf-writing-link"
                    data-cursor="READ"
                  >
                    {post.title}
                  </Link>
                </h2>
                <p className="pf-card-tagline" data-field="description">
                  {post.description}
                </p>
                {post.tags.length > 0 ? (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 12 }}>
                    {post.tags.map((t) => (
                      <span key={t} className="pf-chip" data-field="tags">
                        #{t}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="pf-card-actions">
                {post.publishedAt ? (
                  <time dateTime={post.publishedAt} data-field="publishedAt">
                    {post.publishedAt.slice(0, 10)}
                  </time>
                ) : (
                  <span>SYNCED</span>
                )}
                <Link href={`/writing/${post.slug}`} style={{ color: "var(--accent-acid)" }}>
                  Read →
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
