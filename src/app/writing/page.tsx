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

      <h1>Writing</h1>
      {items.length === 0 ? (
        <p data-empty="writing">No synced posts yet.</p>
      ) : (
        <ul data-list="writing" className="pf-writing-list">
          {items.map((post) => (
            <li
              key={post.slug}
              data-entity="writing"
              data-writing-slug={post.slug}
              className="pf-writing-item"
            >
              <article>
                <h2>
                  <Link href={`/writing/${post.slug}`} className="pf-writing-link">
                    {post.title}
                  </Link>
                </h2>
                <p data-field="description">{post.description}</p>
                {post.publishedAt ? (
                  <time dateTime={post.publishedAt} data-field="publishedAt">
                    {post.publishedAt}
                  </time>
                ) : null}
                {post.tags.length > 0 ? (
                  <p data-field="tags">{post.tags.join(", ")}</p>
                ) : null}
              </article>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
