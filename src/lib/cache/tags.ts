export const CACHE_TAGS = {
  projects: "projects",
  project: (slug: string) => `project:${slug}`,
  profile: "profile",
  writing: "writing",
  writingPost: (slug: string) => `writing:${slug}`,
  status: "status",
  redirects: "redirects",
  feeds: "feeds",
} as const;
