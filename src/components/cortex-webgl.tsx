"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { PublicProject } from "@/lib/data/projects";
import { drawProjectArtwork } from "@/lib/project-art";
import {
  playClick,
  playHoverTick,
  playModeSwitch,
  playSpiralSnap,
} from "@/lib/sound";

type ShaderMode = 0 | 1 | 2; // 0 = ASCII, 1 = DITHER, 2 = 3D
type ConceptMode = "neural" | "singularity" | "monolith";

interface CortexWebGLProps {
  projects: PublicProject[];
  profileName: string;
  profileLocation: string;
}

const ASCII_RAMP = " .,:;i1tfLCG08@#";

function createAsciiAtlasTexture(): THREE.CanvasTexture {
  const glyphCount = ASCII_RAMP.length;
  const cellW = 32;
  const cellH = 32;
  const canvas = document.createElement("canvas");
  canvas.width = cellW * glyphCount;
  canvas.height = cellH;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffffff";
    ctx.font = '600 24px "IBM Plex Mono", ui-monospace, monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (let i = 0; i < glyphCount; i += 1) {
      const ch = ASCII_RAMP[i] ?? " ";
      ctx.fillText(ch, i * cellW + cellW / 2, cellH / 2 + 1);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    let finalLine = current;
    if (words.join(" ").length > lines.join(" ").length + current.length + 1) {
      while (
        ctx.measureText(`${finalLine}…`).width > maxWidth &&
        finalLine.length > 4
      ) {
        finalLine = finalLine.slice(0, -1).trimEnd();
      }
      finalLine = `${finalLine}…`;
    }
    lines.push(finalLine);
  }
  return lines;
}

/**
 * Frameless architectural glass project plate (NO clunky solid rectangular border).
 * Uses Syne display title, Space Grotesk summary, micro corner hairlines, and generative art.
 */
function paintGlassProjectPlate(
  canvas: HTMLCanvasElement,
  project: PublicProject,
  index: number,
  total: number,
) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);

  // Deep translucent smoked-glass gradient (no solid opaque black box)
  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  bgGrad.addColorStop(0, "rgba(22, 22, 26, 0.80)");
  bgGrad.addColorStop(0.55, "rgba(9, 9, 12, 0.86)");
  bgGrad.addColorStop(1, "rgba(18, 18, 22, 0.80)");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle diagonal glass highlight
  const sheen = ctx.createLinearGradient(0, 0, w * 0.65, h * 0.45);
  sheen.addColorStop(0, "rgba(255, 255, 255, 0.11)");
  sheen.addColorStop(1, "rgba(255, 255, 255, 0.0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h * 0.45);

  // Minimal architectural corner ticks ONLY (zero heavy outer box border)
  ctx.strokeStyle = "rgba(255, 255, 255, 0.52)";
  ctx.lineWidth = 1.5;
  const tick = 14;
  ctx.beginPath();
  ctx.moveTo(1, tick);
  ctx.lineTo(1, 1);
  ctx.lineTo(tick, 1);
  ctx.moveTo(w - tick, 1);
  ctx.lineTo(w - 1, 1);
  ctx.lineTo(w - 1, tick);
  ctx.moveTo(1, h - tick);
  ctx.lineTo(1, h - 1);
  ctx.lineTo(tick, h - 1);
  ctx.moveTo(w - tick, h - 1);
  ctx.lineTo(w - 1, h - 1);
  ctx.lineTo(w - 1, h - tick);
  ctx.stroke();

  // Top-bar index + live indicator
  ctx.fillStyle = "rgba(220, 220, 214, 0.86)";
  ctx.font = '500 16px "IBM Plex Mono", monospace';
  ctx.fillText(
    `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`,
    24,
    34,
  );

  const status = project.isLive
    ? "● LIVE"
    : project.effectiveStatus.toUpperCase();
  const sw = ctx.measureText(status).width;
  ctx.fillStyle = project.isLive ? "#ffffff" : "rgba(200, 200, 194, 0.78)";
  ctx.fillText(status, w - 24 - sw, 34);

  // Full-width generative monochrome artwork
  drawProjectArtwork(ctx, project.slug, 24, 52, w - 48, 224, index * 0.65);

  // Sculptural Syne display project title
  ctx.fillStyle = "#ffffff";
  const titleSize = project.title.length > 14 ? 36 : 44;
  ctx.font = `700 ${titleSize}px "Syne", "Space Grotesk", sans-serif`;
  ctx.fillText(project.title, 24, 326, w - 48);

  // Cleanly word-wrapped Space Grotesk summary (never breaks mid-clause)
  ctx.fillStyle = "rgba(226, 226, 220, 0.92)";
  ctx.font = '400 19px "Space Grotesk", sans-serif';
  const lines = wrapCanvasText(ctx, project.tagline, w - 48, 2);
  lines.forEach((line, i) => {
    ctx.fillText(line, 24, 364 + i * 28, w - 48);
  });

  // Whisper-thin footer hairline
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(24, 424);
  ctx.lineTo(w - 24, 424);
  ctx.stroke();

  const stackText = (
    project.techStack.length > 0 ? project.techStack : project.tags
  )
    .slice(0, 3)
    .join(" / ")
    .toUpperCase();
  ctx.fillStyle = "rgba(195, 195, 190, 0.85)";
  ctx.font = '400 15px "IBM Plex Mono", monospace';
  ctx.fillText(stackText || "PROJECT", 24, 458, w - 200);

  const cta = project.liveUrl ? "OPEN ↗" : "DETAILS →";
  const cw = ctx.measureText(cta).width;
  ctx.fillStyle = "#ffffff";
  ctx.font = '600 16px "IBM Plex Mono", monospace';
  ctx.fillText(cta, w - 24 - cw, 458);
}

function createGlassProjectCardTexture(
  project: PublicProject,
  index: number,
  total: number,
): { canvas: HTMLCanvasElement; tex: THREE.CanvasTexture } {
  const canvas = document.createElement("canvas");
  canvas.width = 780;
  canvas.height = 490;
  paintGlassProjectPlate(canvas, project, index, total);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return { canvas, tex };
}

/** Shared high-contrast volumetric rim + scanline GLSL material */
function createSculptMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uVelocity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vWorldPos;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uVelocity;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vWorldPos;

      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(vViewPos);
        vec3 L1 = normalize(vec3(0.65, 0.85, 0.72));
        vec3 L2 = normalize(vec3(-0.75, -0.25, 0.55));
        float diff1 = max(dot(N, L1), 0.0);
        float diff2 = max(dot(N, L2), 0.0) * 0.42;
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.1);

        float scanA = exp(-pow(fract(vWorldPos.y * 0.22 - uTime * 0.34) - 0.5, 2.0) * 90.0);
        float contour = smoothstep(0.76, 1.0, abs(sin(vWorldPos.y * 14.0 + vWorldPos.x * 7.0)));

        float luma = 0.09
          + diff1 * 0.62
          + diff2 * 0.28
          + fresnel * 0.82
          + scanA * (0.42 + min(0.5, abs(uVelocity) * 0.35))
          + contour * 0.08;

        luma = clamp(luma, 0.04, 1.0);
        gl_FragColor = vec4(vec3(luma * 0.97, luma * 0.97, luma * 0.95), 1.0);
      }
    `,
  });
}

/** CONCEPT 02: Sculpted 3D Anatomical Brain + Spine */
function buildNeuralRig(sculptMat: THREE.ShaderMaterial) {
  const group = new THREE.Group();

  const buildHemisphere = (side: -1 | 1): THREE.Mesh => {
    const geo = new THREE.SphereGeometry(1.0, 84, 56);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i += 1) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      x *= 0.92;
      y *= 1.06;
      z *= 1.54;
      if (side * x < 0) x *= 0.16;
      if (z > 0.35) x *= 0.9;
      if (y < -0.1 && z > -0.45 && z < 0.68) {
        x *= 1.16;
        y -= 0.16;
      }
      if (y < -0.58) y = -0.58 + (y + 0.58) * 0.3;

      const warp = Math.sin(x * 4.5 + z * 3.8) * 0.35;
      const ridge1 = 1.0 - Math.abs(Math.sin(x * 7.2 + z * 5.6 + warp));
      const ridge2 = 1.0 - Math.abs(Math.cos(y * 7.8 - z * 6.2 - warp));
      const displacement =
        Math.pow(ridge1, 1.6) * 0.115 + Math.pow(ridge2, 1.8) * 0.085;
      const r = 1.06 + displacement;
      pos.setXYZ(i, x * r + side * 0.62, y * r + 2.3, z * r);
    }
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, sculptMat);
  };

  group.add(buildHemisphere(-1), buildHemisphere(1));

  ([-1, 1] as const).forEach((side) => {
    const cGeo = new THREE.SphereGeometry(0.54, 40, 28);
    const pos = cGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const folia = Math.sin(y * 32.0) * 0.032;
      pos.setXYZ(
        i,
        x * (1.12 + folia) + side * 0.46,
        y * 0.72 + 1.2,
        z * (0.9 + folia) - 0.94,
      );
    }
    cGeo.computeVertexNormals();
    group.add(new THREE.Mesh(cGeo, sculptMat));
  });

  const spineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.9, -0.18),
    new THREE.Vector3(0, 0.9, -0.26),
    new THREE.Vector3(0, -0.45, -0.05),
    new THREE.Vector3(0, -2.0, 0.2),
    new THREE.Vector3(0, -3.75, -0.1),
    new THREE.Vector3(0, -5.6, 0.08),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 84, 0.19, 14, false), sculptMat));

  const discGeo = new THREE.TorusGeometry(0.31, 0.052, 8, 24);
  for (let i = 0; i < 22; i += 1) {
    const t = 0.08 + (i / 21) * 0.88;
    const ring = new THREE.Mesh(discGeo, sculptMat);
    ring.position.copy(spineCurve.getPointAt(t));
    ring.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 0, 1),
      spineCurve.getTangentAt(t),
    );
    group.add(ring);
  }

  for (let i = 0; i < 16; i += 1) {
    const t = 0.12 + (i / 15) * 0.84;
    const origin = spineCurve.getPointAt(t);
    ([-1, 1] as const).forEach((side) => {
      const span = 1.55 + Math.sin(t * Math.PI) * 1.9;
      const mid = origin.clone().add(new THREE.Vector3(side * span * 0.48, -0.22, 0.28));
      const end = origin.clone().add(new THREE.Vector3(side * span, -0.72, Math.cos(i) * 0.45));
      const curve = new THREE.CatmullRomCurve3([origin, mid, end]);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.02, 5, false), sculptMat));
    });
  }

  group.scale.setScalar(1.18);
  group.position.set(0, 0.2, 0);
  return group;
}

/** CONCEPT 01: Relativistic Black Hole Singularity + Accretion Disk + Photon Ring */
function buildSingularityRig() {
  const group = new THREE.Group();

  const horizon = new THREE.Mesh(
    new THREE.SphereGeometry(1.45, 64, 48),
    new THREE.MeshBasicMaterial({ color: 0x030303 }),
  );
  group.add(horizon);

  const photonHalo = new THREE.Mesh(
    new THREE.SphereGeometry(1.66, 64, 48),
    new THREE.ShaderMaterial({
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.BackSide,
      vertexShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vView = normalize(-mv.xyz);
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          float rim = pow(clamp(1.0 - abs(dot(vNormal, vView)), 0.0, 1.0), 3.2);
          gl_FragColor = vec4(vec3(1.0), rim * 1.35);
        }
      `,
    }),
  );
  group.add(photonHalo);

  let seed = 9001;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const diskPos: number[] = [];
  const diskSize: number[] = [];
  for (let i = 0; i < 3600; i += 1) {
    const t = rand();
    const r = 1.75 + Math.pow(t, 1.45) * 4.4;
    const angle = rand() * Math.PI * 2;
    const thickness = (1.0 - t) * 0.28 + 0.04;
    const y = (rand() - 0.5) * thickness + Math.sin(angle * 2.0) * 0.14;
    diskPos.push(Math.cos(angle) * r, y, Math.sin(angle) * r);
    diskSize.push(1.8 + (1.0 - t) * 4.2);
  }
  const diskGeo = new THREE.BufferGeometry();
  diskGeo.setAttribute("position", new THREE.Float32BufferAttribute(diskPos, 3));
  diskGeo.setAttribute("aSize", new THREE.Float32BufferAttribute(diskSize, 1));
  const diskMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPixelRatio: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute float aSize;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vBright;
      void main() {
        float r = length(position.xz);
        float ang = atan(position.z, position.x) + uTime * (1.8 / max(1.2, r * 0.7));
        vec3 p = vec3(cos(ang) * r, position.y, sin(ang) * r);
        vBright = clamp(1.3 - (r - 1.7) * 0.22, 0.2, 1.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = aSize * uPixelRatio * (11.0 / max(1.0, -mv.z));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vBright;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float core = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(vec3(0.98), core * vBright * 0.92);
      }
    `,
  });
  const diskPoints = new THREE.Points(diskGeo, diskMat);
  diskPoints.rotation.set(0.32, 0, -0.18);
  group.add(diskPoints);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.34,
  });
  [
    { r: 2.15, tube: 0.025, rx: Math.PI / 2 + 0.32, ry: -0.18 },
    { r: 3.05, tube: 0.015, rx: Math.PI / 2 + 0.32, ry: -0.18 },
    { r: 1.92, tube: 0.018, rx: 0.12, ry: 0.15 },
  ].forEach((cfg) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(cfg.r, cfg.tube, 10, 128), ringMat);
    m.rotation.set(cfg.rx, cfg.ry, 0);
    group.add(m);
  });

  return { group, diskMat };
}

/** CONCEPT 03: Morphing Liquid-Chrome Parametric Torus-Knot Monolith + Gyro Rings */
function buildMonolithRig(sculptMat: THREE.ShaderMaterial) {
  const group = new THREE.Group();

  const knot = new THREE.Mesh(
    new THREE.TorusKnotGeometry(1.65, 0.42, 220, 42, 3, 5),
    sculptMat,
  );
  group.add(knot);

  const wire = new THREE.Mesh(
    new THREE.TorusKnotGeometry(1.65, 0.46, 120, 20, 3, 5),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      wireframe: true,
      transparent: true,
      opacity: 0.14,
    }),
  );
  group.add(wire);

  const gyro = new THREE.Group();
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xe8e8e4,
    transparent: true,
    opacity: 0.34,
  });
  [
    { r: 2.85, rx: Math.PI / 2.2, ry: 0.3 },
    { r: 3.4, rx: Math.PI / 3.4, ry: -0.7 },
    { r: 4.0, rx: Math.PI / 1.8, ry: 0.9 },
  ].forEach((cfg) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(cfg.r, 0.012, 8, 128), ringMat);
    m.rotation.set(cfg.rx, cfg.ry, 0);
    gyro.add(m);
  });
  group.add(gyro);

  const shardGeo = new THREE.OctahedronGeometry(0.14, 0);
  for (let i = 0; i < 28; i += 1) {
    const a = (i / 28) * Math.PI * 2;
    const rad = 2.6 + (i % 4) * 0.55;
    const s = new THREE.Mesh(shardGeo, sculptMat);
    s.position.set(
      Math.cos(a) * rad,
      Math.sin(i * 1.7) * 2.1,
      Math.sin(a) * rad,
    );
    s.scale.set(0.7, 2.2, 0.7);
    group.add(s);
  }

  return { group, knot, wire, gyro };
}

/** Frameless Glass + Liquid-Chrome Sheen Shader (NO chunky glowing white rectangular border) */
const CARD_VERT = /* glsl */ `
  uniform float uVelocity;
  uniform float uHover;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 p = position;
    float curve = clamp(uVelocity * 0.24, -0.4, 0.4);
    p.z += (p.x * p.x) * curve * 0.32;
    p.y += sin(p.x * 1.5) * curve * 0.12;
    p.z += uHover * 0.24;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const CARD_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform float uTint;
  uniform float uFocus;
  uniform float uHover;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    vec3 col = tex.rgb * uTint;

    // Animated diagonal specular light sweep across the frameless glass
    float sweepCoord = vUv.x * 0.65 + vUv.y * 0.35;
    float sweepPos = fract(uTime * 0.26);
    float sheen = exp(-pow(sweepCoord - sweepPos, 2.0) * 70.0) * (0.10 + uFocus * 0.16 + uHover * 0.24);
    col += vec3(sheen);

    // Whisper-thin hairline glass glint on hover only
    float edgeX = smoothstep(0.492, 0.5, abs(vUv.x - 0.5));
    float edgeY = smoothstep(0.490, 0.5, abs(vUv.y - 0.5));
    float hairline = max(edgeX, edgeY);
    col += vec3(hairline * (0.08 + uHover * 0.32));

    gl_FragColor = vec4(col, tex.a * uOpacity);
  }
`;

const POST_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const POST_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D tDiffuse;
  uniform sampler2D tAscii;
  uniform vec2 uResolution;
  uniform float uCellSize;
  uniform float uGlyphCount;
  uniform int uMode;
  uniform vec2 uMouse;
  uniform float uPulse;
  uniform vec2 uPulseOrigin;

  varying vec2 vUv;

  float luma(vec3 c) {
    return dot(c, vec3(0.299, 0.587, 0.114));
  }

  float bayer4(vec2 p) {
    int x = int(mod(p.x, 4.0));
    int y = int(mod(p.y, 4.0));
    int idx = y * 4 + x;
    if (idx == 0) return 0.0 / 16.0;
    if (idx == 1) return 8.0 / 16.0;
    if (idx == 2) return 2.0 / 16.0;
    if (idx == 3) return 10.0 / 16.0;
    if (idx == 4) return 12.0 / 16.0;
    if (idx == 5) return 4.0 / 16.0;
    if (idx == 6) return 14.0 / 16.0;
    if (idx == 7) return 6.0 / 16.0;
    if (idx == 8) return 3.0 / 16.0;
    if (idx == 9) return 11.0 / 16.0;
    if (idx == 10) return 1.0 / 16.0;
    if (idx == 11) return 9.0 / 16.0;
    if (idx == 12) return 15.0 / 16.0;
    if (idx == 13) return 7.0 / 16.0;
    if (idx == 14) return 13.0 / 16.0;
    return 5.0 / 16.0;
  }

  void main() {
    vec2 fragCoord = vUv * uResolution;
    vec2 uv = vUv;

    float distPulse = distance(vUv, uPulseOrigin);
    float ring = exp(-abs(distPulse - (1.0 - uPulse) * 0.85) * 32.0) * uPulse;
    uv += normalize(vUv - uPulseOrigin + 0.0001) * ring * 0.012;

    if (uMode == 2) {
      vec3 c = texture2D(tDiffuse, uv).rgb;
      float val = clamp(luma(c) * 1.18 + ring * 0.4, 0.0, 1.0);
      vec3 mono = mix(vec3(0.02, 0.02, 0.025), vec3(0.97, 0.97, 0.96), val);
      gl_FragColor = vec4(mono, 1.0);
      return;
    }

    if (uMode == 1) {
      float c = luma(texture2D(tDiffuse, uv).rgb);
      float threshold = bayer4(floor(fragCoord * 0.5));
      float dithered = step(threshold, clamp(c * 1.24 + ring * 0.35, 0.0, 1.0));
      vec3 mono = mix(vec3(0.02, 0.02, 0.025), vec3(0.95, 0.95, 0.93), dithered);
      gl_FragColor = vec4(mono, 1.0);
      return;
    }

    float cell = max(6.0, uCellSize);
    vec2 cellIndex = floor(fragCoord / cell);
    vec2 cellCenterUv = (cellIndex + 0.5) * cell / uResolution;
    vec2 localUv = fract(fragCoord / cell);

    float cLuma = luma(texture2D(tDiffuse, cellCenterUv).rgb);
    float mouseDist = distance(cellCenterUv, uMouse);
    float cursorLift = exp(-mouseDist * 8.5) * 0.14;

    float intensity = clamp(pow(cLuma, 0.85) * 1.32 + cursorLift + ring * 0.45, 0.0, 1.0);
    float glyphIdx = floor(intensity * (uGlyphCount - 0.001));
    vec2 atlasUv = vec2((glyphIdx + localUv.x) / uGlyphCount, localUv.y);
    float glyphMask = texture2D(tAscii, atlasUv).r;

    vec3 bg = vec3(0.02, 0.02, 0.025);
    vec3 fg = vec3(0.96, 0.96, 0.94) * mix(0.32, 1.0, intensity);
    vec3 color = mix(bg, fg, glyphMask * step(0.045, intensity));
    gl_FragColor = vec4(color, 1.0);
  }
`;

export function CortexWebGL({
  projects,
  profileLocation,
}: CortexWebGLProps) {
  const router = useRouter();
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [conceptMode, setConceptMode] = useState<ConceptMode>("singularity");
  const [shaderMode, setShaderMode] = useState<ShaderMode>(0);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [scrollPct, setScrollPct] = useState<number>(0);
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);

  const conceptRef = useRef<ConceptMode>(conceptMode);
  const shaderModeRef = useRef<ShaderMode>(shaderMode);

  useEffect(() => {
    conceptRef.current = conceptMode;
  }, [conceptMode]);

  useEffect(() => {
    shaderModeRef.current = shaderMode;
  }, [shaderMode]);

  const scrollProgressRef = useRef<number>(0);
  const smoothProgressRef = useRef<number>(0);
  const spiralPosRef = useRef<number>(0);
  const dragOffsetRef = useRef<number>(0);
  const draggingRef = useRef<boolean>(false);
  const dragMovedRef = useRef<boolean>(false);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pointerNormRef = useRef<{ x: number; y: number }>({ x: 0.5, y: 0.5 });
  const pointerNdcRef = useRef<THREE.Vector2>(new THREE.Vector2(-9, -9));
  const pulseRef = useRef<number>(0);
  const pulseOriginRef = useRef<{ x: number; y: number }>({ x: 0.5, y: 0.5 });
  const lastSnappedRef = useRef<number>(0);

  const count = Math.max(1, projects.length);
  const activeProject = useMemo(
    () => projects[activeIndex] ?? projects[0],
    [projects, activeIndex],
  );

  useEffect(() => {
    const updateScroll = () => {
      const runway = runwayRef.current;
      if (!runway) return;
      const rect = runway.getBoundingClientRect();
      const scrollable = Math.max(1, runway.offsetHeight - window.innerHeight);
      const raw = -rect.top / scrollable;
      const clamped = Math.max(0, Math.min(1, raw));
      scrollProgressRef.current = clamped;
      setScrollPct(Math.round(clamped * 100));
    };

    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("resize", updateScroll);
    return () => {
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("resize", updateScroll);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = viewportRef.current;
    if (!canvas || !container) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x050506, 1);
    renderer.autoClear = false;

    const centerpieceScene = new THREE.Scene();
    const cardsScene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 100);
    camera.position.set(0, 1.2, 9.6);

    const sculptMat = createSculptMaterial();
    const neuralRig = buildNeuralRig(sculptMat);
    const singularityRig = buildSingularityRig();
    const monolithRig = buildMonolithRig(sculptMat);

    if (singularityRig.diskMat.uniforms.uPixelRatio) {
      singularityRig.diskMat.uniforms.uPixelRatio.value = dpr;
    }

    centerpieceScene.add(neuralRig, singularityRig.group, monolithRig.group);

    const spiralGroup = new THREE.Group();
    cardsScene.add(spiralGroup);
    const planeGeo = new THREE.PlaneGeometry(1.56, 0.98, 20, 12);

    const spiralNodes = projects.map((project, idx) => {
      const { canvas: cardCanvas, tex: texture } = createGlassProjectCardTexture(
        project,
        idx,
        projects.length,
      );
      const material = new THREE.ShaderMaterial({
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: {
          uMap: { value: texture },
          uOpacity: { value: 0.94 },
          uTint: { value: 1.0 },
          uFocus: { value: 0.0 },
          uHover: { value: 0.0 },
          uVelocity: { value: 0.0 },
          uTime: { value: 0.0 },
        },
        vertexShader: CARD_VERT,
        fragmentShader: CARD_FRAG,
      });
      const mesh = new THREE.Mesh(planeGeo, material);
      mesh.userData = { projectIndex: idx, slug: project.slug };
      spiralGroup.add(mesh);
      return { index: idx, project, mesh, cardCanvas, texture, material, hoverLerp: 0 };
    });

    // Repaint 3D card textures once Syne & Space Grotesk web fonts finish loading
    let cancelled = false;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (cancelled) return;
        for (const node of spiralNodes) {
          paintGlassProjectPlate(node.cardCanvas, node.project, node.index, projects.length);
          node.texture.needsUpdate = true;
        }
      });
    }

    const asciiAtlas = createAsciiAtlasTexture();
    const renderTarget = new THREE.WebGLRenderTarget(1, 1, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
    });

    const postScene = new THREE.Scene();
    const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const postUniforms = {
      tDiffuse: { value: renderTarget.texture },
      tAscii: { value: asciiAtlas },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uCellSize: { value: 7.2 * dpr },
      uGlyphCount: { value: ASCII_RAMP.length },
      uMode: { value: shaderModeRef.current },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uPulse: { value: 0 },
      uPulseOrigin: { value: new THREE.Vector2(0.5, 0.5) },
    };

    const postMat = new THREE.ShaderMaterial({
      vertexShader: POST_VERT,
      fragmentShader: POST_FRAG,
      uniforms: postUniforms,
      depthTest: false,
      depthWrite: false,
    });
    postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));

    const raycaster = new THREE.Raycaster();
    let lastHoveredIdx = -1;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      renderer.setSize(width, height, false);
      renderTarget.setSize(Math.floor(width * dpr), Math.floor(height * dpr));
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      postUniforms.uResolution.value.set(width * dpr, height * dpr);
    };
    resize();
    window.addEventListener("resize", resize);

    let rafId = 0;

    const animate = (now: number) => {
      const elapsed = now * 0.001;

      const targetProgress = scrollProgressRef.current;
      const prevSmooth = smoothProgressRef.current;
      smoothProgressRef.current += (targetProgress - prevSmooth) * 0.095;
      const progress = smoothProgressRef.current;
      const scrollVelocity = (progress - prevSmooth) * 180;

      const targetPos = progress * (count - 1) + dragOffsetRef.current;
      const prevSpiral = spiralPosRef.current;
      spiralPosRef.current += (targetPos - prevSpiral) * 0.11;
      const spiralVel = (spiralPosRef.current - prevSpiral) * 28;

      const rawIdx = Math.round(spiralPosRef.current) % count;
      const snappedIdx = rawIdx < 0 ? rawIdx + count : rawIdx;
      if (snappedIdx !== lastSnappedRef.current) {
        lastSnappedRef.current = snappedIdx;
        setActiveIndex(snappedIdx);
        playSpiralSnap();
      }

      const mode = conceptRef.current;
      neuralRig.visible = mode === "neural";
      singularityRig.group.visible = mode === "singularity";
      monolithRig.group.visible = mode === "monolith";

      if (sculptMat.uniforms.uTime) sculptMat.uniforms.uTime.value = elapsed;
      if (sculptMat.uniforms.uVelocity) sculptMat.uniforms.uVelocity.value = scrollVelocity;
      if (singularityRig.diskMat.uniforms.uTime) {
        singularityRig.diskMat.uniforms.uTime.value = elapsed + progress * 3.5;
      }

      if (!reducedMotion) {
        if (mode === "neural") {
          neuralRig.rotation.y = elapsed * 0.15 + progress * Math.PI * 2.4;
        } else if (mode === "singularity") {
          singularityRig.group.rotation.y = elapsed * 0.12 + progress * Math.PI * 1.8;
          singularityRig.group.rotation.z = Math.sin(elapsed * 0.25) * 0.08;
        } else {
          monolithRig.knot.rotation.x = elapsed * 0.22 + progress * Math.PI;
          monolithRig.knot.rotation.y = elapsed * 0.3 + progress * Math.PI * 2;
          monolithRig.wire.rotation.copy(monolithRig.knot.rotation);
          monolithRig.gyro.rotation.y = -elapsed * 0.28;
          monolithRig.gyro.rotation.x = Math.sin(elapsed * 0.35) * 0.25;
        }
      }

      let camYTarget = (0.5 - pointerNormRef.current.y) * 0.85;
      let lookY = 0;
      if (mode === "neural") {
        camYTarget += 2.3 - progress * 5.4;
        lookY = 1.8 - progress * 5.0;
      } else if (mode === "singularity") {
        camYTarget += 1.05 - Math.sin(progress * Math.PI) * 0.6;
        lookY = 0;
      } else {
        camYTarget += Math.sin(progress * Math.PI * 2) * 0.7;
        lookY = 0;
      }

      const camXTarget =
        (pointerNormRef.current.x - 0.5) * 1.6 +
        Math.sin(progress * Math.PI * 2) * 0.7;
      const camZTarget = 9.4 - Math.sin(progress * Math.PI) * 0.9;
      camera.position.x += (camXTarget - camera.position.x) * 0.075;
      camera.position.y += (camYTarget - camera.position.y) * 0.075;
      camera.position.z += (camZTarget - camera.position.z) * 0.075;
      camera.lookAt(0, lookY, 0);

      if (!draggingRef.current) {
        raycaster.setFromCamera(pointerNdcRef.current, camera);
        const hits = raycaster.intersectObjects(
          spiralNodes.map((n) => n.mesh),
          false,
        );
        const hitIdx = hits[0]
          ? (hits[0].object.userData.projectIndex as number)
          : -1;
        if (hitIdx !== lastHoveredIdx) {
          lastHoveredIdx = hitIdx;
          if (hitIdx >= 0) {
            playHoverTick();
            setHoveredSlug(projects[hitIdx]?.slug ?? null);
          } else {
            setHoveredSlug(null);
          }
        }
      }

      const sp = spiralPosRef.current;
      for (const node of spiralNodes) {
        let rel = (node.index - sp) % count;
        if (rel > count / 2) rel -= count;
        if (rel < -count / 2) rel += count;

        const absRel = Math.abs(rel);
        const visible = absRel <= 4.4;
        node.mesh.visible = visible;
        if (!visible) continue;

        const isHovered = node.index === lastHoveredIdx;
        node.hoverLerp += ((isHovered ? 1 : 0) - node.hoverLerp) * 0.14;

        const bob = Math.sin(elapsed * 1.5 + node.index * 0.9) * 0.05;
        const focusAmt = Math.max(0, 1 - absRel / 0.85);
        const isFocused = absRel < 0.44;

        let x = 0;
        let y = 0;
        let z = 0;
        let rx = 0;
        let ry = 0;
        let rz = 0;

        if (mode === "neural") {
          const angle = rel * 0.72;
          const radius = 4.35;
          x = Math.sin(angle) * radius;
          z = Math.cos(angle) * radius + focusAmt * 0.6;
          y = lookY - rel * 0.95 + bob;
          rx = -spiralVel * 0.05;
          ry = angle * 0.78;
          rz = rel * -0.025;
        } else if (mode === "singularity") {
          const angle = rel * 0.62;
          const radius = 4.65;
          x = Math.sin(angle) * radius;
          z = Math.cos(angle) * radius + focusAmt * 0.75;
          y = Math.sin(angle) * -1.35 + bob;
          rx = 0.12 - spiralVel * 0.05;
          ry = angle * 0.72;
          rz = -0.14 + spiralVel * 0.03;
        } else {
          const angle = rel * 0.56;
          const radius = 4.8;
          x = Math.sin(angle) * radius;
          z = Math.cos(angle) * radius + focusAmt * 0.85;
          y = Math.cos(angle * 1.5) * -0.35 + bob;
          rx = -spiralVel * 0.04;
          ry = angle * 0.65;
          rz = spiralVel * 0.025;
        }

        node.mesh.position.set(x, y, z);
        node.mesh.rotation.set(rx, ry, rz);

        const scale =
          (isFocused ? 1.06 : Math.max(0.7, 1 - absRel * 0.075)) +
          node.hoverLerp * 0.09;
        node.mesh.scale.setScalar(scale);

        const depthFactor = Math.max(0.28, (Math.cos(rel * 0.62) + 1) * 0.5);
        const u = node.material.uniforms;
        if (u.uOpacity) u.uOpacity.value = isFocused ? 0.98 : Math.max(0.28, depthFactor * 0.86);
        if (u.uTint) u.uTint.value = isFocused ? 1.04 : 0.52 + depthFactor * 0.48;
        if (u.uFocus) u.uFocus.value = focusAmt;
        if (u.uHover) u.uHover.value = node.hoverLerp;
        if (u.uVelocity) u.uVelocity.value = spiralVel;
        if (u.uTime) u.uTime.value = elapsed + node.index * 0.37;
      }

      if (pulseRef.current > 0.001) {
        pulseRef.current *= 0.9;
      } else {
        pulseRef.current = 0;
      }

      postUniforms.uMode.value = shaderModeRef.current;
      postUniforms.uMouse.value.set(
        pointerNormRef.current.x,
        1.0 - pointerNormRef.current.y,
      );
      postUniforms.uPulse.value = pulseRef.current;
      postUniforms.uPulseOrigin.value.set(
        pulseOriginRef.current.x,
        1.0 - pulseOriginRef.current.y,
      );

      renderer.setRenderTarget(renderTarget);
      renderer.clear();
      renderer.render(centerpieceScene, camera);

      renderer.setRenderTarget(null);
      renderer.clear();
      renderer.render(postScene, postCamera);

      renderer.clearDepth();
      renderer.render(cardsScene, camera);

      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      renderTarget.dispose();
      asciiAtlas.dispose();
      planeGeo.dispose();
      postMat.dispose();
      sculptMat.dispose();
      singularityRig.diskMat.dispose();
      spiralNodes.forEach((n) => {
        n.texture.dispose();
        n.material.dispose();
      });
      renderer.dispose();
    };
  }, [projects, count]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("a, button")) return;
    draggingRef.current = true;
    dragMovedRef.current = false;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };

    const rect = e.currentTarget.getBoundingClientRect();
    pulseOriginRef.current = {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    };
    pulseRef.current = 1.0;
    playClick();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    pointerNormRef.current = { x: nx, y: ny };
    pointerNdcRef.current.set(nx * 2 - 1, -(ny * 2 - 1));

    if (!draggingRef.current) return;
    const dx = e.clientX - lastPointerRef.current.x;
    if (Math.abs(dx) > 4) dragMovedRef.current = true;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    dragOffsetRef.current -= dx * 0.008;
  };

  const handlePointerUp = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (!dragMovedRef.current && hoveredSlug) {
      router.push(`/projects/${hoveredSlug}`);
    }
  };

  const heroOpacity = Math.max(0.08, 1 - scrollPct / 28);
  const heroShift = Math.min(48, scrollPct * 1.15);

  return (
    <section
      ref={runwayRef}
      data-section="cortex-webgl"
      className="pf-scroll-runway"
      aria-label="Interactive 3D Portfolio Showcase"
    >
      <div
        ref={viewportRef}
        className="pf-sticky-viewport"
        data-cursor={hoveredSlug ? "OPEN" : "SCROLL"}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <canvas ref={canvasRef} className="pf-cortex-canvas" />

        {/* TOP-LEFT: SCULPTURAL SYNE IDENTITY (ZERO COLLEGE / SPATIAL CLUTTER) */}
        <div
          className="pf-hero-float"
          style={{
            opacity: heroOpacity,
            transform: `translate3d(0, -${heroShift}px, 0)`,
          }}
        >
          <p className="pf-hero-eyebrow">{profileLocation.toUpperCase()} · IN</p>
          <h1 className="pf-hero-display-name" data-field="name">
            <span>SHRIDHAR</span>
            <span className="pf-text-stroke">H RAIKAR</span>
          </h1>
          <p className="pf-hero-subtitle">Software &amp; AI Engineer</p>
        </div>

        {/* TOP-RIGHT: BORDERLESS 3D CONCEPT RAIL */}
        <div className="pf-concept-switcher" role="group" aria-label="3D Concept Mode">
          {(
            [
              ["singularity", "01 SINGULARITY"],
              ["neural", "02 NEURAL SPIRAL"],
              ["monolith", "03 MONOLITH"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="pf-tab-btn"
              data-active={String(conceptMode === id)}
              onClick={() => {
                playModeSwitch();
                setConceptMode(id);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* RIGHT EDGE SCROLL PROGRESS LINE */}
        <div className="pf-scroll-vernier" aria-hidden="true">
          <div
            className="pf-scroll-vernier-fill"
            style={{ height: `${scrollPct}%` }}
          />
        </div>

        {/* BOTTOM-LEFT: FRAMELESS EDITORIAL PROJECT READOUT (NO BLACK BOX) */}
        {activeProject ? (
          <div
            className="pf-float-bl"
            data-entity="project"
            data-project-slug={activeProject.slug}
            data-project-status={activeProject.effectiveStatus}
          >
            <p className="pf-active-meta">
              {String(activeIndex + 1).padStart(2, "0")} /{" "}
              {String(count).padStart(2, "0")} ·{" "}
              {activeProject.effectiveStatus.toUpperCase()}
              {activeProject.hackathon ? ` · ${activeProject.hackathon}` : ""}
            </p>
            <h2 className="pf-active-title">{activeProject.title}</h2>
            <p className="pf-active-tagline">{activeProject.tagline}</p>

            <div className="pf-inline-links">
              <Link
                href={`/projects/${activeProject.slug}`}
                className="pf-inline-link"
                data-primary="true"
                onClick={() => playClick()}
              >
                DETAILS →
              </Link>
              {activeProject.liveUrl && activeProject.isLive ? (
                <a
                  href={`/go/${activeProject.slug}`}
                  rel="noopener noreferrer"
                  className="pf-inline-link"
                  data-action="visit-live"
                  onClick={() => playClick()}
                >
                  LIVE ↗
                </a>
              ) : null}
              {activeProject.repoUrl ? (
                <a
                  href={activeProject.repoUrl}
                  rel="noopener noreferrer"
                  className="pf-inline-link"
                  data-action="visit-repo"
                  onClick={() => playClick()}
                >
                  GITHUB ↗
                </a>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* BOTTOM-RIGHT: BORDERLESS RENDER STYLE RAIL */}
        <div className="pf-float-br">
          <div className="pf-shader-tabs" role="group" aria-label="Render style">
            {(
              [
                [0, "ASCII"],
                [1, "DITHER"],
                [2, "3D"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className="pf-tab-btn"
                data-active={String(shaderMode === val)}
                onClick={() => {
                  playModeSwitch();
                  setShaderMode(val);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="pf-scroll-hint">SCROLL TO EXPLORE · CLICK ANY CARD</span>
        </div>
      </div>
    </section>
  );
}
