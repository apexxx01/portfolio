import { NextResponse } from "next/server";
import { getProfile } from "@/lib/data/profile";
import { listProjects } from "@/lib/data/projects";
import { listWriting } from "@/lib/data/writing";
import { getEnv } from "@/lib/env";
import { getSiteUrl } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!getEnv().ENABLE_LLMS_TXT) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const siteUrl = getSiteUrl();
  const [{ profile }, projectsResult, writingResult] = await Promise.all([
    getProfile(),
    listProjects({ limit: 100 }),
    listWriting({ limit: 50 }),
  ]);

  const lines: string[] = [
    `# ${profile.name} (${profile.handle})`,
    "",
    `> Location: ${profile.location}`,
    "",
    "## API & Feeds",
    `- OpenAPI: ${siteUrl}/api/v1/openapi.json`,
    `- Projects API: ${siteUrl}/api/v1/projects`,
    `- Status API: ${siteUrl}/api/v1/status`,
    `- RSS Feed: ${siteUrl}/feed.xml`,
    `- JSON Feed: ${siteUrl}/feed.json`,
    "",
    "## Projects",
    ...projectsResult.items.map(
      (p) =>
        `- [${p.title}](${siteUrl}/projects/${p.slug}) (${p.effectiveStatus})${p.hackathon ? ` — ${p.hackathon}` : ""}`,
    ),
  ];

  if (writingResult.items.length > 0) {
    lines.push("", "## Writing");
    for (const post of writingResult.items) {
      lines.push(`- [${post.title}](${siteUrl}/writing/${post.slug})`);
    }
  }

  return new NextResponse(`${lines.join("\n")}\n`, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=900",
    },
  });
}
