import { describe, expect, it } from "vitest";
import { parseEnv } from "@/lib/env";
import { SEED_PROFILE, SEED_PROJECTS, SEED_REDIRECTS } from "@/db/seed-data";

describe("env validation", () => {
  it("parses valid environment variables", () => {
    const env = parseEnv({
      NODE_ENV: "test",
      NEXT_PUBLIC_SITE_URL: "https://example.com",
      DATABASE_URL: "postgresql://user:pass@localhost:5432/portfolio",
      SESSION_SECRET: "a".repeat(32),
      IP_HASH_SECRET: "b".repeat(32),
      CRON_SECRET: "c".repeat(16),
      GITHUB_WEBHOOK_SECRET: "d".repeat(16),
      ADMIN_GITHUB_LOGIN: "apexxx01",
      ENABLE_LLMS_TXT: "true",
    });

    expect(env.ADMIN_GITHUB_LOGIN).toBe("apexxx01");
    expect(env.DEVTO_USERNAME).toBe("apexdoesstuff");
    expect(env.ENABLE_LLMS_TXT).toBe(true);
    expect(env.ENABLE_WEBMENTIONS).toBe(false);
  });

  it("fails loudly when required variables are missing or invalid", () => {
    expect(() =>
      parseEnv({
        NODE_ENV: "production",
        NEXT_PUBLIC_SITE_URL: "not-a-url",
        DATABASE_URL: "mysql://invalid",
        SESSION_SECRET: "short",
      }),
    ).toThrow(/Invalid environment configuration/);
  });
});

describe("seed data integrity", () => {
  it("contains exact profile and 16 projects with 6 featured", () => {
    expect(SEED_PROFILE.name).toBe("Shridhar Raikar");
    expect(SEED_PROFILE.handle).toBe("Apex");
    expect(SEED_PROFILE.location).toBe("Bangalore");
    expect(SEED_PROJECTS).toHaveLength(16);

    const featured = SEED_PROJECTS.filter((p) => p.featured).map((p) => p.title);
    expect(featured).toEqual([
      "OneOf",
      "Doppelgänger",
      "Chaperone",
      "Loci",
      "Imprimatur",
      "Jury",
    ]);

    const slugs = new Set(SEED_PROJECTS.map((p) => p.slug));
    expect(slugs.size).toBe(SEED_PROJECTS.length);

    const redirectSlugs = SEED_REDIRECTS.map((r) => r.slug);
    expect(redirectSlugs).toEqual(["github", "hf", "kaggle", "devto", "resume"]);
  });
});
