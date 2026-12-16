import { NextResponse } from "next/server";
import { getProfile } from "@/lib/data/profile";
import { listProjects } from "@/lib/data/projects";
import { listWriting } from "@/lib/data/writing";
import { getSiteUrl } from "@/lib/seo/metadata";

export const revalidate = 300;

export async function GET() {
  const siteUrl = getSiteUrl();
  const [{ profile }, writingResult, projectsResult] = await Promise.all([
    getProfile(),
    listWriting({ limit: 50 }),
    listProjects({ limit: 50 }),
  ]);

  const feed = {
    version: "https://jsonfeed.org/version/1.1",
    title: `${profile.name} (${profile.handle})`,
    home_page_url: siteUrl,
    feed_url: `${siteUrl}/feed.json`,
    description: profile.bio,
    authors: [{ name: profile.name, url: siteUrl }],
    items: [
      ...writingResult.items.map((post) => ({
        id: `${siteUrl}/writing/${post.slug}`,
        url: `${siteUrl}/writing/${post.slug}`,
        external_url: post.devtoUrl,
        title: post.title,
        summary: post.description,
        date_published: post.publishedAt ?? post.syncedAt,
        tags: post.tags,
      })),
      ...projectsResult.items.map((project) => ({
        id: `${siteUrl}/projects/${project.slug}`,
        url: `${siteUrl}/projects/${project.slug}`,
        external_url: project.liveUrl ?? project.repoUrl ?? undefined,
        title: project.title,
        summary: project.tagline,
        date_published: project.shippedAt ?? project.updatedAt,
        tags: project.tags,
      })),
    ],
  };

  return NextResponse.json(feed, {
    status: 200,
    headers: {
      "Content-Type": "application/feed+json; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=900",
    },
  });
}
