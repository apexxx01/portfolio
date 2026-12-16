"use client";

import { useEffect, useState } from "react";
import { playClick, playHoverTick } from "@/lib/sound";

const SEEN_KEY = "pf_cortex_boot_v2";

const CRANIAL_CNS_ASCII = [
  "                  .---========---.                  ",
  "              .-='  .-::::::::-.  '=-.              ",
  "           .-'   .-' .:######:. '-.   '-.           ",
  "         .'    .'  .:##@@@@@@##:.  '.    '.         ",
  "        /    .'   :##@@%%%%%%@@##:   '.    \\        ",
  "       /    /    :##@@%######%@@##:    \\    \\       ",
  "      |    |    :##@@%#::||::#%@@##:    |    |      ",
  "      |    |    :##@@%#::||::#%@@##:    |    |      ",
  "      |     \\    :##@@%######%@@##:    /     |      ",
  "       \\     '.   ':##@@%%%%@@##:'   .'     /       ",
  "        '.     '-.  '::######::'  .-'     .'        ",
  "          '-.     '--.  ||||  .--'     .-'          ",
  "             '---..___  ||||  ___..---'             ",
  "                      \\ |||| /                      ",
  "                  -----=[C1]=-----                  ",
  "                -------=[C4]=-------                ",
  "              ---------=[T1]=---------              ",
  "            -----------=[T6]=-----------            ",
  "              ---------=[T12]=--------              ",
  "                -------=[L3]=-------                ",
  "                  -----=[S1]=-----                  ",
];

const BOOT_STEPS = [
  { label: "CORTEX.KERNEL", value: "SHRIDHAR RAIKAR // APEX" },
  { label: "COORDINATES", value: "12.9716°N 77.5946°E BLR" },
  { label: "GLSL.PIPELINE", value: "ASCII + BAYER + SOBEL" },
  { label: "CNS.TOPOLOGY", value: "28 VERTEBRAE · 36 AXONS" },
  { label: "SPIRAL.NODES", value: "16 ARCHIVE PLANES READY" },
  { label: "TELEMETRY.BUS", value: "POSTGRES + LKG + API/V1" },
];

export function BootIntro() {
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced && !window.sessionStorage.getItem(SEEN_KEY)) {
      setVisible(true);
    }

    const onReplay = () => {
      setProgress(0);
      setLeaving(false);
      setVisible(true);
    };
    window.addEventListener("pf:replay-intro", onReplay);
    return () => window.removeEventListener("pf:replay-intro", onReplay);
  }, []);

  useEffect(() => {
    if (!visible) return;
    let p = 0;

    const timer = window.setInterval(() => {
      p = Math.min(100, p + 4);
      setProgress(p);
      if (p % 20 === 0) {
        playHoverTick();
      }
      if (p >= 100) {
        window.clearInterval(timer);
        window.sessionStorage.setItem(SEEN_KEY, "1");
        setLeaving(true);
        window.setTimeout(() => setVisible(false), 520);
      }
    }, 52);

    return () => window.clearInterval(timer);
  }, [visible]);

  if (!visible) return null;

  const visibleLines = Math.max(
    1,
    Math.ceil((progress / 100) * CRANIAL_CNS_ASCII.length),
  );
  const activeStep = Math.floor((progress / 100) * BOOT_STEPS.length);

  const skip = () => {
    playClick();
    window.sessionStorage.setItem(SEEN_KEY, "1");
    setLeaving(true);
    window.setTimeout(() => setVisible(false), 320);
  };

  return (
    <div
      className="pf-boot-curtain"
      data-leaving={String(leaving)}
      role="dialog"
      aria-label="Cortex System Initialization"
    >
      <div className="pf-boot-top">
        <span>FIG. 00 // CENTRAL NERVOUS SYSTEM INITIALIZATION</span>
        <span>REV. 2026 // MONOCHROME GLSL ENGINE</span>
      </div>

      <div className="pf-boot-center">
        <pre className="pf-boot-ascii" aria-hidden="true">
          {CRANIAL_CNS_ASCII.slice(0, visibleLines).join("\n")}
        </pre>

        <div className="pf-boot-log">
          {BOOT_STEPS.map((step, idx) => (
            <div
              key={step.label}
              className="pf-boot-log-line"
              data-hot={String(idx <= activeStep)}
            >
              <span>
                [{idx <= activeStep ? "OK" : ".."}] {step.label}
              </span>
              <span>{step.value}</span>
            </div>
          ))}
          <div className="pf-boot-bar-track">
            <div className="pf-boot-bar-fill" style={{ width: `${progress}%` }} />
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: 8,
              fontSize: 10,
            }}
          >
            <span>CALIBRATING ASCII ATLAS</span>
            <span>{String(progress).padStart(3, "0")}%</span>
          </div>
        </div>
      </div>

      <div className="pf-boot-bottom">
        <span>PRESS SKIP OR WAIT FOR SHUTTER RELEASE</span>
        <button type="button" className="pf-hud-btn" onClick={skip}>
          [SKIP BOOT]
        </button>
      </div>
    </div>
  );
}
