"use client";

import Link from "next/link";
import { useState } from "react";
import { playClick, playHoverTick } from "@/lib/sound";

interface ContactShowcaseProps {
  healthyCount: number;
  totalMonitored: number;
  overallHealth: string;
}

const CONTACT_ROWS = [
  {
    index: "01",
    label: "EMAIL",
    value: "shridharraikar2008@gmail.com",
    href: null as string | null,
    copyValue: "shridharraikar2008@gmail.com",
    action: "COPY EMAIL",
  },
  {
    index: "02",
    label: "PHONE",
    value: "+91 7996060888",
    href: null as string | null,
    copyValue: "+91 7996060888",
    action: "COPY NUMBER",
  },
  {
    index: "03",
    label: "GITHUB",
    value: "@apexxx01",
    href: "/github",
    copyValue: "@apexxx01",
    action: "OPEN GITHUB ↗",
  },
  {
    index: "04",
    label: "LINKEDIN",
    value: "shridhar-raikar",
    href: null as string | null,
    copyValue: "shridhar-raikar",
    action: "COPY HANDLE",
  },
];

const STACK_COLUMNS = [
  {
    group: "01 / LANGUAGES",
    items: ["Python", "TypeScript", "JavaScript", "HTML", "CSS"],
  },
  {
    group: "02 / INFRASTRUCTURE",
    items: ["Git & GitHub Actions", "Docker", "Node.js", "React", "Vercel", "QNX 8.0", "WebXR"],
  },
  {
    group: "03 / AI & AGENTS",
    items: ["LLM Agents", "MCP Servers", "Prompt Injection Defences", "Gemini API", "Amazon Bedrock"],
  },
  {
    group: "04 / VERIFICATION",
    items: ["pytest", "Vitest", "Held-out Test Sets", "Confidence Intervals", "Property Tests"],
  },
];

export function ContactShowcase({
  healthyCount,
  totalMonitored,
  overallHealth,
}: ContactShowcaseProps) {
  const [copied, setCopied] = useState<string | null>(null);

  const handleCopy = async (val: string) => {
    playClick();
    try {
      await navigator.clipboard.writeText(val);
      setCopied(val);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      setCopied(null);
    }
  };

  return (
    <section
      id="contact"
      data-section="profile"
      className="pf-contact-showcase"
    >
      {/* FULL-BLEED APEX-STYLE BOLD MAXIMALIST MASTHEAD */}
      <div className="pf-section-masthead-wrap">
        <h2 className="pf-hero-display-name" aria-label="LET'S TALK.">
          <svg
            viewBox="0 0 1400 220"
            preserveAspectRatio="none"
            className="pf-section-masthead-svg"
            aria-hidden="true"
          >
            <text
              x="0"
              y="208"
              textLength="1400"
              lengthAdjust="spacingAndGlyphs"
              className="pf-hero-masthead-text"
            >
              LET&apos;S TALK.
            </text>
          </svg>
        </h2>
      </div>

      <div className="pf-main" style={{ paddingTop: 40, paddingBottom: 112 }}>
        {/* EDITORIAL INTRO + ACTIONS — ZERO BOXES */}
        <div className="pf-contact-hero">
          <div>
            <p className="pf-contact-eyebrow">BANGALORE, INDIA · DIRECT LINE</p>
            <p className="pf-contact-lead" data-field="bio">
              Building AI security systems, deterministic infrastructure, and
              fast software. Reach out directly for collaborations, engineering
              roles, or hard problems.
            </p>
          </div>

          <div
            className="pf-contact-cta-group"
            data-section="status-summary"
            data-health-overall={overallHealth}
          >
            <Link
              href="/contact"
              className="pf-btn-sharp"
              onClick={() => playClick()}
            >
              SEND A MESSAGE →
            </Link>
            <button
              type="button"
              className="pf-btn-hairline"
              onClick={() => handleCopy("shridharraikar2008@gmail.com")}
            >
              {copied === "shridharraikar2008@gmail.com"
                ? "EMAIL COPIED ✓"
                : "COPY EMAIL ↗"}
            </button>
          </div>
        </div>

        {/* FULL-WIDTH ARCHITECTURAL CONTACT LEDGER — INVERT ON HOVER, ZERO BOXES */}
        <div className="pf-contact-ledger">
          {CONTACT_ROWS.map((row) => {
            const isCopied = copied === row.copyValue;
            if (row.href) {
              return (
                <a
                  key={row.label}
                  href={row.href}
                  className="pf-contact-row"
                  onMouseEnter={() => playHoverTick()}
                  onClick={() => playClick()}
                >
                  <span className="pf-contact-row-idx">{row.index}</span>
                  <span className="pf-contact-row-label">{row.label}</span>
                  <span className="pf-contact-row-val">{row.value}</span>
                  <span className="pf-contact-row-act">{row.action}</span>
                </a>
              );
            }
            return (
              <button
                key={row.label}
                type="button"
                className="pf-contact-row"
                onMouseEnter={() => playHoverTick()}
                onClick={() => handleCopy(row.copyValue)}
              >
                <span className="pf-contact-row-idx">{row.index}</span>
                <span className="pf-contact-row-label">{row.label}</span>
                <span className="pf-contact-row-val">{row.value}</span>
                <span className="pf-contact-row-act">
                  {isCopied ? "COPIED TO CLIPBOARD ✓" : row.action}
                </span>
              </button>
            );
          })}
        </div>

        {/* BORDERLESS ARCHITECTURAL STACK MATRIX — ZERO PILL CHIPS, ZERO SOF CLUTTER */}
        <div className="pf-stack-matrix">
          {STACK_COLUMNS.map((col) => (
            <div key={col.group} className="pf-stack-col">
              <p className="pf-stack-col-head">{col.group}</p>
              <ul className="pf-stack-col-list">
                {col.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="pf-contact-footbar">
          <div className="pf-resume-links">
            <a href="/devto" className="pf-inline-link">
              DEV.TO ↗
            </a>
            <a href="/hf" className="pf-inline-link">
              HUGGING FACE ↗
            </a>
            <a href="/kaggle" className="pf-inline-link">
              KAGGLE ↗
            </a>
            <a href="/resume" className="pf-inline-link">
              RESUME ↗
            </a>
          </div>
          <span className="pf-resume-status">
            ● {healthyCount}/{totalMonitored} DEPLOYMENTS LIVE
          </span>
        </div>
      </div>
    </section>
  );
}
