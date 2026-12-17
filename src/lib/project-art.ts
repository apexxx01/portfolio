import type { PublicProject } from "@/lib/data/projects";

function hashSlug(slug: string): number {
  let h = 2166136261;
  for (let i = 0; i < slug.length; i += 1) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function makeRng(seed: number) {
  let s = (seed % 2147483647) || 1337;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Draws a bespoke, deterministic monochrome generative artwork for each project.
 * Used both on 3D Action Spiral plates and on Infinite Spatial Gallery tiles.
 */
export function drawProjectArtwork(
  ctx: CanvasRenderingContext2D,
  slug: string,
  x: number,
  y: number,
  w: number,
  h: number,
  phase = 0,
): void {
  const seed = hashSlug(slug);
  const rand = makeRng(seed);
  const motif = seed % 8;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  // Subtle dark plate backdrop with faint micro-grid
  ctx.fillStyle = "#090909";
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = "rgba(232, 232, 228, 0.055)";
  ctx.lineWidth = 1;
  const gridStep = Math.max(18, Math.floor(w / 14));
  for (let gx = x; gx <= x + w; gx += gridStep) {
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + h);
    ctx.stroke();
  }
  for (let gy = y; gy <= y + h; gy += gridStep) {
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
    ctx.stroke();
  }

  const cx = x + w * 0.5;
  const cy = y + h * 0.5;
  const minDim = Math.min(w, h);

  if (motif === 0) {
    // Concentric Interferometric Radar & Orbital Nodes
    for (let i = 1; i <= 7; i += 1) {
      const r = (minDim * 0.44 * i) / 7;
      ctx.strokeStyle =
        i % 2 === 0 ? "rgba(255,255,255,0.34)" : "rgba(232,232,228,0.14)";
      ctx.lineWidth = i === 4 ? 1.6 : 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, phase + i * 0.4, phase + i * 0.4 + Math.PI * 1.65);
      ctx.stroke();
    }
    for (let i = 0; i < 18; i += 1) {
      const a = rand() * Math.PI * 2 + phase * 0.5;
      const r = minDim * (0.1 + rand() * 0.34);
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      ctx.fillStyle = i % 3 === 0 ? "#ffffff" : "rgba(232,232,228,0.55)";
      ctx.fillRect(px - 2, py - 2, 4, 4);
      if (i % 3 === 0) {
        ctx.strokeStyle = "rgba(255,255,255,0.22)";
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(px, py);
        ctx.stroke();
      }
    }
  } else if (motif === 1) {
    // 3D Topographic Ridge / Joy-Division Waveform
    const rows = 14;
    for (let r = 0; r < rows; r += 1) {
      const baseY = y + h * 0.18 + (r / (rows - 1)) * h * 0.68;
      ctx.strokeStyle =
        r % 3 === 0 ? "rgba(255,255,255,0.58)" : "rgba(232,232,228,0.2)";
      ctx.lineWidth = r % 3 === 0 ? 1.5 : 1;
      ctx.beginPath();
      for (let i = 0; i <= 48; i += 1) {
        const t = i / 48;
        const px = x + w * 0.08 + t * w * 0.84;
        const env = Math.sin(t * Math.PI);
        const wave =
          Math.sin(t * 14 + r * 0.7 + phase) * 0.5 +
          Math.cos(t * 27 - r * 1.1) * 0.3;
        const py = baseY - Math.pow(env, 1.6) * (16 + Math.abs(wave) * 28);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  } else if (motif === 2) {
    // Isometric Wireframe Lattice & Floating Nodes
    const cols = 6;
    const rows = 5;
    const pts: Array<{ x: number; y: number }> = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const nx = (c - (cols - 1) / 2) * (w * 0.13);
        const ny = (r - (rows - 1) / 2) * (h * 0.16);
        const isoX = cx + (nx - ny * 0.75);
        const z = Math.sin(c * 1.1 + r * 0.9 + phase) * 14;
        const isoY = cy + (nx * 0.35 + ny * 0.65) - z;
        pts.push({ x: isoX, y: isoY });
      }
    }
    ctx.strokeStyle = "rgba(232,232,228,0.28)";
    ctx.lineWidth = 1;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const p = pts[r * cols + c];
        const right = c + 1 < cols ? pts[r * cols + c + 1] : null;
        const down = r + 1 < rows ? pts[(r + 1) * cols + c] : null;
        if (p && right) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(right.x, right.y);
          ctx.stroke();
        }
        if (p && down) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(down.x, down.y);
          ctx.stroke();
        }
        if (p && (r + c) % 3 === 0) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
        }
      }
    }
  } else if (motif === 3) {
    // Neural Synaptic Graph Constellation
    const nodes = Array.from({ length: 24 }, () => ({
      x: x + w * (0.14 + rand() * 0.72),
      y: y + h * (0.16 + rand() * 0.68),
      r: 2 + rand() * 3.5,
    }));
    for (let i = 0; i < nodes.length; i += 1) {
      const a = nodes[i];
      if (!a) continue;
      for (let j = i + 1; j < nodes.length; j += 1) {
        const b = nodes[j];
        if (!b) continue;
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < minDim * 0.42) {
          ctx.strokeStyle = `rgba(255,255,255,${(1 - d / (minDim * 0.42)) * 0.42})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    nodes.forEach((n, idx) => {
      ctx.fillStyle = idx % 4 === 0 ? "#ffffff" : "rgba(232,232,228,0.65)";
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (motif === 4) {
    // Halftone ASCII Sphere (Dot-Matrix 3D Projection)
    const rad = minDim * 0.36;
    const step = Math.max(8, Math.floor(minDim / 20));
    const glyphs = " .:-=+*#%@";
    ctx.font = `500 ${step}px "IBM Plex Mono", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let py = cy - rad; py <= cy + rad; py += step) {
      for (let px = cx - rad; px <= cx + rad; px += step) {
        const nx = (px - cx) / rad;
        const ny = (py - cy) / rad;
        const d2 = nx * nx + ny * ny;
        if (d2 <= 1) {
          const nz = Math.sqrt(1 - d2);
          const light = Math.max(0.08, nx * -0.45 + ny * -0.45 + nz * 0.78);
          const gIdx = Math.min(glyphs.length - 1, Math.floor(light * glyphs.length));
          ctx.fillStyle = `rgba(255,255,255,${0.25 + light * 0.75})`;
          ctx.fillText(glyphs[gIdx] ?? "·", px, py);
        }
      }
    }
  } else if (motif === 5) {
    // Precision Harmonic Lissajous / Phase Scope
    const a = 3 + (seed % 4);
    const b = 2 + ((seed >> 2) % 4);
    for (let layer = 0; layer < 3; layer += 1) {
      ctx.strokeStyle =
        layer === 0 ? "rgba(255,255,255,0.75)" : "rgba(232,232,228,0.22)";
      ctx.lineWidth = layer === 0 ? 1.5 : 1;
      ctx.beginPath();
      for (let i = 0; i <= 240; i += 1) {
        const t = (i / 240) * Math.PI * 2;
        const px = cx + Math.sin(a * t + phase + layer * 0.25) * w * 0.36;
        const py = cy + Math.sin(b * t + layer * 0.4) * h * 0.34;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  } else if (motif === 6) {
    // Architectural Raycast Prism & Diffraction Slits
    const bars = 28;
    const barW = (w * 0.8) / bars;
    for (let i = 0; i < bars; i += 1) {
      const t = i / (bars - 1);
      const amp =
        Math.abs(Math.sin(t * Math.PI * 3 + phase)) * 0.55 +
        Math.abs(Math.cos(t * Math.PI * 7 + seed)) * 0.35;
      const bh = h * (0.14 + amp * 0.62);
      const bx = x + w * 0.1 + i * barW;
      ctx.fillStyle = `rgba(255,255,255,${0.15 + amp * 0.7})`;
      ctx.fillRect(bx, cy - bh * 0.5, Math.max(2, barW * 0.45), bh);
    }
  } else {
    // Double Helix / DNA Signal Ribbon
    const steps = 40;
    for (let i = 0; i < steps; i += 1) {
      const t = i / (steps - 1);
      const px = x + w * 0.1 + t * w * 0.8;
      const s1 = Math.sin(t * Math.PI * 3.5 + phase) * h * 0.28;
      const s2 = Math.sin(t * Math.PI * 3.5 + phase + Math.PI) * h * 0.28;
      const y1 = cy + s1;
      const y2 = cy + s2;

      if (i % 2 === 0) {
        ctx.strokeStyle = "rgba(232,232,228,0.22)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, y1);
        ctx.lineTo(px, y2);
        ctx.stroke();
      }
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(px - 2, y1 - 2, 4, 4);
      ctx.fillStyle = "rgba(232,232,228,0.55)";
      ctx.fillRect(px - 2, y2 - 2, 4, 4);
    }
  }

  // Subtle corner optical crosshairs inside artwork frame
  ctx.strokeStyle = "rgba(255,255,255,0.4)";
  ctx.lineWidth = 1;
  const m = 10;
  ctx.beginPath();
  ctx.moveTo(x + m, y + m + 8); ctx.lineTo(x + m, y + m); ctx.lineTo(x + m + 8, y + m);
  ctx.moveTo(x + w - m - 8, y + m); ctx.lineTo(x + w - m, y + m); ctx.lineTo(x + w - m, y + m + 8);
  ctx.moveTo(x + m, y + h - m - 8); ctx.lineTo(x + m, y + h - m); ctx.lineTo(x + m + 8, y + h - m);
  ctx.moveTo(x + w - m - 8, y + h - m); ctx.lineTo(x + w - m, y + h - m); ctx.lineTo(x + w - m, y + h - m - 8);
  ctx.stroke();

  ctx.restore();
}

export function extractProjectStack(p: PublicProject): string[] {
  const combined = new Set<string>();
  p.techStack.forEach((t) => combined.add(t));
  p.tags.forEach((t) => combined.add(t));
  if (p.github.languages) {
    Object.keys(p.github.languages)
      .slice(0, 4)
      .forEach((lang) => combined.add(lang));
  }
  if (combined.size === 0) {
    if (p.liveUrl?.includes("vercel.app")) combined.add("Vercel");
    if (p.liveUrl?.includes("onrender.com")) combined.add("Render");
    if (p.liveUrl?.includes("github.io")) combined.add("GitHub Pages");
    if (p.liveUrl?.includes("huggingface.co")) combined.add("Hugging Face");
    if (p.repoUrl) combined.add("GitHub");
  }
  return Array.from(combined).slice(0, 5);
}

export function summarizeProject(p: PublicProject): string {
  const cleanTagline = p.tagline.trim();
  if (cleanTagline && !cleanTagline.startsWith("TODO")) {
    return cleanTagline;
  }
  const cleanLong = p.longDescription
    .replace(/[#*_`>\[\]()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (cleanLong && !cleanLong.startsWith("TODO")) {
    return cleanLong.slice(0, 140) + (cleanLong.length > 140 ? "…" : "");
  }
  return p.tagline || "TODO: write tagline";
}
