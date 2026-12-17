"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AsciiMasthead } from "@/components/ascii-masthead";
import { playClick, playHoverTick } from "@/lib/sound";

interface ContactShowcaseProps {
  healthyCount: number;
  totalMonitored: number;
  overallHealth: string;
}

const CAPABILITIES = [
  {
    idx: "01",
    label: "LANGUAGES",
    items: "Python / TypeScript / JavaScript / HTML / CSS",
  },
  {
    idx: "02",
    label: "INFRASTRUCTURE",
    items: "Git & GitHub Actions / Docker / Node.js / React / Vercel / QNX 8.0 / WebXR",
  },
  {
    idx: "03",
    label: "AI & AGENTS",
    items: "LLM Agents / MCP Servers / Prompt Injection Defences / Gemini API / Amazon Bedrock",
  },
  {
    idx: "04",
    label: "VERIFICATION",
    items: "pytest / Vitest / Held-out Test Sets / Confidence Intervals / Property Tests",
  },
];

const SOCIALS = [
  { idx: "01", name: "GITHUB", handle: "@apexxx01", href: "/github" as string | null, copy: null as string | null },
  { idx: "02", name: "LINKEDIN", handle: "shridhar-raikar", href: null as string | null, copy: "shridhar-raikar" },
  { idx: "03", name: "DEV.TO", handle: "@apexdoesstuff", href: "/devto" as string | null, copy: null as string | null },
  { idx: "04", name: "HUGGING FACE", handle: "@theundisputedgoat", href: "/hf" as string | null, copy: null as string | null },
  { idx: "05", name: "KAGGLE", handle: "@apex001", href: "/kaggle" as string | null, copy: null as string | null },
];

export function ContactShowcase({
  healthyCount,
  totalMonitored,
  overallHealth,
}: ContactShowcaseProps) {
  const [copied, setCopied] = useState<string | null>(null);
  const [istTime, setIstTime] = useState<string>("");

  useEffect(() => {
    const updateClock = () => {
      try {
        const fmt = new Intl.DateTimeFormat("en-IN", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }).format(new Date());
        setIstTime(fmt);
      } catch {
        setIstTime("");
      }
    };
    updateClock();
    const id = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(id);
  }, []);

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
      {/* UNIFIED 168PX FULL-WIDTH ASCII-PARTICLE MASTHEAD */}
      <div className="pf-section-masthead-wrap">
        <h2 className="pf-hero-display-name">
          <AsciiMasthead text="LET'S TALK" height={168} tracking={0.055} />
        </h2>
      </div>

      <div
        className="pf-main pf-contact-redesign"
        data-section="status-summary"
        data-health-overall={overallHealth}
      >
        {/* LIVE TELEMETRY & EDITORIAL STATEMENT BAR */}
        <div className="pf-contact-top-strip">
          <p className="pf-contact-statement" data-field="bio">
            Building AI security systems, deterministic infrastructure, and fast
            software in Bangalore. Reach out directly for collaborations,
            engineering roles, or hard problems.
          </p>
          <div className="pf-contact-meta-right">
            <span className="pf-contact-clock">
              ● BLR · {istTime || "IST"} IST
            </span>
            <span className="pf-contact-live-stat">
              {healthyCount}/{totalMonitored} DEPLOYMENTS LIVE
            </span>
          </div>
        </div>

        {/* MONUMENTAL KINETIC DIRECT CHANNELS (ZERO BOXES, HOVER SWEEP) */}
        <div className="pf-contact-channels">
          <button
            type="button"
            className="pf-channel-band"
            onMouseEnter={() => playHoverTick()}
            onClick={() => handleCopy("shridharraikar2008@gmail.com")}
          >
            <span className="pf-channel-tag">01 // DIRECT EMAIL</span>
            <span className="pf-channel-value">shridharraikar2008@gmail.com</span>
            <span className="pf-channel-cue">
              {copied === "shridharraikar2008@gmail.com" ? "COPIED ✓" : "COPY ↗"}
            </span>
          </button>

          <button
            type="button"
            className="pf-channel-band"
            onMouseEnter={() => playHoverTick()}
            onClick={() => handleCopy("+91 7996060888")}
          >
            <span className="pf-channel-tag">02 // DIRECT PHONE</span>
            <span className="pf-channel-value">+91 7996060888</span>
            <span className="pf-channel-cue">
              {copied === "+91 7996060888" ? "COPIED ✓" : "COPY ↗"}
            </span>
          </button>

          <Link
            href="/contact"
            className="pf-channel-band"
            onMouseEnter={() => playHoverTick()}
            onClick={() => playClick()}
          >
            <span className="pf-channel-tag">03 // MESSAGE FORM</span>
            <span className="pf-channel-value">Send a direct note</span>
            <span className="pf-channel-cue">OPEN →</span>
          </Link>
        </div>

        {/* HORIZONTAL SOCIAL & RESUME INDEX */}
        <div className="pf-contact-social-strip">
          {SOCIALS.map((s) =>
            s.href ? (
              <a
                key={s.name}
                href={s.href}
                className="pf-social-pill-free"
                onMouseEnter={() => playHoverTick()}
                onClick={() => playClick()}
              >
                <span className="pf-social-idx">{s.idx}</span>
                <span className="pf-social-name">{s.name}</span>
                <span className="pf-social-handle">{s.handle} ↗</span>
              </a>
            ) : (
              <button
                key={s.name}
                type="button"
                className="pf-social-pill-free"
                onMouseEnter={() => playHoverTick()}
                onClick={() => s.copy && handleCopy(s.copy)}
              >
                <span className="pf-social-idx">{s.idx}</span>
                <span className="pf-social-name">{s.name}</span>
                <span className="pf-social-handle">
                  {copied === s.copy ? "COPIED ✓" : s.handle}
                </span>
              </button>
            ),
          )}
          <a
            href="/resume"
            className="pf-social-pill-free pf-social-resume"
            onMouseEnter={() => playHoverTick()}
            onClick={() => playClick()}
          >
            <span className="pf-social-idx">06</span>
            <span className="pf-social-name">RESUME</span>
            <span className="pf-social-handle">PDF ↗</span>
          </a>
        </div>

        {/* COMPACT EDITORIAL CAPABILITIES INDEX (CLEAN INLINE ROWS, ZERO WALL-OF-TEXT) */}
        <div className="pf-capabilities-index">
          {CAPABILITIES.map((cap) => (
            <div key={cap.idx} className="pf-cap-row">
              <span className="pf-cap-label">
                {cap.idx} / {cap.label}
              </span>
              <span className="pf-cap-items">{cap.items}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
