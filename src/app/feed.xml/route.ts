import { NextResponse } from "next/server";
import { getProfile } from "@/lib/data/profile";
import { listProjects } from "@/lib/data/projects";
import { listWriting } from "@/lib/data/writing";
import { getSiteUrl } from "@/lib/seo/metadata";

export const revalidate = 300;

function escapeXml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const siteUrl = getSiteUrl();
  const [{ profile }, writingResult, projectsResult] = await Promise.all([
    getProfile(),
    listWriting({ limit: 50 }),
    listProjects({ limit: 50 }),
  ]);

  const items: string[] = [
    ...writingResult.items.map((post) => {
      const link = `${siteUrl}/writing/${post.slug}`;
      const pubDate = new Date(post.publishedAt ?? post.syncedAt).toUTCString();
      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <description>${escapeXml(post.description)}</description>
      <pubDate>${pubDate}</pubDate>
    </item>`;
    }),
    ...projectsResult.items.map((project) => {
      const link = `${siteUrl}/projects/${project.slug}`;
      const pubDate = new Date(project.shippedAt ?? project.updatedAt).toUTCString();
      return `    <item>
      <title>${escapeXml(project.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <description>${escapeXml(project.tagline)}</description>
      <pubDate>${pubDate}</pubDate>
    </item>`;
    }),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${profile.name} (${profile.handle})`)}</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>${escapeXml(profile.bio)}</description>
    <language>en</language>
    <atom:link href="${escapeXml(`${siteUrl}/feed.xml`)}" rel="self" type="application/rss+xml" />
${items.join("\n")}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=900",
    },
  });
}
