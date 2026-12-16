import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { getProfile } from "@/lib/data/profile";
import { getFeaturedProjects } from "@/lib/data/projects";
import { getLinkHealthSummary } from "@/lib/data/status";
import { listWriting } from "@/lib/data/writing";
import { buildBreadcrumbJsonLd, buildPersonJsonLd } from "@/lib/seo/jsonld";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const revalidate = 60;

export const metadata = buildPageMetadata({
  path: "/",
  title: "Shridhar Raikar (Apex)",
  description: "Shridhar Raikar (Apex), Bangalore — projects and writing.",
  ogBadge: "home",
});

export default async function HomePage() {
  const [{ profile }, featured, writingResult, { summary: health }] = await Promise.all([
    getProfile(),
    getFeaturedProjects(),
    listWriting({ limit: 5 }),
    getLinkHealthSummary(),
  ]);

  return (
    <main data-page="home" className="pf-main pf-home">
      <JsonLd data={buildPersonJsonLd(profile)} />
      <JsonLd data={buildBreadcrumbJsonLd([{ name: "Home", path: "/" }])} />

      <section data-section="profile" className="pf-profile">
        <h1 data-field="name">{profile.name}</h1>
        <p data-field="handle">{profile.handle}</p>
        <p data-field="location">{profile.location}</p>
        <p data-field="bio">{profile.bio}</p>
      </section>

      <section data-section="featured-projects" className="pf-featured-projects">
        <h2>Featured Projects</h2>
        <ul className="pf-project-list">
          {featured.items.map((project) => (
            <li
              key={project.slug}
              data-entity="project"
              data-project-slug={project.slug}
              data-project-status={project.effectiveStatus}
              data-project-featured="true"
              className="pf-project-card"
            >
              <article>
                <h3>
                  <Link href={`/projects/${project.slug}`} className="pf-project-link">
                    {project.title}
                  </Link>
                </h3>
                <p data-field="tagline">{project.tagline}</p>
                <p data-field="status">{project.effectiveStatus}</p>
                {project.hackathon ? (
                  <p data-field="hackathon">{project.hackathon}</p>
                ) : null}
                {project.liveUrl && project.isLive ? (
                  <a
                    href={`/go/${project.slug}`}
                    rel="noopener noreferrer"
                    data-action="visit-live"
                    className="pf-live-link"
                  >
                    Live
                  </a>
                ) : null}
              </article>
            </li>
          ))}
        </ul>
        <p>
          <Link href="/projects" className="pf-all-projects-link">
            All projects
          </Link>
        </p>
      </section>

      <section data-section="recent-writing" className="pf-recent-writing">
        <h2>Recent Writing</h2>
        {writingResult.items.length === 0 ? (
          <p data-empty="writing">No synced posts yet.</p>
        ) : (
          <ul className="pf-writing-list">
            {writingResult.items.map((post) => (
              <li
                key={post.slug}
                data-entity="writing"
                data-writing-slug={post.slug}
                className="pf-writing-item"
              >
                <Link href={`/writing/${post.slug}`}>{post.title}</Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        data-section="status-summary"
        data-health-overall={health.overall}
        className="pf-status-summary"
      >
        <h2>Link Health</h2>
        <p>
          {health.overall} ({health.healthyCount}/{health.totalMonitored} healthy)
        </p>
      </section>
    </main>
  );
}
