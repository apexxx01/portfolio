"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  isSoundEnabled,
  playClick,
  playHoverTick,
  playModeSwitch,
  setSoundEnabled,
} from "@/lib/sound";

interface SiteHeaderProps {
  healthyCount: number;
  totalMonitored: number;
  overallHealth: string;
}

type ConceptMode = "singularity" | "neural" | "monolith";
type ShaderMode = 0 | 1 | 2;

const NAV_ITEMS = [
  { href: "/", num: "01", label: "INDEX" },
  { href: "/projects", num: "02", label: "ARCHIVE" },
  { href: "/writing", num: "03", label: "WRITING" },
  { href: "/about", num: "04", label: "ABOUT" },
];

const CONCEPTS: Array<[ConceptMode, string]> = [
  ["singularity", "01 Singularity"],
  ["neural", "02 Neural Spiral"],
  ["monolith", "03 Monolith"],
];

const SHADERS: Array<[ShaderMode, string]> = [
  [0, "ASCII"],
  [1, "Dither"],
  [2, "3D Raw"],
];

export function SiteHeader({
  healthyCount,
  totalMonitored,
  overallHealth,
}: SiteHeaderProps) {
  const pathname = usePathname();
  const [sfxOn, setSfxOn] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [concept, setConcept] = useState<ConceptMode>("singularity");
  const [shader, setShader] = useState<ShaderMode>(0);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSfxOn(isSoundEnabled());
  }, []);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onKey);
    };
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

  const selectConcept = (next: ConceptMode) => {
    playModeSwitch();
    setConcept(next);
    window.dispatchEvent(new CustomEvent("pf:set-concept", { detail: next }));
  };

  const selectShader = (next: ShaderMode) => {
    playModeSwitch();
    setShader(next);
    window.dispatchEvent(new CustomEvent("pf:set-shader", { detail: next }));
  };

  const replayIntro = () => {
    playClick();
    setMenuOpen(false);
    window.dispatchEvent(new CustomEvent("pf:replay-intro"));
  };

  return (
    <header data-region="header" className="pf-header">
      <div className="pf-header-inner">
        <Link
          href="/"
          className="pf-brand-monogram"
          data-cursor="HOME"
          onClick={() => playClick()}
        >
          <span className="pf-brand-mark">APEX</span>
          <span className="pf-brand-sep">/</span>
          <span className="pf-brand-year">26</span>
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
                    <span className="pf-nav-num">{item.num}</span>
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="pf-hud-controls">
          <div ref={dropdownRef} className="pf-scene-wrap">
            <button
              type="button"
              className="pf-hud-btn"
              data-active={String(menuOpen)}
              aria-expanded={menuOpen}
              onClick={() => {
                playClick();
                setMenuOpen((v) => !v);
              }}
            >
              <span>SCENE</span>
              <span aria-hidden="true">{menuOpen ? "▴" : "▾"}</span>
            </button>

            {menuOpen ? (
              <div className="pf-scene-dropdown" role="menu">
                <p className="pf-dd-label">3D CONCEPT</p>
                {CONCEPTS.map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={concept === id}
                    className="pf-dd-item"
                    data-active={String(concept === id)}
                    onClick={() => selectConcept(id)}
                  >
                    <span>{label}</span>
                    {concept === id ? <span>●</span> : null}
                  </button>
                ))}

                <div className="pf-dd-divider" />
                <p className="pf-dd-label">SHADER MODE</p>
                {SHADERS.map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={shader === id}
                    className="pf-dd-item"
                    data-active={String(shader === id)}
                    onClick={() => selectShader(id)}
                  >
                    <span>{label}</span>
                    {shader === id ? <span>●</span> : null}
                  </button>
                ))}

                <div className="pf-dd-divider" />
                <button
                  type="button"
                  role="menuitem"
                  className="pf-dd-item"
                  onClick={toggleSound}
                >
                  <span>Sound FX</span>
                  <span>{sfxOn ? "ON" : "OFF"}</span>
                </button>
                <a
                  href="/api/v1/status"
                  role="menuitem"
                  className="pf-dd-item"
                  onClick={() => playClick()}
                >
                  <span>Deployments</span>
                  <span data-state={overallHealth}>
                    ● {healthyCount}/{totalMonitored}
                  </span>
                </a>
                <button
                  type="button"
                  role="menuitem"
                  className="pf-dd-item"
                  onClick={replayIntro}
                >
                  <span>Replay APEX Intro</span>
                  <span>↺</span>
                </button>
              </div>
            ) : null}
          </div>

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
            <span className="pf-status-glyph" aria-hidden="true" />
            <span>CONTACT ↗</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
