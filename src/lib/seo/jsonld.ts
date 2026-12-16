import type { PublicProfile } from "@/lib/data/profile";
import type { PublicProject } from "@/lib/data/projects";
import type { PublicWritingPost } from "@/lib/data/writing";
import { getSiteUrl } from "@/lib/seo/metadata";

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function buildPersonJsonLd(profile: PublicProfile) {
  const siteUrl = getSiteUrl();
  const sameAs = Object.values(profile.socialLinks).filter(
    (v): v is string => typeof v === "string" && v.length > 0,
  );

  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.name,
    alternateName: profile.handle,
    url: siteUrl,
    homeLocation: {
      "@type": "Place",
      name: profile.location,
    },
    sameAs,
  };
}

export function buildProjectJsonLd(project: PublicProject, authorName: string) {
  const siteUrl = getSiteUrl();
  const url = `${siteUrl}/projects/${project.slug}`;
  const isSoftware = project.liveUrl !== null || project.repoUrl !== null;

  return {
    "@context": "https://schema.org",
    "@type": isSoftware ? "SoftwareApplication" : "CreativeWork",
    name: project.title,
    description: project.tagline,
    url,
    author: {
      "@type": "Person",
      name: authorName,
    },
    ...(project.liveUrl ? { applicationCategory: "DeveloperApplication" } : {}),
    ...(project.repoUrl ? { codeRepository: project.repoUrl } : {}),
    ...(project.tags.length > 0 ? { keywords: project.tags.join(", ") } : {}),
    ...(project.shippedAt ? { datePublished: project.shippedAt } : {}),
    ...(project.coverImageUrl ? { image: project.coverImageUrl } : {}),
  };
}

export function buildWritingJsonLd(post: PublicWritingPost, authorName: string) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    url: `${siteUrl}/writing/${post.slug}`,
    mainEntityOfPage: post.canonicalUrl ?? `${siteUrl}/writing/${post.slug}`,
    author: {
      "@type": "Person",
      name: authorName,
    },
    ...(post.publishedAt ? { datePublished: post.publishedAt } : {}),
    ...(post.tags.length > 0 ? { keywords: post.tags.join(", ") } : {}),
    ...(post.coverImageUrl ? { image: post.coverImageUrl } : {}),
  };
}

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${siteUrl}${item.path === "/" ? "" : item.path}`,
    })),
  };
}
