import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPageMetadata({
  path: "/",
  title: "Shridhar Raikar (Apex)",
  description: "Portfolio of Shridhar Raikar (Apex) — Bangalore.",
});

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body data-app="portfolio" className="pf-body">
        <header data-region="header" className="pf-header">
          <nav aria-label="Primary" data-nav="primary" className="pf-nav">
            <ul className="pf-nav-list">
              <li>
                <Link href="/" data-nav-item="home" className="pf-nav-link">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/projects" data-nav-item="projects" className="pf-nav-link">
                  Projects
                </Link>
              </li>
              <li>
                <Link href="/writing" data-nav-item="writing" className="pf-nav-link">
                  Writing
                </Link>
              </li>
              <li>
                <Link href="/about" data-nav-item="about" className="pf-nav-link">
                  About
                </Link>
              </li>
              <li>
                <Link href="/contact" data-nav-item="contact" className="pf-nav-link">
                  Contact
                </Link>
              </li>
            </ul>
          </nav>
        </header>
        {children}
        <footer data-region="footer" className="pf-footer">
          <nav aria-label="Feeds and API" data-nav="footer" className="pf-footer-nav">
            <a href="/feed.xml" className="pf-footer-link">
              RSS
            </a>{" "}
            <a href="/feed.json" className="pf-footer-link">
              JSON Feed
            </a>{" "}
            <a href="/sitemap.xml" className="pf-footer-link">
              Sitemap
            </a>{" "}
            <a href="/api/v1/openapi.json" className="pf-footer-link">
              OpenAPI
            </a>{" "}
            <a href="/api/v1/status" className="pf-footer-link">
              Status
            </a>
          </nav>
        </footer>
      </body>
    </html>
  );
}
