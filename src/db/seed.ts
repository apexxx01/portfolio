import { sql } from "drizzle-orm";
import { closeDb, getDb, type Database } from "@/db";
import { profile, projects, redirects } from "@/db/schema";
import { SEED_PROFILE, SEED_PROJECTS, SEED_REDIRECTS } from "@/db/seed-data";

export async function runSeed(db: Database = getDb()): Promise<{
  profileSeeded: boolean;
  projectsSeeded: number;
  redirectsSeeded: number;
}> {
  await db
    .insert(profile)
    .values({
      ...SEED_PROFILE,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: profile.id,
      set: {
        name: sql`excluded.name`,
        handle: sql`excluded.handle`,
        location: sql`excluded.location`,
        socialLinks: sql`excluded.social_links`,
        updatedAt: new Date(),
      },
    });

  for (const item of SEED_PROJECTS) {
    await db
      .insert(projects)
      .values(item)
      .onConflictDoUpdate({
        target: projects.slug,
        set: {
          title: sql`excluded.title`,
          status: sql`excluded.status`,
          featured: sql`excluded.featured`,
          sortOrder: sql`excluded.sort_order`,
          liveUrl: sql`excluded.live_url`,
          repoUrl: sql`excluded.repo_url`,
          repoIsPublic: sql`excluded.repo_is_public`,
          writeupUrl: sql`excluded.writeup_url`,
          hackathon: sql`excluded.hackathon`,
          updatedAt: new Date(),
        },
      });
  }

  for (const redirect of SEED_REDIRECTS) {
    await db
      .insert(redirects)
      .values(redirect)
      .onConflictDoUpdate({
        target: redirects.slug,
        set: {
          statusCode: sql`excluded.status_code`,
          description: sql`excluded.description`,
          updatedAt: new Date(),
        },
      });
  }

  return {
    profileSeeded: true,
    projectsSeeded: SEED_PROJECTS.length,
    redirectsSeeded: SEED_REDIRECTS.length,
  };
}

if (require.main === module) {
  runSeed()
    .then((summary) => {
      console.log("Seed complete:", summary);
    })
    .catch((err) => {
      console.error("Seed failed:", err);
      process.exit(1);
    })
    .finally(async () => {
      await closeDb();
    });
}
