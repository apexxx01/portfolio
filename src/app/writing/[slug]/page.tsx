import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { getProfile } from "@/lib/data/profile";
import { getWritingBySlug } from "@/lib/data/writing";
import { renderSafeMarkdown } from "@/lib/security/markdown";
import { buildBreadcrumbJsonLd, buildWritingJsonLd } from "@/lib/seo/jsonld";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const revalidate = 300;

export async function generateMetadata(context: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await context.params;
  const result = await getWritingBySlug(slug);

  if (result.kind !== "found") {
    return buildPageMetadata({
      path: `/writing/${slug}`,
      title: "Writing — Not Found",
      description: "Post unavailable.",
      noIndex: true,
    });
  }

  return buildPageMetadata({
    path: `/writing/${result.post.slug}`,
    title: `${result.post.title} — Shridhar Raikar (Apex)`,
    description: result.post.description || result.post.title,
    ogType: "article",
    ogBadge: "writing",
  });
}

export default async function WritingDetailPage(context: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await context.params;
  const [result, { profile }] = await Promise.all([
    getWritingBySlug(slug),
    getProfile(),
  ]);

  if (result.kind === "gone") {
    permanentRedirect(`/api/gone?path=${encodeURIComponent(`/writing/${slug}`)}`);
  }
  if (result.kind === "not_found") {
    notFound();
  }

  const { post } = result;
  const renderedHtml = renderSafeMarkdown(post.bodyMarkdown);

  return (
    <main
      data-page="writing-detail"
      data-writing-slug={post.slug}
      className="pf-main pf-writing-detail"
    >
      <JsonLd data={buildWritingJsonLd(post, profile.name)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Writing", path: "/writing" },
          { name: post.title, path: `/writing/${post.slug}` },
        ])}
      />

      <nav
        aria-label="Breadcrumb"
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: 12,
          color: "var(--text-muted)",
          marginBottom: 20,
        }}
      >
        <Link href="/">Home</Link> / <Link href="/writing">Writing</Link> /{" "}
        <span style={{ color: "var(--accent-acid)" }}>{post.title}</span>
      </nav>

      <article data-entity="writing" className="pf-panel pf-writing-article" style={{ maxWidth: 880 }}>
        <header style={{ borderBottom: "1px solid var(--border-subtle)", paddingBottom: 24 }}>
          <h1
            className="pf-hero-title"
            data-field="title"
            style={{ fontSize: "clamp(30px, 4.5vw, 54px)", marginBottom: 14 }}
          >
            {post.title}
          </h1>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, fontFamily: "var(--font-mono)", fontSize: 12 }}>
            {post.publishedAt ? (
              <time dateTime={post.publishedAt} data-field="publishedAt" className="pf-chip">
                {post.publishedAt.slice(0, 10)}
              </time>
            ) : null}
            {post.readingTimeMinutes ? (
              <span data-field="readingTimeMinutes" className="pf-chip">
                {post.readingTimeMinutes} min read
              </span>
            ) : null}
            <a
              href={post.devtoUrl}
              rel="noopener noreferrer"
              data-action="visit-devto"
              className="pf-chip pf-chip-accent"
            >
              Original on dev.to ↗
            </a>
          </div>
        </header>

        <section
          data-field="bodyMarkdown"
          className="pf-markdown"
          style={{ marginTop: 24 }}
          dangerouslySetInnerHTML={{ __html: renderedHtml }}
        />
      </article>
    </main>
  );
}
