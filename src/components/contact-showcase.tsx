"use client";

import Link from "next/link";
import { useState } from "react";
import { AsciiMasthead } from "@/components/ascii-masthead";
import { playClick, playHoverTick } from "@/lib/sound";

interface ContactShowcaseProps {
  healthyCount: number;
  totalMonitored: number;
  overallHealth: string;
}

const STACK_COLUMNS = [
  {
    group: "LANGUAGES",
    items: ["Python", "TypeScript", "JavaScript", "HTML", "CSS"],
  },
  {
    group: "INFRASTRUCTURE",
    items: ["Git & GitHub Actions", "Docker", "Node.js", "React", "Vercel", "QNX 8.0", "WebXR"],
  },
  {
    group: "AI & AGENTS",
    items: ["LLM Agents", "MCP Servers", "Prompt Injection Defences", "Gemini API", "Amazon Bedrock"],
  },
  {
    group: "VERIFICATION",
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
      {/* DEDICATED FULL-WIDTH ASCII-PARTICLE MASTHEAD */}
      <div className="pf-section-masthead-wrap">
        <h2 className="pf-hero-display-name">
          <AsciiMasthead text="LET'S TALK" height={124} tracking={0.24} />
        </h2>
      </div>

      {/* COMPLETELY BOXLESS, BORDERLESS OPEN EDITORIAL CONTACT LAYOUT */}
      <div className="pf-main pf-contact-open">
        <div
          className="pf-contact-open-grid"
          data-section="status-summary"
          data-health-overall={overallHealth}
        >
          {/* LEFT: DIRECT CHANNELS (ZERO BOXES, ZERO SOLID BUTTONS) */}
          <div className="pf-contact-direct-col">
            <p className="pf-contact-eyebrow">BANGALORE, INDIA · AVAILABLE</p>
            <p className="pf-contact-lead" data-field="bio">
              Building AI security systems, deterministic infrastructure, and
              fast software. Reach out directly for collaborations, engineering
              roles, or hard problems.
            </p>

            <div className="pf-contact-big-links">
              <button
                type="button"
                className="pf-contact-big-link"
                onMouseEnter={() => playHoverTick()}
                onClick={() => handleCopy("shridharraikar2008@gmail.com")}
              >
                <span className="pf-contact-big-kicker">
                  EMAIL {copied === "shridharraikar2008@gmail.com" ? "· COPIED ✓" : "· CLICK TO COPY"}
                </span>
                <span className="pf-contact-big-val">shridharraikar2008@gmail.com</span>
              </button>

              <button
                type="button"
                className="pf-contact-big-link"
                onMouseEnter={() => playHoverTick()}
                onClick={() => handleCopy("+91 7996060888")}
              >
                <span className="pf-contact-big-kicker">
                  PHONE {copied === "+91 7996060888" ? "· COPIED ✓" : "· CLICK TO COPY"}
                </span>
                <span className="pf-contact-big-val">+91 7996060888</span>
              </button>
            </div>

            <div className="pf-contact-action-row">
              <Link
                href="/contact"
                className="pf-contact-text-cta"
                onClick={() => playClick()}
              >
                SEND A DIRECT MESSAGE →
              </Link>
              <a
                href="/resume"
                className="pf-inline-link"
                onClick={() => playClick()}
              >
                RESUME ↗
              </a>
            </div>
          </div>

          {/* RIGHT: SOCIALS & PRESENCE (OPEN, ZERO BORDERS) */}
          <div className="pf-contact-links-col">
            <p className="pf-contact-eyebrow">PROFILES &amp; CODE</p>
            <ul className="pf-contact-clean-list">
              <li>
                <a href="/github" className="pf-contact-clean-item" onMouseEnter={() => playHoverTick()}>
                  <span>GitHub</span>
                  <span>@apexxx01 ↗</span>
                </a>
              </li>
              <li>
                <button
                  type="button"
                  className="pf-contact-clean-item"
                  onMouseEnter={() => playHoverTick()}
                  onClick={() => handleCopy("shridhar-raikar")}
                >
                  <span>LinkedIn</span>
                  <span>{copied === "shridhar-raikar" ? "COPIED ✓" : "shridhar-raikar"}</span>
                </button>
              </li>
              <li>
                <a href="/devto" className="pf-contact-clean-item" onMouseEnter={() => playHoverTick()}>
                  <span>Dev.to</span>
                  <span>@apexdoesstuff ↗</span>
                </a>
              </li>
              <li>
                <a href="/hf" className="pf-contact-clean-item" onMouseEnter={() => playHoverTick()}>
                  <span>Hugging Face</span>
                  <span>@theundisputedgoat ↗</span>
                </a>
              </li>
              <li>
                <a href="/kaggle" className="pf-contact-clean-item" onMouseEnter={() => playHoverTick()}>
                  <span>Kaggle</span>
                  <span>@apex001 ↗</span>
                </a>
              </li>
            </ul>

            <p className="pf-resume-status" style={{ marginTop: 28 }}>
              ● {healthyCount}/{totalMonitored} DEPLOYMENTS LIVE
            </p>
          </div>
        </div>

        {/* BORDERLESS OPEN STACK MATRIX (ZERO TOP BORDERS, ZERO BOXES) */}
        <div className="pf-stack-matrix pf-stack-open">
          {STACK_COLUMNS.map((col) => (
            <div key={col.group} className="pf-stack-col-open">
              <p className="pf-stack-col-head">{col.group}</p>
              <ul className="pf-stack-col-list">
                {col.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
