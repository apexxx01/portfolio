"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ScrambleText } from "@/components/scramble-text";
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
  { href: "/", label: "CORTEX" },
  { href: "/projects", label: "ARCHIVE" },
  { href: "/writing", label: "WRITING" },
  { href: "/about", label: "DOSSIER" },
  { href: "/contact", label: "CONTACT" },
];

export function SiteHeader({
  healthyCount,
  totalMonitored,
  overallHealth,
}: SiteHeaderProps) {
  const pathname = usePathname();
  const [sfxOn, setSfxOn] = useState(true);
  const [istTime, setIstTime] = useState("");

  useEffect(() => {
    setSfxOn(isSoundEnabled());

    const updateClock = () => {
      try {
        const fmt = new Intl.DateTimeFormat("en-IN", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }).format(new Date());
        setIstTime(`${fmt} IST`);
      } catch {
        setIstTime("BLR");
      }
    };
    updateClock();
    const id = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(id);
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

  const replayIntro = () => {
    playClick();
    window.dispatchEvent(new CustomEvent("pf:replay-intro"));
  };

  return (
    <header data-region="header" className="pf-header">
      <div className="pf-header-inner">
        <Link
          href="/"
          className="pf-brand"
          data-cursor="ROOT"
          onClick={() => playClick()}
        >
          <span className="pf-brand-mark" aria-hidden="true">
            A
          </span>
          <span>APEX // SHRIDHAR RAIKAR</span>
          <span className="pf-brand-meta">
            [BLR · {istTime || "IST"}]
          </span>
        </Link>

        <nav aria-label="Primary" data-nav="primary" style={{ height: "100%" }}>
          <ul className="pf-nav-list">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <li key={item.href} style={{ height: "100%" }}>
                  <Link
                    href={item.href}
                    className="pf-nav-link"
                    data-active={String(active)}
                    data-cursor="GOTO"
                    onMouseEnter={() => playHoverTick()}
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
          <a
            href="/api/v1/status"
            className="pf-hud-btn"
            title="Live link health status JSON"
            data-cursor="STATUS"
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
            title="Toggle procedural mechanical audio"
          >
            SFX:{sfxOn ? "ON" : "OFF"}
          </button>

          <button
            type="button"
            className="pf-hud-btn"
            onClick={replayIntro}
            title="Replay anatomical CNS boot sequence"
          >
            BOOT
          </button>

          <button
            type="button"
            className="pf-hud-btn"
            onClick={openCmdK}
            data-cursor="CMD"
          >
            ⌘K
          </button>
        </div>
      </div>
    </header>
  );
}
