"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { AsciiTitle } from "@/components/ascii-title";
import type { PublicProject } from "@/lib/data/projects";
import { drawProjectArtwork } from "@/lib/project-art";
import {
  playClick,
  playHoverTick,
  playModeSwitch,
  playSpiralSnap,
} from "@/lib/sound";

type ShaderMode = 0 | 1 | 2; // 0 = GLSL ASCII, 1 = BAYER DITHER, 2 = PURE NEURAL 3D

interface CortexWebGLProps {
  projects: PublicProject[];
  profileName: string;
  profileHandle: string;
  profileLocation: string;
  healthyCount: number;
  totalMonitored: number;
}

const ASCII_RAMP = " .,:;i1tfLCG08@#";

const APEX_ASCII_WORDMARK = [
  " ▄▀█ █▀█ █▀▀ ▀▄▀",
  " █▀█ █▀▀ ██▄ █ █",
].join("\n");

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

/**
 * Rich, bespoke monochrome specimen plate with unique procedural generative art
 * per project (no dead name-tag rectangles).
 */
function createSpecimenPlateTexture(
  project: PublicProject,
  index: number,
  total: number,
): THREE.CanvasTexture {
  const w = 800;
  const h = 520;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Deep matte obsidian substrate
    ctx.fillStyle = "rgba(8, 8, 8, 0.94)";
    ctx.fillRect(0, 0, w, h);

    // Top procedural monochrome generative artwork viewport (takes upper 58% of plate)
    drawProjectArtwork(ctx, project.slug, 20, 48, w - 40, 266, index * 0.65);

    // Subtle hairline frame + crisp white corner registration brackets
    ctx.strokeStyle = "rgba(232, 232, 228, 0.24)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(2, 2, w - 4, h - 4);

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    const b = 22;
    ctx.beginPath();
    ctx.moveTo(2, b); ctx.lineTo(2, 2); ctx.lineTo(b, 2);
    ctx.moveTo(w - b, 2); ctx.lineTo(w - 2, 2); ctx.lineTo(w - 2, b);
    ctx.moveTo(2, h - b); ctx.lineTo(2, h - 2); ctx.lineTo(b, h - 2);
    ctx.moveTo(w - b, h - 2); ctx.lineTo(w - 2, h - 2); ctx.lineTo(w - 2, h - b);
    ctx.stroke();

    // Top micro-telemetry strip above artwork
    ctx.fillStyle = "#9e9e98";
    ctx.font = '400 18px "IBM Plex Mono", monospace';
    ctx.fillText(
      `SPECIMEN ${String(index + 1).padStart(2, "0")}/${String(total).padStart(2, "0")}  //  ${project.slug.toUpperCase()}`,
      22,
      32,
    );

    const status = `${project.isLive ? "● " : "○ "}${project.effectiveStatus.toUpperCase()}`;
    const sw = ctx.measureText(status).width;
    ctx.fillStyle = project.isLive ? "#ffffff" : "#80807a";
    ctx.fillText(status, w - 22 - sw, 32);

    // Project Title in crisp IBM Plex Mono uppercase
    ctx.fillStyle = "#ffffff";
    const titleSize = project.title.length > 15 ? 36 : 44;
    ctx.font = `600 ${titleSize}px "IBM Plex Mono", monospace`;
    ctx.fillText(project.title.toUpperCase(), 24, 372, w - 48);

    // Hackathon / Event line
    ctx.fillStyle = "#a2a29c";
    ctx.font = '300 19px "IBM Plex Mono", monospace';
    const sub = project.hackathon
      ? `▸ ${project.hackathon.toUpperCase()}`
      : `▸ /PROJECTS/${project.slug.toUpperCase()}`;
    ctx.fillText(sub, 24, 412, w - 48);

    // Bottom hairline & micro-actions
    ctx.strokeStyle = "rgba(232, 232, 228, 0.16)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(24, 444);
    ctx.lineTo(w - 24, 444);
    ctx.stroke();

    ctx.fillStyle = "#d8d8d2";
    ctx.font = '400 18px "IBM Plex Mono", monospace';
    ctx.fillText(
      project.featured ? "★ CORE NODE" : "ARCHIVE NODE",
      24,
      484,
    );
    const cta = project.liveUrl ? "[ INSPECT / LAUNCH ↗ ]" : "[ OPEN DOSSIER → ]";
    const cw = ctx.measureText(cta).width;
    ctx.fillStyle = "#ffffff";
    ctx.fillText(cta, w - 24 - cw, 484);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a volumetric, sculpted 3D anatomical Human Brain + Central Nervous System:
 * - Sculpted dual cerebral hemispheres with deep gyri/sulci ridge folds + custom Fresnel/scanline GLSL shader
 * - Sculpted striated cerebellum lobes
 * - 3D TubeGeometry brainstem + S-curved spinal cord + 24 vertebral rings + 18-level bilateral 3D nerve root tubes
 * - Outer topographic contour wireframe + 2,600 synaptic particles + 140 traveling action-potential pulses
 * - 3 stereotactic gimbal rings with degree ticks
 */
function buildSculptedNeuralCns(): {
  group: THREE.Group;
  cortexMat: THREE.ShaderMaterial;
  sparkMat: THREE.ShaderMaterial;
  pulsePoints: THREE.Points;
  pulsePhases: Float32Array;
  pulsePaths: THREE.CatmullRomCurve3[];
  rings: THREE.Group;
} {
  const group = new THREE.Group();

  // Custom Volumetric Anatomical Rim + Directional + Neural Scan-Wave GLSL Shader
  const cortexMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uVelocity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vWorldPos;
      varying float vElevation;

      void main() {
        vElevation = length(position);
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
      varying float vElevation;

      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(vViewPos);

        // Dual key + rim anatomical studio lighting for crisp gyri/sulci relief
        vec3 L1 = normalize(vec3(0.65, 0.85, 0.72));
        vec3 L2 = normalize(vec3(-0.75, -0.25, 0.55));
        float diff1 = max(dot(N, L1), 0.0);
        float diff2 = max(dot(N, L2), 0.0) * 0.42;

        // Sharp Fresnel edge highlight so silhouettes blaze cleanly in ASCII/Dither modes
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.2);

        // Dual traveling neural scan bands sweeping vertically through brain & spine
        float scanA = exp(-pow(fract(vWorldPos.y * 0.22 - uTime * 0.32) - 0.5, 2.0) * 95.0);
        float scanB = exp(-pow(fract(vWorldPos.y * 0.14 + uTime * 0.2) - 0.5, 2.0) * 65.0);

        // Micro cortical contour ridges
        float contour = smoothstep(0.75, 1.0, abs(sin(vWorldPos.y * 16.0 + vWorldPos.x * 8.0)));

        float luma = 0.08
          + diff1 * 0.62
          + diff2 * 0.28
          + fresnel * 0.78
          + scanA * (0.45 + min(0.5, abs(uVelocity) * 0.35))
          + scanB * 0.22
          + contour * 0.08;

        luma = clamp(luma, 0.04, 1.0);
        gl_FragColor = vec4(vec3(luma * 0.96, luma * 0.96, luma * 0.93), 1.0);
      }
    `,
  });

  // 1) Sculpted Dual Cerebral Hemispheres (high-res gyri/sulci ridge displacement)
  const buildHemisphere = (side: -1 | 1): THREE.Mesh => {
    const geo = new THREE.SphereGeometry(1.0, 88, 60);
    const pos = geo.attributes.position as THREE.BufferAttribute;

    for (let i = 0; i < pos.count; i += 1) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      // Authentic human cerebral proportions (A-P elongated, arched dome, temporal lobe bulge)
      x *= 0.92;
      y *= 1.06;
      z *= 1.54;

      // Flatten medial longitudinal fissure cleanly
      if (side * x < 0) {
        x *= 0.16;
      }

      // Frontal pole curve & temporal lobe lateral protrusion
      if (z > 0.35) x *= 0.9;
      if (y < -0.1 && z > -0.45 && z < 0.68) {
        x *= 1.16;
        y -= 0.16;
      }
      if (y < -0.58) {
        y = -0.58 + (y + 0.58) * 0.3;
      }

      // Deep domain-warped gyri/sulci ridge folding (sharp valleys, puffed crowns!)
      const warp = Math.sin(x * 4.5 + z * 3.8) * 0.35;
      const ridge1 = 1.0 - Math.abs(Math.sin(x * 7.2 + z * 5.6 + warp));
      const ridge2 = 1.0 - Math.abs(Math.cos(y * 7.8 - z * 6.2 - warp));
      const fine = Math.sin(z * 14.0 + y * 11.0 + x * 9.0) * 0.5 + 0.5;

      const displacement =
        Math.pow(ridge1, 1.6) * 0.115 +
        Math.pow(ridge2, 1.8) * 0.085 +
        fine * 0.025;

      const r = 1.06 + displacement;
      pos.setXYZ(i, x * r + side * 0.62, y * r + 2.35, z * r);
    }

    geo.computeVertexNormals();
    return new THREE.Mesh(geo, cortexMat);
  };

  const leftHemi = buildHemisphere(-1);
  const rightHemi = buildHemisphere(1);
  group.add(leftHemi, rightHemi);

  // Subtle topographic contour wireframe hovering 4% outside the cortex
  const wireMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    wireframe: true,
    transparent: true,
    opacity: 0.075,
  });
  const wireLeft = new THREE.Mesh(leftHemi.geometry, wireMat);
  const wireRight = new THREE.Mesh(rightHemi.geometry, wireMat);
  wireLeft.scale.setScalar(1.045);
  wireRight.scale.setScalar(1.045);
  group.add(wireLeft, wireRight);

  // 2) Twin Striated Cerebellum Lobes
  ([-1, 1] as const).forEach((side) => {
    const cGeo = new THREE.SphereGeometry(0.56, 48, 32);
    const pos = cGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const folia = Math.sin(y * 34.0) * 0.035;
      pos.setXYZ(
        i,
        x * (1.12 + folia) + side * 0.48,
        y * 0.72 + 1.22,
        z * (0.9 + folia) - 0.96,
      );
    }
    cGeo.computeVertexNormals();
    group.add(new THREE.Mesh(cGeo, cortexMat));
  });

  // 3) Sculpted 3D Brainstem + S-Curved Spinal Cord + 24 Vertebral Discs + 18-Level Bilateral Nerve Tubes
  const spineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.95, -0.18),
    new THREE.Vector3(0, 0.95, -0.28),
    new THREE.Vector3(0, -0.4, -0.05),
    new THREE.Vector3(0, -1.95, 0.22),
    new THREE.Vector3(0, -3.75, -0.12),
    new THREE.Vector3(0, -5.7, 0.08),
  ]);

  const cordGeo = new THREE.TubeGeometry(spineCurve, 96, 0.2, 16, false);
  group.add(new THREE.Mesh(cordGeo, cortexMat));

  // Pons / medulla bulge at top of brainstem
  const ponsGeo = new THREE.SphereGeometry(0.42, 24, 20);
  ponsGeo.scale(1.0, 1.35, 0.95);
  const pons = new THREE.Mesh(ponsGeo, cortexMat);
  pons.position.set(0, 1.48, -0.22);
  group.add(pons);

  // 24 Sculpted 3D Vertebral Rings along the spine
  const discGeo = new THREE.TorusGeometry(0.32, 0.055, 10, 28);
  for (let i = 0; i < 24; i += 1) {
    const t = 0.08 + (i / 23) * 0.88;
    const pt = spineCurve.getPointAt(t);
    const tangent = spineCurve.getTangentAt(t);
    const ring = new THREE.Mesh(discGeo, cortexMat);
    ring.position.copy(pt);
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent);
    const s = 1.0 - Math.abs(t - 0.45) * 0.25;
    ring.scale.set(s, s, 1.0);
    group.add(ring);
  }

  // Bilateral 3D Peripheral Nerve Root Tubes + Axon Pulse Paths
  const pulsePaths: THREE.CatmullRomCurve3[] = [spineCurve];
  for (let i = 0; i < 18; i += 1) {
    const t = 0.1 + (i / 17) * 0.86;
    const origin = spineCurve.getPointAt(t);
    ([-1, 1] as const).forEach((side) => {
      const span = 1.65 + Math.sin(t * Math.PI) * 2.1;
      const mid = origin
        .clone()
        .add(new THREE.Vector3(side * span * 0.48, -0.24, 0.3));
      const end = origin
        .clone()
        .add(
          new THREE.Vector3(
            side * span,
            -0.78 - (i % 3) * 0.18,
            Math.cos(i * 0.85) * 0.55,
          ),
        );
      const curve = new THREE.CatmullRomCurve3([origin, mid, end]);
      const nerveGeo = new THREE.TubeGeometry(curve, 18, 0.022, 6, false);
      group.add(new THREE.Mesh(nerveGeo, cortexMat));
      pulsePaths.push(curve);
    });
  }

  // 4) 2,600 Ambient Synaptic Sparks orbiting the CNS
  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const sparkPos: number[] = [];
  const sparkSize: number[] = [];
  for (let i = 0; i < 2600; i += 1) {
    const theta = rand() * Math.PI * 2;
    const r = 1.4 + rand() * 4.8;
    const y = -6.0 + rand() * 10.5;
    sparkPos.push(Math.cos(theta) * r, y, Math.sin(theta) * r);
    sparkSize.push(1.4 + rand() * 2.8);
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute("position", new THREE.Float32BufferAttribute(sparkPos, 3));
  sparkGeo.setAttribute("aSize", new THREE.Float32BufferAttribute(sparkSize, 1));
  const sparkMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        p.y += sin(uTime * 0.8 + p.x * 1.3) * 0.12;
        vAlpha = 0.25 + 0.55 * (0.5 + 0.5 * sin(uTime * 2.4 + p.y * 2.0 + p.z));
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = aSize * uPixelRatio * (8.0 / max(1.0, -mvPos.z));
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float core = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(vec3(0.95), core * vAlpha * 0.72);
      }
    `,
  });
  group.add(new THREE.Points(sparkGeo, sparkMat));

  // 5) 140 Traveling Action Potential Pulses racing along the spine & peripheral nerves
  const pulseCount = 140;
  const pulsePos = new Float32Array(pulseCount * 3);
  const pulsePhases = new Float32Array(pulseCount);
  for (let i = 0; i < pulseCount; i += 1) {
    pulsePhases[i] = rand();
  }
  const pulseGeo = new THREE.BufferGeometry();
  pulseGeo.setAttribute("position", new THREE.BufferAttribute(pulsePos, 3));
  const pulseMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.14,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const pulsePoints = new THREE.Points(pulseGeo, pulseMat);
  group.add(pulsePoints);

  // 6) Three Precision Stereotactic Gimbal Rings around the Cranium
  const rings = new THREE.Group();
  rings.position.set(0, 2.25, 0);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xd0d0ca,
    transparent: true,
    opacity: 0.28,
  });
  [
    { r: 2.75, rx: Math.PI / 2.2, ry: 0.2 },
    { r: 3.3, rx: Math.PI / 3.1, ry: -0.6 },
    { r: 3.85, rx: Math.PI / 1.75, ry: 0.85 },
  ].forEach((cfg) => {
    const mesh = new THREE.Mesh(
      new THREE.TorusGeometry(cfg.r, 0.008, 6, 128),
      ringMat,
    );
    mesh.rotation.set(cfg.rx, cfg.ry, 0);
    rings.add(mesh);
  });
  group.add(rings);

  return { group, cortexMat, sparkMat, pulsePoints, pulsePhases, pulsePaths, rings };
}

/** Custom GLSL Shader for 3D Spiral Specimen Cards: velocity-reactive bend + live scan sheen */
const CARD_VERT = /* glsl */ `
  uniform float uVelocity;
  uniform float uFocus;
  uniform float uHover;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 p = position;
    // Dynamic 3D curvature when scrolling fast — feels like a physical kinetic cinema reel
    float curve = clamp(uVelocity * 0.26, -0.45, 0.45);
    p.z += (p.x * p.x) * curve * 0.35;
    p.y += sin(p.x * 1.4) * curve * 0.14;
    p.z += uHover * 0.18;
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

    // Subtle live scanning sheen across active or hovered specimen plate
    float scanPos = fract(uTime * 0.42);
    float scan = exp(-pow(vUv.y - scanPos, 2.0) * 140.0) * (uFocus * 0.28 + uHover * 0.35);
    col += vec3(scan);

    // Subtle hover rim brighten
    float edge = max(
      smoothstep(0.46, 0.5, abs(vUv.x - 0.5)),
      smoothstep(0.46, 0.5, abs(vUv.y - 0.5))
    );
    col += vec3(edge * (uFocus * 0.22 + uHover * 0.45));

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
      vec3 mono = mix(vec3(0.02, 0.02, 0.02), vec3(0.96, 0.96, 0.94), val);
      gl_FragColor = vec4(mono, 1.0);
      return;
    }

    if (uMode == 1) {
      float c = luma(texture2D(tDiffuse, uv).rgb);
      float threshold = bayer4(floor(fragCoord * 0.5));
      float dithered = step(threshold, clamp(c * 1.24 + ring * 0.35, 0.0, 1.0));
      vec3 mono = mix(vec3(0.02, 0.02, 0.02), vec3(0.94, 0.94, 0.91), dithered);
      gl_FragColor = vec4(mono, 1.0);
      return;
    }

    // MODE 0: High-resolution GLSL ASCII Hybrid (crisp 7px glyph quantization)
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

    vec3 bg = vec3(0.02, 0.02, 0.02);
    vec3 fg = vec3(0.95, 0.95, 0.92) * mix(0.28, 1.0, intensity);
    vec3 color = mix(bg, fg, glyphMask * step(0.045, intensity));
    gl_FragColor = vec4(color, 1.0);
  }
`;

export function CortexWebGL({
  projects,
  profileName,
  profileHandle,
  profileLocation,
  healthyCount,
  totalMonitored,
}: CortexWebGLProps) {
  const router = useRouter();
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [shaderMode, setShaderMode] = useState<ShaderMode>(0);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [scrollPct, setScrollPct] = useState<number>(0);
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [telemetry, setTelemetry] = useState({
    theta: "000.0",
    vel: "0.00",
    fps: 60,
    eeg: "▁▂▃▂▁▂▄▆▄▂▁▂▃▂▁▂",
    region: "FRONTAL CORTEX",
  });

  const shaderModeRef = useRef<ShaderMode>(shaderMode);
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

  // Scroll listener driving the 600vh sticky runway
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
    renderer.setClearColor(0x050505, 1);
    renderer.autoClear = false;

    const cnsScene = new THREE.Scene();
    const spiralScene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 100);
    camera.position.set(0, 1.8, 9.2);

    const cns = buildSculptedNeuralCns();
    if (cns.sparkMat.uniforms.uPixelRatio) {
      cns.sparkMat.uniforms.uPixelRatio.value = dpr;
    }
    cns.group.scale.setScalar(1.24);
    cns.group.position.set(0, 0.25, 0);
    cnsScene.add(cns.group);

    // Living 3D Spiral Specimen Plates (subdivided plane for smooth GLSL velocity bend)
    const spiralGroup = new THREE.Group();
    spiralScene.add(spiralGroup);
    const planeGeo = new THREE.PlaneGeometry(2.15, 1.4, 20, 12);

    const spiralNodes = projects.map((project, idx) => {
      const texture = createSpecimenPlateTexture(project, idx, projects.length);
      const material = new THREE.ShaderMaterial({
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: {
          uMap: { value: texture },
          uOpacity: { value: 0.92 },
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
      return { index: idx, project, mesh, texture, material, hoverLerp: 0 };
    });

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
    let lastTime = performance.now();
    let frameCount = 0;
    let fpsAccum = 0;
    let currentFps = 60;
    let hudTimer = 0;
    const eegGlyphs = "▁▂▃▄▅▆▇█";
    const eegHistory = new Array<number>(16).fill(1);

    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const elapsed = now * 0.001;

      frameCount += 1;
      fpsAccum += dt;
      if (fpsAccum >= 0.5) {
        currentFps = Math.round(frameCount / fpsAccum);
        frameCount = 0;
        fpsAccum = 0;
      }

      // Inertial smooth scroll + live velocity tracking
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

      // Update sculpted 3D CNS shaders & action-potential pulses
      if (cns.cortexMat.uniforms.uTime) cns.cortexMat.uniforms.uTime.value = elapsed;
      if (cns.cortexMat.uniforms.uVelocity) cns.cortexMat.uniforms.uVelocity.value = scrollVelocity;
      if (cns.sparkMat.uniforms.uTime) cns.sparkMat.uniforms.uTime.value = elapsed;

      if (!reducedMotion) {
        cns.group.rotation.y = elapsed * 0.16 + progress * Math.PI * 2.6;
        cns.rings.rotation.y = -elapsed * 0.32 - progress * 2.0;
        cns.rings.rotation.z = Math.sin(elapsed * 0.4) * 0.14;

        const pAttr = cns.pulsePoints.geometry.attributes
          .position as THREE.BufferAttribute;
        const speedBoost = 1 + Math.min(2.5, Math.abs(scrollVelocity) * 0.8);
        for (let i = 0; i < cns.pulsePhases.length; i += 1) {
          const next =
            ((cns.pulsePhases[i] ?? 0) + dt * (0.26 + (i % 5) * 0.06) * speedBoost) % 1;
          cns.pulsePhases[i] = next;
          const curve = cns.pulsePaths[i % cns.pulsePaths.length];
          if (curve) {
            const pt = curve.getPointAt(next);
            pAttr.setXYZ(i, pt.x, pt.y, pt.z);
          }
        }
        pAttr.needsUpdate = true;
      }

      // Dramatic Scroll-Choreographed 3D Camera Flight down the entire CNS
      const camYTarget = 2.45 - progress * 5.6 + (0.5 - pointerNormRef.current.y) * 0.9;
      const camXTarget =
        (pointerNormRef.current.x - 0.5) * 1.65 +
        Math.sin(progress * Math.PI * 2.5) * 0.95;
      const camZTarget = 8.9 - Math.sin(progress * Math.PI) * 1.25;
      camera.position.x += (camXTarget - camera.position.x) * 0.075;
      camera.position.y += (camYTarget - camera.position.y) * 0.075;
      camera.position.z += (camZTarget - camera.position.z) * 0.075;
      camera.lookAt(0, 1.9 - progress * 5.2, 0);

      // Raycast living 3D spiral specimen plates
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

      // Position & animate living 3D spiral plates orbiting around the sculpted CNS
      const sp = spiralPosRef.current;
      const spiralCenterY = 1.9 - progress * 5.2;
      for (const node of spiralNodes) {
        let rel = (node.index - sp) % count;
        if (rel > count / 2) rel -= count;
        if (rel < -count / 2) rel += count;

        const absRel = Math.abs(rel);
        const visible = absRel <= 4.6;
        node.mesh.visible = visible;
        if (!visible) continue;

        const isHovered = node.index === lastHoveredIdx;
        node.hoverLerp += ((isHovered ? 1 : 0) - node.hoverLerp) * 0.14;

        const angle = rel * 0.78;
        const radius = 4.15;
        const bob = Math.sin(elapsed * 1.4 + node.index * 0.9) * 0.055;
        const x = Math.sin(angle) * radius;
        const z = Math.cos(angle) * radius;
        const y = spiralCenterY - rel * 1.05 + bob;

        const isFocused = absRel < 0.44;
        const focusAmt = Math.max(0, 1 - absRel / 0.85);
        node.mesh.position.set(x, y, z + focusAmt * 0.65);
        node.mesh.rotation.set(
          -spiralVel * 0.06,
          angle * 0.82,
          rel * -0.03 + spiralVel * 0.03,
        );

        const scale =
          (isFocused ? 1.12 : Math.max(0.68, 1 - absRel * 0.08)) +
          node.hoverLerp * 0.08;
        node.mesh.scale.setScalar(scale);

        const depthFactor = Math.max(0.24, (Math.cos(angle) + 1) * 0.5);
        const u = node.material.uniforms;
        if (u.uOpacity) u.uOpacity.value = isFocused ? 0.99 : Math.max(0.22, depthFactor * 0.88);
        if (u.uTint) u.uTint.value = isFocused ? 1.0 : 0.45 + depthFactor * 0.55;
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

      // Pass 1: Render volumetric sculpted 3D CNS to offscreen target
      renderer.setRenderTarget(renderTarget);
      renderer.clear();
      renderer.render(cnsScene, camera);

      // Pass 2: Full-screen GLSL ASCII / Bayer Dither / Neural 3D composite
      renderer.setRenderTarget(null);
      renderer.clear();
      renderer.render(postScene, postCamera);

      // Pass 3: Render living 3D specimen plates cleanly composited in depth
      renderer.clearDepth();
      renderer.render(spiralScene, camera);

      hudTimer += dt;
      if (hudTimer >= 0.09) {
        hudTimer = 0;
        const speed = Math.min(
          1,
          Math.abs(spiralVel) * 0.45 + pulseRef.current * 0.8 + 0.16,
        );
        eegHistory.shift();
        eegHistory.push(Math.min(7, Math.floor(speed * 7.99)));
        const deg = (((cns.group.rotation.y * 180) / Math.PI) % 360 + 360) % 360;
        const region =
          progress < 0.25
            ? "FRONTAL CORTEX"
            : progress < 0.48
              ? "CEREBELLUM / PONS"
              : progress < 0.76
                ? "THORACIC SPINE"
                : "LUMBAR PLEXUS";
        setTelemetry({
          theta: deg.toFixed(1).padStart(5, "0"),
          vel: Math.abs(spiralVel).toFixed(2),
          fps: currentFps,
          eeg: eegHistory.map((v) => eegGlyphs[v] ?? "▁").join(""),
          region,
        });
      }

      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      renderTarget.dispose();
      asciiAtlas.dispose();
      planeGeo.dispose();
      postMat.dispose();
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

  // Dynamic ASCII scroll bar (16 blocks)
  const filledBlocks = Math.round((scrollPct / 100) * 16);
  const asciiProgressBar =
    "█".repeat(filledBlocks) + "░".repeat(Math.max(0, 16 - filledBlocks));

  // Hero text glides smoothly with scroll
  const heroOpacity = Math.max(0.14, 1 - scrollPct / 34);
  const heroShift = Math.min(48, scrollPct * 1.1);

  return (
    <section
      ref={runwayRef}
      data-section="cortex-webgl"
      className="pf-scroll-runway"
      aria-label="Scroll-driven 3D CNS and Living Action Spiral"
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

        {/* TOP-LEFT: KINETIC ASCII BLOCK WORDMARK + DECODED IDENTITY + MICRO-ANNOTATIONS */}
        <div
          className="pf-hero-float"
          style={{
            opacity: heroOpacity,
            transform: `translate3d(0, -${heroShift}px, 0)`,
          }}
        >
          <div className="pf-micro-ruler">
            <span>▛ 00.01</span>
            <span className="pf-micro-ruler-line" />
            <span>{profileLocation.toUpperCase()} · 12.9716°N 77.5946°E</span>
            <span className="pf-micro-ruler-line" />
            <span>┃▌█▐▌┃█</span>
          </div>

          <pre className="pf-ascii-wordmark" aria-hidden="true">
            {APEX_ASCII_WORDMARK}
          </pre>

          <div className="pf-minimal-name-row">
            <AsciiTitle
              as="h1"
              text={profileName.toUpperCase()}
              sublabel={`// ${profileHandle.toUpperCase()}`}
              className="pf-ascii-hero-name"
            />
          </div>

          <div className="pf-annotation-cloud">
            <span>
              ANATOMY <strong>{telemetry.region}</strong>
            </span>
            <span>
              NODES{" "}
              <strong>
                {healthyCount}/{totalMonitored} LIVE
              </strong>
            </span>
            <span>
              [{asciiProgressBar}] <strong>{String(scrollPct).padStart(3, "0")}%</strong>
            </span>
          </div>
        </div>

        {/* TOP-RIGHT: LIVE SYNAPTIC TELEMETRY */}
        <aside className="pf-float-tr" aria-hidden="true">
          <span className="pf-eeg-inline">{telemetry.eeg}</span>
          <span>
            θ <strong>{telemetry.theta}°</strong> · VEL{" "}
            <strong>{telemetry.vel}</strong> · <strong>{telemetry.fps}</strong> FPS
          </span>
          <span>
            LOCK{" "}
            <strong>
              {String(activeIndex + 1).padStart(2, "0")}/
              {String(count).padStart(2, "0")}
            </strong>{" "}
            · {hoveredSlug ? hoveredSlug.toUpperCase() : telemetry.region}
          </span>
        </aside>

        {/* RIGHT EDGE HAIRLINE SCROLL VERNIER */}
        <div className="pf-scroll-vernier" aria-hidden="true">
          <div
            className="pf-scroll-vernier-fill"
            style={{ height: `${scrollPct}%` }}
          />
        </div>

        {/* BOTTOM-LEFT: ACTIVE SPIRAL SPECIMEN HUD */}
        {activeProject ? (
          <div
            className="pf-float-bl"
            data-entity="project"
            data-project-slug={activeProject.slug}
            data-project-status={activeProject.effectiveStatus}
          >
            <div className="pf-micro-ruler" style={{ marginBottom: 4 }}>
              <span>
                {String(activeIndex + 1).padStart(2, "0")} /{" "}
                {String(count).padStart(2, "0")}
              </span>
              <span className="pf-micro-ruler-line" />
              <span>{activeProject.effectiveStatus.toUpperCase()}</span>
              {activeProject.hackathon ? (
                <>
                  <span className="pf-micro-ruler-line" />
                  <span>{activeProject.hackathon.toUpperCase()}</span>
                </>
              ) : null}
            </div>

            <h2 className="pf-active-title">{activeProject.title.toUpperCase()}</h2>

            <div className="pf-inline-links">
              <Link
                href={`/projects/${activeProject.slug}`}
                className="pf-inline-link"
                data-primary="true"
                data-cursor="DOSSIER"
                onClick={() => playClick()}
              >
                [ INSPECT → ]
              </Link>
              {activeProject.liveUrl && activeProject.isLive ? (
                <a
                  href={`/go/${activeProject.slug}`}
                  rel="noopener noreferrer"
                  className="pf-inline-link"
                  data-action="visit-live"
                  data-cursor="LIVE"
                  onClick={() => playClick()}
                >
                  [ LIVE ↗ ]
                </a>
              ) : null}
              {activeProject.repoUrl ? (
                <a
                  href={activeProject.repoUrl}
                  rel="noopener noreferrer"
                  className="pf-inline-link"
                  data-action="visit-repo"
                  data-cursor="REPO"
                  onClick={() => playClick()}
                >
                  [ REPO ↗ ]
                </a>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* BOTTOM-RIGHT: GLSL SHADER SWITCHER */}
        <div className="pf-float-br">
          <div className="pf-shader-tabs" role="group" aria-label="GLSL shader mode">
            {(
              [
                [0, "01 ASCII"],
                [1, "02 DITHER"],
                [2, "03 NEURAL 3D"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className="pf-shader-tab"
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
          <span>SCROLL TO DESCEND CNS · DRAG OR CLICK ANY SPECIMEN</span>
        </div>
      </div>
    </section>
  );
}
