"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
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
    items: ["Python", "TypeScript", "JavaScript", "HTML", "CSS"],
  },
  {
    idx: "02",
    label: "INFRASTRUCTURE",
    items: [
      "Git & GitHub Actions",
      "Docker",
      "Node.js",
      "React",
      "Vercel",
      "QNX 8.0",
      "WebXR",
    ],
  },
  {
    idx: "03",
    label: "AI & AGENTS",
    items: [
      "LLM Agents",
      "MCP Servers",
      "Prompt Injection Defences",
      "Gemini API",
      "Amazon Bedrock",
    ],
  },
  {
    idx: "04",
    label: "VERIFICATION",
    items: [
      "pytest",
      "Vitest",
      "Held-out Test Sets",
      "Confidence Intervals",
      "Property Tests",
    ],
  },
];

const SOCIALS = [
  { idx: "01", name: "GITHUB", handle: "@apexxx01", href: "/github" as string | null, copy: null as string | null },
  { idx: "02", name: "LINKEDIN", handle: "shridhar-raikar", href: null as string | null, copy: "shridhar-raikar" },
  { idx: "03", name: "DEV.TO", handle: "@apexdoesstuff", href: "/devto" as string | null, copy: null as string | null },
  { idx: "04", name: "HUGGING FACE", handle: "@theundisputedgoat", href: "/hf" as string | null, copy: null as string | null },
  { idx: "05", name: "KAGGLE", handle: "@apex001", href: "/kaggle" as string | null, copy: null as string | null },
  { idx: "06", name: "RESUME", handle: "PDF", href: "/resume" as string | null, copy: null as string | null },
];

const GLOBE_RAMP = [".", ":", "-", "+", "0", "8", "#", "@"];

/**
 * Interactive 3D ASCII Orbital Signal Globe locked on Bangalore (12.97°N, 77.59°E).
 * Responds to pointer drag and hover, matching the portfolio's live ASCII engine.
 */
function AsciiSignalGlobe() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Precompute latitude/longitude lattice points + Bangalore beacon
    const pts: { x: number; y: number; z: number; isBeacon?: boolean }[] = [];
    const latBands = 11;
    const lonSteps = 26;
    for (let i = 1; i < latBands; i += 1) {
      const lat = -Math.PI * 0.5 + (i / latBands) * Math.PI;
      const y = Math.sin(lat);
      const r = Math.cos(lat);
      const count = Math.max(10, Math.round(lonSteps * r));
      for (let j = 0; j < count; j += 1) {
        const lon = (j / count) * Math.PI * 2;
        pts.push({ x: Math.cos(lon) * r, y, z: Math.sin(lon) * r });
      }
    }
    // Meridian arcs
    for (let m = 0; m < 6; m += 1) {
      const lon = (m / 6) * Math.PI;
      for (let k = 0; k < 20; k += 1) {
        const a = (k / 20) * Math.PI * 2;
        pts.push({
          x: Math.cos(a) * Math.cos(lon),
          y: Math.sin(a),
          z: Math.cos(a) * Math.sin(lon),
        });
      }
    }
    // Bangalore beacon (12.97°N, 77.59°E)
    const blrLat = (12.97 * Math.PI) / 180;
    const blrLon = (77.59 * Math.PI) / 180;
    pts.push({
      x: Math.cos(blrLat) * Math.cos(blrLon),
      y: Math.sin(blrLat),
      z: Math.cos(blrLat) * Math.sin(blrLon),
      isBeacon: true,
    });

    let rotY = -0.8;
    let rotX = 0.24;
    let targetRotX = 0.24;
    let dragVelY = 0;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let rafId = 0;

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const w = Math.max(240, Math.floor(r.width));
      const h = Math.max(240, Math.floor(r.height));
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      if (dragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        rotY += dx * 0.01;
        targetRotX = Math.max(-0.9, Math.min(0.9, targetRotX + dy * 0.008));
        dragVelY = dx * 0.0025;
      } else {
        const ny = (e.clientY - r.top) / Math.max(1, r.height) - 0.5;
        targetRotX = 0.22 + ny * 0.42;
      }
    };
    const onUp = () => {
      dragging = false;
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    const tick = (now: number) => {
      const t = now * 0.001;
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const radius = Math.min(w, h) * 0.41;

      if (!dragging && !reduced) {
        rotY += 0.0045 + dragVelY;
        dragVelY *= 0.94;
      }
      rotX += (targetRotX - rotX) * 0.08;

      ctx.clearRect(0, 0, w, h);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      // Subtle outer orbital ring
      ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx, cy, radius * 1.16, radius * 0.32, -0.24, 0, Math.PI * 2);
      ctx.stroke();

      // Project and depth-sort ASCII points
      const projected: { sx: number; sy: number; z: number; isBeacon?: boolean }[] = [];
      for (const p of pts) {
        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.x * sinY + p.z * cosY;
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = p.y * sinX + z1 * cosX;
        const persp = 2.6 / (2.6 - z2 * 0.72);
        projected.push({
          sx: cx + x1 * radius * persp,
          sy: cy - y2 * radius * persp,
          z: z2,
          isBeacon: p.isBeacon,
        });
      }
      projected.sort((a, b) => a.z - b.z);

      for (const pt of projected) {
        const depth = (pt.z + 1) * 0.5; // 0 (back) .. 1 (front)
        if (pt.isBeacon) {
          if (pt.z > -0.25) {
            const pulse = 6 + ((t * 22) % 22);
            const pulseAlpha = Math.max(0, 1 - pulse / 28) * 0.75;
            ctx.strokeStyle = `rgba(255, 255, 255, ${pulseAlpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(pt.sx, pt.sy, pulse, 0, Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = "#ffffff";
            ctx.font = '700 11px "IBM Plex Mono", monospace';
            ctx.fillText("◈", pt.sx, pt.sy);
            ctx.font = '600 9px "IBM Plex Mono", monospace';
            ctx.fillText("BLR", pt.sx + 20, pt.sy - 8);
          }
          continue;
        }

        const idx = Math.min(
          GLOBE_RAMP.length - 1,
          Math.max(0, Math.floor(depth * GLOBE_RAMP.length)),
        );
        const alpha = 0.14 + depth * 0.82;
        const fontSize = Math.round(8 + depth * 3);
        ctx.font = `600 ${fontSize}px "IBM Plex Mono", monospace`;
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
        ctx.fillText(GLOBE_RAMP[idx] ?? ".", pt.sx, pt.sy);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
    };
  }, []);

  return (
    <div className="pf-globe-wrap" data-cursor="DRAG">
      <canvas ref={canvasRef} className="pf-globe-canvas" aria-hidden="true" />
      <div className="pf-globe-caption">
        <span>12.9716° N · 77.5946° E</span>
        <span>DRAG TO ORBIT</span>
      </div>
    </div>
  );
}

export function ContactShowcase({
  healthyCount,
  totalMonitored,
  overallHealth,
}: ContactShowcaseProps) {
  const [copied, setCopied] = useState<string | null>(null);
  const [istTime, setIstTime] = useState<string>("");

  // Inline borderless quick-transmission composer state
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [senderMessage, setSenderMessage] = useState("");
  const [websiteTrap, setWebsiteTrap] = useState("");
  const [txStatus, setTxStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [txError, setTxError] = useState<string | null>(null);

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

  const handleTransmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    playClick();
    setTxError(null);

    if (!senderName.trim() || !senderEmail.trim() || senderMessage.trim().length < 5) {
      setTxStatus("error");
      setTxError("Enter your name, email, and a message (5+ chars).");
      return;
    }

    setTxStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: senderName.trim(),
          email: senderEmail.trim(),
          subject: "Portfolio Direct Transmission",
          message: senderMessage.trim(),
          website: websiteTrap,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as
          | { error?: { message?: string } }
          | null;
        throw new Error(data?.error?.message || "Unable to transmit right now.");
      }
      setTxStatus("sent");
      setSenderName("");
      setSenderEmail("");
      setSenderMessage("");
    } catch (err) {
      setTxStatus("error");
      setTxError(
        err instanceof Error ? err.message : "Unable to transmit right now.",
      );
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
          <AsciiMasthead text="LET'S TALK" height={168} />
        </h2>
      </div>

      <div
        className="pf-main pf-contact-stage"
        data-section="status-summary"
        data-health-overall={overallHealth}
      >
        {/* LIVE TELEMETRY RIBBON */}
        <div className="pf-contact-ribbon">
          <span className="pf-ribbon-item pf-ribbon-hot">
            <span className="pf-pulse-dot" aria-hidden="true" />
            AVAILABLE FOR ROLES &amp; COLLABORATIONS
          </span>
          <span className="pf-ribbon-item">BANGALORE, INDIA</span>
          <span className="pf-ribbon-item">{istTime ? `${istTime} IST` : "IST"}</span>
          <span className="pf-ribbon-item">
            {healthyCount}/{totalMonitored} LIVE
          </span>
        </div>

        {/* ASYMMETRIC 2-COLUMN EDITORIAL STAGE */}
        <div className="pf-contact-split">
          {/* LEFT: DIRECT SIGNAL + INLINE TRANSMISSION CONSOLE */}
          <div className="pf-contact-left">
            <p className="pf-contact-lead-v2" data-field="bio">
              Building AI security systems, deterministic infrastructure, and fast
              software. Copy a direct line or transmit a note below.
            </p>

            {/* DIRECT CHANNELS */}
            <div className="pf-direct-stack">
              <div className="pf-direct-row">
                <div className="pf-direct-meta">
                  <span>01 / EMAIL</span>
                  <div className="pf-direct-actions">
                    <button
                      type="button"
                      className="pf-direct-act"
                      onMouseEnter={() => playHoverTick()}
                      onClick={() => handleCopy("shridharraikar2008@gmail.com")}
                    >
                      {copied === "shridharraikar2008@gmail.com" ? "COPIED ✓" : "COPY"}
                    </button>
                    <a
                      href="mailto:shridharraikar2008@gmail.com"
                      className="pf-direct-act"
                      onMouseEnter={() => playHoverTick()}
                      onClick={() => playClick()}
                    >
                      MAIL ↗
                    </a>
                  </div>
                </div>
                <button
                  type="button"
                  className="pf-direct-big"
                  onMouseEnter={() => playHoverTick()}
                  onClick={() => handleCopy("shridharraikar2008@gmail.com")}
                >
                  shridharraikar2008@gmail.com
                </button>
              </div>

              <div className="pf-direct-row">
                <div className="pf-direct-meta">
                  <span>02 / PHONE</span>
                  <button
                    type="button"
                    className="pf-direct-act"
                    onMouseEnter={() => playHoverTick()}
                    onClick={() => handleCopy("+91 7996060888")}
                  >
                    {copied === "+91 7996060888" ? "COPIED ✓" : "COPY"}
                  </button>
                </div>
                <button
                  type="button"
                  className="pf-direct-big"
                  onMouseEnter={() => playHoverTick()}
                  onClick={() => handleCopy("+91 7996060888")}
                >
                  +91 7996060888
                </button>
              </div>
            </div>

            {/* BORDERLESS INLINE QUICK-TRANSMISSION COMPOSER */}
            <form
              className="pf-inline-composer"
              onSubmit={handleTransmit}
              noValidate
            >
              <div className="pf-composer-head">
                <span>03 / DIRECT TRANSMISSION</span>
                <Link
                  href="/contact"
                  className="pf-direct-act"
                  onMouseEnter={() => playHoverTick()}
                  onClick={() => playClick()}
                >
                  FULL PAGE ↗
                </Link>
              </div>

              {/* Hidden honeypot */}
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={websiteTrap}
                onChange={(e) => setWebsiteTrap(e.target.value)}
                className="pf-sr-only"
                aria-hidden="true"
              />

              <div className="pf-composer-row-2">
                <label className="pf-line-field">
                  <span>NAME</span>
                  <input
                    type="text"
                    placeholder="Your name"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    required
                  />
                </label>
                <label className="pf-line-field">
                  <span>EMAIL</span>
                  <input
                    type="email"
                    placeholder="you@domain.com"
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    required
                  />
                </label>
              </div>

              <label className="pf-line-field">
                <span>MESSAGE</span>
                <textarea
                  rows={2}
                  placeholder="Tell me what you're building or hiring for..."
                  value={senderMessage}
                  onChange={(e) => setSenderMessage(e.target.value)}
                  required
                />
              </label>

              <div className="pf-composer-foot">
                <button
                  type="submit"
                  className="pf-transmit-btn"
                  disabled={txStatus === "sending"}
                  onMouseEnter={() => playHoverTick()}
                >
                  <span>
                    {txStatus === "sending"
                      ? "TRANSMITTING..."
                      : txStatus === "sent"
                        ? "TRANSMITTED ✓"
                        : "TRANSMIT MESSAGE"}
                  </span>
                  <span aria-hidden="true">→</span>
                </button>

                {txStatus === "error" && txError ? (
                  <span className="pf-composer-feedback">{txError}</span>
                ) : txStatus === "sent" ? (
                  <span className="pf-composer-feedback pf-composer-ok">
                    Received. I&apos;ll reply directly.
                  </span>
                ) : null}
              </div>
            </form>
          </div>

          {/* RIGHT: INTERACTIVE ASCII ORBITAL GLOBE + NETWORK INDEX */}
          <div className="pf-contact-right">
            <AsciiSignalGlobe />

            <div className="pf-net-index">
              <div className="pf-net-head">NETWORK &amp; CREDENTIALS</div>
              {SOCIALS.map((s) =>
                s.href ? (
                  <a
                    key={s.name}
                    href={s.href}
                    className="pf-net-row"
                    onMouseEnter={() => playHoverTick()}
                    onClick={() => playClick()}
                  >
                    <span className="pf-net-idx">{s.idx}</span>
                    <span className="pf-net-name">{s.name}</span>
                    <span className="pf-net-handle">{s.handle} ↗</span>
                  </a>
                ) : (
                  <button
                    key={s.name}
                    type="button"
                    className="pf-net-row"
                    onMouseEnter={() => playHoverTick()}
                    onClick={() => s.copy && handleCopy(s.copy)}
                  >
                    <span className="pf-net-idx">{s.idx}</span>
                    <span className="pf-net-name">{s.name}</span>
                    <span className="pf-net-handle">
                      {copied === s.copy ? "COPIED ✓" : s.handle}
                    </span>
                  </button>
                ),
              )}
            </div>
          </div>
        </div>

        {/* BOTTOM 4-COLUMN ARCHITECTURAL CAPABILITIES INDEX */}
        <div className="pf-cap-grid">
          {CAPABILITIES.map((cap) => (
            <div key={cap.idx} className="pf-cap-col">
              <div className="pf-cap-col-head">
                {cap.idx} / {cap.label}
              </div>
              <ul className="pf-cap-col-list">
                {cap.items.map((item) => (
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
