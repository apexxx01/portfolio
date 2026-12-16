import type { Metadata } from "next";
import type { ReactNode } from "react";
import { BootIntro } from "@/components/boot-intro";
import { CommandPalette } from "@/components/command-palette";
import { CustomCursor } from "@/components/custom-cursor";
import { SingularityCanvas } from "@/components/singularity-canvas";
import { SiteHeader } from "@/components/site-header";
import { listProjects } from "@/lib/data/projects";
import { getLinkHealthSummary } from "@/lib/data/status";
import { buildPageMetadata } from "@/lib/seo/metadata";
import "./globals.css";

export const metadata: Metadata = buildPageMetadata({
  path: "/",
  title: "Shridhar Raikar (Apex)",
  description: "Portfolio of Shridhar Raikar (Apex) — Bangalore.",
});

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [{ summary: health }, projectsResult] = await Promise.all([
    getLinkHealthSummary(),
    listProjects({ limit: 100 }),
  ]);

  const paletteProjects = projectsResult.items.map((p) => ({
    slug: p.slug,
    title: p.title,
    status: p.effectiveStatus,
    hackathon: p.hackathon,
    liveUrl: p.liveUrl,
  }));

  return (
    <html lang="en">
      <body data-app="portfolio" className="pf-body">
        <SingularityCanvas />
        <div className="pf-film-overlay" aria-hidden="true" />
        <BootIntro />
        <CustomCursor />
        <CommandPalette projects={paletteProjects} />

        <SiteHeader
          healthyCount={health.healthyCount}
          totalMonitored={health.totalMonitored}
          overallHealth={health.overall}
        />

        {children}

        <footer data-region="footer" className="pf-footer">
          <div className="pf-footer-inner">
            <span>APEX // SHRIDHAR RAIKAR · BANGALORE · PRESS ⌘K ANYWHERE</span>
            <nav aria-label="Feeds and API" data-nav="footer" className="pf-footer-nav">
              <a href="/feed.xml" className="pf-footer-link">
                RSS
              </a>
              <a href="/feed.json" className="pf-footer-link">
                JSON Feed
              </a>
              <a href="/sitemap.xml" className="pf-footer-link">
                Sitemap
              </a>
              <a href="/api/v1/openapi.json" className="pf-footer-link">
                OpenAPI
              </a>
              <a href="/api/v1/status" className="pf-footer-link">
                Status
              </a>
              <a href="/admin" className="pf-footer-link">
                Admin
              </a>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
