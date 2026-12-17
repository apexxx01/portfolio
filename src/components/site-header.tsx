"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  isSoundEnabled,
  playClick,
  playHoverTick,
  setSoundEnabled,
} from "@/lib/sound";

interface SiteHeaderProps {
  healthyCount: number;
  totalMonitored: number;
  overallHealth: string;
}

const NAV_ITEMS = [
  { href: "/", label: "HOME" },
  { href: "/projects", label: "ARCHIVE" },
  { href: "/writing", label: "WRITING" },
  { href: "/about", label: "ABOUT" },
];

export function SiteHeader({
  healthyCount,
  totalMonitored,
  overallHealth,
}: SiteHeaderProps) {
  const pathname = usePathname();
  const [sfxOn, setSfxOn] = useState(true);

  useEffect(() => {
    setSfxOn(isSoundEnabled());
  }, []);

  const toggleSound = () => {
    const next = !sfxOn;
    setSfxOn(next);
    setSoundEnabled(next);
    if (next) playClick();
  };

  const openCmdK = () => {
    playClick();
    window.dispatchEvent(new CustomEvent("pf:open-cmdk"));
  };

  return (
    <header data-region="header" className="pf-header">
      <div className="pf-header-inner">
        <Link
          href="/"
          className="pf-brand"
          data-cursor="HOME"
          onClick={() => playClick()}
        >
          <span>SHRIDHAR H RAIKAR</span>
        </Link>

        <nav aria-label="Primary" data-nav="primary" className="pf-nav-center">
          <ul className="pf-nav-list">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="pf-nav-link"
                    data-active={String(active)}
                    data-cursor="OPEN"
                    onMouseEnter={() => playHoverTick()}
                    onClick={() => playClick()}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="pf-hud-controls">
          <a
            href="/api/v1/status"
            className="pf-hud-btn"
            title="Live site status"
            onClick={() => playClick()}
          >
            <span className="pf-status-glyph" data-state={overallHealth} />
            <span>
              {healthyCount}/{totalMonitored}
            </span>
          </a>

          <button
            type="button"
            className="pf-hud-btn"
            data-active={String(sfxOn)}
            onClick={toggleSound}
            title="Toggle sound effects"
          >
            SFX:{sfxOn ? "ON" : "OFF"}
          </button>

          <button
            type="button"
            className="pf-hud-btn"
            onClick={openCmdK}
            data-cursor="CMD"
          >
            ⌘K
          </button>

          <Link
            href={pathname === "/" ? "#contact" : "/contact"}
            className="pf-nav-contact-cta"
            data-cursor="CONTACT"
            onClick={() => playClick()}
          >
            CONTACT ↗
          </Link>
        </div>
      </div>
    </header>
  );
}
