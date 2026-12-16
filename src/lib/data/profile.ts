import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { profile, type SocialLinks } from "@/db/schema";
import { SEED_PROFILE } from "@/db/seed-data";
import { withLkgFallback } from "@/lib/cache/lkg";

export interface PublicProfile {
  name: string;
  handle: string;
  location: string;
  bio: string;
  socialLinks: SocialLinks;
  updatedAt: string;
}

export async function getProfile(): Promise<{
  profile: PublicProfile;
  degraded: boolean;
}> {
  const { data, degraded } = await withLkgFallback<PublicProfile>(
    "profile:main",
    async () => {
      const db = getDb();
      const [row] = await db.select().from(profile).where(eq(profile.id, 1)).limit(1);
      if (!row) {
        return {
          name: SEED_PROFILE.name,
          handle: SEED_PROFILE.handle,
          location: SEED_PROFILE.location,
          bio: SEED_PROFILE.bio,
          socialLinks: SEED_PROFILE.socialLinks,
          updatedAt: new Date(0).toISOString(),
        };
      }
      return {
        name: row.name,
        handle: row.handle,
        location: row.location,
        bio: row.bio,
        socialLinks: row.socialLinks ?? {},
        updatedAt: row.updatedAt.toISOString(),
      };
    },
    () => ({
      name: SEED_PROFILE.name,
      handle: SEED_PROFILE.handle,
      location: SEED_PROFILE.location,
      bio: SEED_PROFILE.bio,
      socialLinks: SEED_PROFILE.socialLinks,
      updatedAt: new Date(0).toISOString(),
    }),
  );

  return { profile: data, degraded };
}
