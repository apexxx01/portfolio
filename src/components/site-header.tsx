"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ScrambleText } from "@/components/scramble-text";
import { isSoundEnabled, playClick, setSoundEnabled } from "@/lib/sound";

interface SiteHeaderProps {
  healthyCount: number;
  totalMonitored: number;
  overallHealth: "operational" | "degraded" | "outage";
}

const NAV_ITEMS = [
  { href: "/", key: "home", label: "Home" },
  { href: "/projects", key: "projects", label: "Projects" },
  { href: "/writing", key: "writing", label: "Writing" },
  { href: "/about", key: "about", label: "About" },
  { href: "/contact", key: "contact", label: "Contact" },
];

export function SiteHeader({
  healthyCount,
  totalMonitored,
  overallHealth,
}: SiteHeaderProps) {
  const pathname = usePathname();
  const [sfx, setSfx] = useState(true);
  const [istTime, setIstTime] = useState("");

  useEffect(() => {
    setSfx(isSoundEnabled());
    const updateClock = () => {
      try {
        const formatted = new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }).format(new Date());
        setIstTime(`BLR ${formatted} IST`);
      } catch {
        setIstTime("BLR IST");
      }
    };
    updateClock();
    const id = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(id);
  }, []);

  const toggleSfx = () => {
    const next = !sfx;
    setSfx(next);
    setSoundEnabled(next);
    if (next) playClick();
  };

  const openPalette = () => {
    playClick();
    window.dispatchEvent(new CustomEvent("pf:open-cmdk"));
  };

  const replayIntro = () => {
    playClick();
    window.dispatchEvent(new CustomEvent("pf:replay-intro"));
  };

  return (
    <header data-region="header" className="pf-header">
      <div className="pf-header-inner">
        <Link href="/" className="pf-brand" data-cursor="HOME" onClick={() => playClick()}>
          <span className="pf-brand-glyph" aria-hidden="true">
            A/
          </span>
          <span>
            <span style={{ display: "block", lineHeight: 1 }}>APEX</span>
            <span className="pf-brand-sub">{istTime || "BLR // IST"}</span>
          </span>
        </Link>

        <nav aria-label="Primary" data-nav="primary" className="pf-nav">
          <ul className="pf-nav-list">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    data-nav-item={item.key}
                    data-active={String(active)}
                    data-cursor="GO"
                    className="pf-nav-link"
                    onClick={() => playClick()}
                  >
                    <ScrambleText text={item.label} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="pf-hud-controls">
          <Link
            href="/api/v1/status"
            className="pf-hud-btn"
            data-cursor="STATUS"
            title="Live Link Health Summary"
          >
            <span className="pf-pulse-dot" data-state={overallHealth} />
            <span>
              {healthyCount}/{totalMonitored} LIVE
            </span>
          </Link>

          <button
            type="button"
            className="pf-hud-btn"
            onClick={toggleSfx}
            data-cursor="AUDIO"
            aria-pressed={sfx}
          >
            SFX: {sfx ? "ON" : "OFF"}
          </button>

          <button
            type="button"
            className="pf-hud-btn"
            onClick={replayIntro}
            data-cursor="3D"
            title="Replay ASCII 3D Intro"
          >
            INTRO
          </button>

          <button
            type="button"
            className="pf-hud-btn"
            onClick={openPalette}
            data-cursor="CMD"
          >
            ⌘K
          </button>
        </div>
      </div>
    </header>
  );
}
