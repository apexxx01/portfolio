import type { MetadataRoute } from "next";
import { listProjects } from "@/lib/data/projects";
import { listWriting } from "@/lib/data/writing";
import { getSiteUrl } from "@/lib/seo/metadata";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const [projectsResult, writingResult] = await Promise.all([
    listProjects({ limit: 100 }),
    listWriting({ limit: 100 }),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, changeFrequency: "weekly", priority: 1.0 },
    { url: `${siteUrl}/projects`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${siteUrl}/writing`, changeFrequency: "daily", priority: 0.8 },
    { url: `${siteUrl}/about`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/contact`, changeFrequency: "monthly", priority: 0.6 },
  ];

  const projectRoutes: MetadataRoute.Sitemap = projectsResult.items.map((p) => ({
    url: `${siteUrl}/projects/${p.slug}`,
    lastModified: new Date(p.updatedAt),
    changeFrequency: "weekly",
    priority: p.featured ? 0.85 : 0.75,
  }));

  const writingRoutes: MetadataRoute.Sitemap = writingResult.items.map((post) => ({
    url: `${siteUrl}/writing/${post.slug}`,
    lastModified: post.publishedAt ? new Date(post.publishedAt) : new Date(post.syncedAt),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...projectRoutes, ...writingRoutes];
}
