import type { Metadata } from "next";
import { getEnv } from "@/lib/env";

export interface PageSeoInput {
  path: string;
  title: string;
  description: string;
  ogType?: "website" | "article";
  ogBadge?: string;
  noIndex?: boolean;
}

export function getSiteUrl(): string {
  return getEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
}

export function buildOgImageUrl(params: {
  title: string;
  subtitle?: string;
  type?: string;
}): string {
  const siteUrl = getSiteUrl();
  const url = new URL("/api/og", siteUrl);
  url.searchParams.set("title", params.title);
  if (params.subtitle) {
    url.searchParams.set("subtitle", params.subtitle);
  }
  if (params.type) {
    url.searchParams.set("type", params.type);
  }
  return url.toString();
}

export function buildPageMetadata(input: PageSeoInput): Metadata {
  const siteUrl = getSiteUrl();
  const canonicalPath = input.path.startsWith("/") ? input.path : `/${input.path}`;
  const canonicalUrl = `${siteUrl}${canonicalPath === "/" ? "" : canonicalPath}`;
  const ogImage = buildOgImageUrl({
    title: input.title,
    subtitle: input.description,
    type: input.ogBadge ?? "portfolio",
  });

  return {
    metadataBase: new URL(siteUrl),
    title: input.title,
    description: input.description,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        en: canonicalUrl,
        "x-default": canonicalUrl,
      },
    },
    openGraph: {
      type: input.ogType ?? "website",
      url: canonicalUrl,
      title: input.title,
      description: input.description,
      images: [{ url: ogImage, width: 1200, height: 630, alt: input.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description: input.description,
      images: [ogImage],
    },
    ...(input.noIndex
      ? {
          robots: {
            index: false,
            follow: false,
          },
        }
      : {}),
  };
}
