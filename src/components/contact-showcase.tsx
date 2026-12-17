"use client";

import Link from "next/link";
import { useState } from "react";
import { playClick } from "@/lib/sound";

interface ContactShowcaseProps {
  healthyCount: number;
  totalMonitored: number;
  overallHealth: string;
}

const CONTACT_CHANNELS = [
  {
    label: "EMAIL",
    value: "shridharraikar2008@gmail.com",
    href: "/contact",
    copyValue: "shridharraikar2008@gmail.com",
    action: "OPEN CONTACT FORM →",
  },
  {
    label: "PHONE",
    value: "+91 7996060888",
    href: "/contact",
    copyValue: "+91 7996060888",
    action: "COPY NUMBER",
  },
  {
    label: "GITHUB",
    value: "@apexxx01",
    href: "/github",
    copyValue: "@apexxx01",
    action: "OPEN GITHUB ↗",
  },
  {
    label: "LINKEDIN",
    value: "shridhar-raikar",
    href: "/contact",
    copyValue: "shridhar-raikar",
    action: "COPY HANDLE",
  },
];

const SKILLS = [
  {
    group: "LANGUAGES",
    items: ["Python", "TypeScript", "JavaScript", "HTML", "CSS"],
  },
  {
    group: "TOOLS & INFRA",
    items: [
      "Git",
      "GitHub Actions",
      "Docker",
      "Node.js",
      "React",
      "Vercel",
      "QNX 8.0",
      "WebXR",
    ],
  },
  {
    group: "AI & AGENTS",
    items: [
      "LLM Agents",
      "MCP Servers",
      "Prompt Injection Defences",
      "Gemini API",
      "Amazon Bedrock",
    ],
  },
  {
    group: "TESTING",
    items: [
      "pytest",
      "Vitest",
      "Held-out Test Sets",
      "Confidence Intervals",
      "Property Tests",
    ],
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
      <div className="pf-main" style={{ paddingTop: 96, paddingBottom: 96 }}>
        {/* BOLD, UNMISSABLE CONTACT HEADER */}
        <div className="pf-contact-hero">
          <div>
            <p className="pf-contact-eyebrow">
              BANGALORE, INDIA · AVAILABLE FOR COLLABORATION
            </p>
            <h2 className="pf-contact-headline">Get in touch.</h2>
            <p className="pf-contact-lead" data-field="bio">
              Shridhar H Raikar — BTech Computer Science (Applied AI) at Polaris
              School of Technology, Bangalore (expected 2030). Building AI
              security systems, on-device ML tools, deterministic
              infrastructure, and mixed-reality software.
            </p>
          </div>

          <div
            className="pf-contact-cta-group"
            data-section="status-summary"
            data-health-overall={overallHealth}
          >
            <Link
              href="/contact"
              className="pf-btn-primary pf-btn-lg"
              onClick={() => playClick()}
            >
              SEND A MESSAGE →
            </Link>
            <button
              type="button"
              className="pf-btn-outline pf-btn-lg"
              onClick={() => handleCopy("shridharraikar2008@gmail.com")}
            >
              {copied === "shridharraikar2008@gmail.com"
                ? "EMAIL COPIED ✓"
                : "COPY EMAIL"}
            </button>
          </div>
        </div>

        {/* 4 HIGH-CONTRAST INTERACTIVE CONTACT CARDS */}
        <div className="pf-contact-grid">
          {CONTACT_CHANNELS.map((ch) => (
            <div key={ch.label} className="pf-contact-card">
              <div className="pf-contact-card-top">
                <span className="pf-contact-card-label">{ch.label}</span>
                <button
                  type="button"
                  className="pf-copy-btn"
                  onClick={() => handleCopy(ch.copyValue)}
                >
                  {copied === ch.copyValue ? "COPIED ✓" : "COPY"}
                </button>
              </div>
              <span className="pf-contact-card-value">{ch.value}</span>
              {ch.href === "/github" ? (
                <a
                  href={ch.href}
                  className="pf-contact-card-action"
                  onClick={() => playClick()}
                >
                  {ch.action}
                </a>
              ) : (
                <button
                  type="button"
                  className="pf-contact-card-action"
                  style={{ textAlign: "left" }}
                  onClick={() => handleCopy(ch.copyValue)}
                >
                  {copied === ch.copyValue ? "COPIED TO CLIPBOARD ✓" : ch.action}
                </button>
              )}
            </div>
          ))}
        </div>

        {/* RESUME CREDENTIALS: EDUCATION, SKILLS & AWARDS */}
        <div className="pf-resume-strip">
          <div className="pf-resume-block">
            <p className="pf-resume-label">EDUCATION</p>
            <h3 className="pf-resume-title">
              Polaris School of Technology, Bangalore
            </h3>
            <p className="pf-resume-text">
              BTech Computer Science (Applied AI) · First year, expected 2030
            </p>
            <p className="pf-resume-label" style={{ marginTop: 22 }}>
              AWARDS
            </p>
            <p className="pf-resume-text">
              7 gold medals, plus silver and bronze, in SOF Science and
              Mathematics Olympiads.
            </p>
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
              <span className="pf-resume-status">
                ● {healthyCount}/{totalMonitored} PROJECTS LIVE
              </span>
            </div>
          </div>

          <div className="pf-resume-skills">
            {SKILLS.map((s) => (
              <div key={s.group} className="pf-skill-group">
                <p className="pf-resume-label">{s.group}</p>
                <div className="pf-skill-tags">
                  {s.items.map((item) => (
                    <span key={item} className="pf-skill-tag">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
