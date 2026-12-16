import { revalidatePath, revalidateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { logger } from "@/lib/logger";

function safeRevalidateTag(tag: string): void {
  try {
    revalidateTag(tag);
  } catch (err) {
    logger.warn("revalidate_tag_skipped", { tag, err });
  }
}

function safeRevalidatePath(path: string): void {
  try {
    revalidatePath(path);
  } catch (err) {
    logger.warn("revalidate_path_skipped", { path, err });
  }
}

export function revalidateProject(slug: string, oldSlug?: string): string[] {
  const tags = [CACHE_TAGS.projects, CACHE_TAGS.project(slug), CACHE_TAGS.feeds, CACHE_TAGS.status];
  if (oldSlug && oldSlug !== slug) {
    tags.push(CACHE_TAGS.project(oldSlug));
  }
  for (const tag of tags) {
    safeRevalidateTag(tag);
  }

  safeRevalidatePath("/");
  safeRevalidatePath("/projects");
  safeRevalidatePath(`/projects/${slug}`);
  if (oldSlug && oldSlug !== slug) {
    safeRevalidatePath(`/projects/${oldSlug}`);
  }
  safeRevalidatePath("/sitemap.xml");
  safeRevalidatePath("/feed.xml");
  safeRevalidatePath("/feed.json");

  return tags;
}

export function revalidateProfile(): string[] {
  const tags = [CACHE_TAGS.profile, CACHE_TAGS.feeds];
  for (const tag of tags) {
    safeRevalidateTag(tag);
  }
  safeRevalidatePath("/");
  safeRevalidatePath("/about");
  safeRevalidatePath("/feed.xml");
  safeRevalidatePath("/feed.json");
  return tags;
}

export function revalidateWriting(slugs: string[] = []): string[] {
  const tags: string[] = [CACHE_TAGS.writing, CACHE_TAGS.feeds];
  for (const slug of slugs) {
    tags.push(CACHE_TAGS.writingPost(slug));
  }
  for (const tag of tags) {
    safeRevalidateTag(tag);
  }
  safeRevalidatePath("/");
  safeRevalidatePath("/writing");
  for (const slug of slugs) {
    safeRevalidatePath(`/writing/${slug}`);
  }
  safeRevalidatePath("/sitemap.xml");
  safeRevalidatePath("/feed.xml");
  safeRevalidatePath("/feed.json");
  return tags;
}

export function revalidateStatus(): string[] {
  const tags = [CACHE_TAGS.status, CACHE_TAGS.projects];
  for (const tag of tags) {
    safeRevalidateTag(tag);
  }
  safeRevalidatePath("/");
  safeRevalidatePath("/projects");
  return tags;
}

export function revalidateRedirects(): string[] {
  const tags = [CACHE_TAGS.redirects];
  for (const tag of tags) {
    safeRevalidateTag(tag);
  }
  safeRevalidatePath("/about");
  return tags;
}
