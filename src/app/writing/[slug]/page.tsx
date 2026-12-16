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

      <p>
        <Link href="/writing" className="pf-back-link">
          Back to writing
        </Link>
      </p>

      <article data-entity="writing" className="pf-writing-article">
        <header>
          <h1 data-field="title">{post.title}</h1>
          {post.publishedAt ? (
            <time dateTime={post.publishedAt} data-field="publishedAt">
              {post.publishedAt}
            </time>
          ) : null}
          {post.readingTimeMinutes ? (
            <p data-field="readingTimeMinutes">{post.readingTimeMinutes} min read</p>
          ) : null}
          <p>
            <a href={post.devtoUrl} rel="noopener noreferrer" data-action="visit-devto">
              Original on dev.to
            </a>
          </p>
        </header>

        <section
          data-field="bodyMarkdown"
          className="pf-markdown"
          dangerouslySetInnerHTML={{ __html: renderedHtml }}
        />
      </article>
    </main>
  );
}
