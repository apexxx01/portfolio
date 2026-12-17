"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { PublicProject } from "@/lib/data/projects";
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

/** Compact, airy, ultra-readable monochrome floating specimen plate (no bulky black box) */
function createCompactPlateTexture(
  project: PublicProject,
  index: number,
  total: number,
): THREE.CanvasTexture {
  const w = 768;
  const h = 440;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Smoked translucent charcoal plate
    ctx.fillStyle = "rgba(10, 10, 10, 0.86)";
    ctx.fillRect(0, 0, w, h);

    // Whisper-thin hairline border + corner registration ticks
    ctx.strokeStyle = "rgba(232, 232, 228, 0.28)";
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, w - 4, h - 4);

    // Crisp corner L-brackets
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    const b = 22;
    ctx.beginPath();
    ctx.moveTo(2, b); ctx.lineTo(2, 2); ctx.lineTo(b, 2);
    ctx.moveTo(w - b, 2); ctx.lineTo(w - 2, 2); ctx.lineTo(w - 2, b);
    ctx.moveTo(2, h - b); ctx.lineTo(2, h - 2); ctx.lineTo(b, h - 2);
    ctx.moveTo(w - b, h - 2); ctx.lineTo(w - 2, h - 2); ctx.lineTo(w - 2, h - b);
    ctx.stroke();

    // Top micro-telemetry line
    ctx.fillStyle = "#989892";
    ctx.font = '400 22px "IBM Plex Mono", monospace';
    ctx.fillText(
      `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`,
      36,
      54,
    );

    const status = project.effectiveStatus.toUpperCase();
    const sw = ctx.measureText(status).width;
    ctx.fillStyle = project.isLive ? "#ffffff" : "#787872";
    ctx.fillText(status, w - 36 - sw, 54);

    // Minimalist Light-weight title
    ctx.fillStyle = "#ffffff";
    const titleSize = project.title.length > 14 ? 54 : 66;
    ctx.font = `300 ${titleSize}px "Inter", "Helvetica Neue", sans-serif`;
    ctx.fillText(project.title, 36, 198, w - 72);

    // Event / route micro-annotation
    ctx.fillStyle = "#9a9a94";
    ctx.font = '300 22px "IBM Plex Mono", monospace';
    const sub = project.hackathon
      ? project.hackathon.toUpperCase()
      : `/projects/${project.slug}`;
    ctx.fillText(sub, 36, 254, w - 72);

    // Subtle hairline separator
    ctx.strokeStyle = "rgba(232, 232, 228, 0.16)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(36, 316);
    ctx.lineTo(w - 36, 316);
    ctx.stroke();

    // Bottom minimalist link cues
    ctx.fillStyle = "#d8d8d4";
    ctx.font = '400 20px "IBM Plex Mono", monospace';
    ctx.fillText(project.featured ? "FEATURED" : "ARCHIVE", 36, 376);
    const cta = project.liveUrl ? "INSPECT ↗" : "DOSSIER →";
    const cw = ctx.measureText(cta).width;
    ctx.fillText(cta, w - 36 - cw, 376);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * High-Density Procedural 3D Anatomical Human Brain + Central Nervous System
 * 6,500+ custom GLSL glowing neurons + 240+ luminous synaptic fiber tracts + live action potentials
 */
function buildNeuralCns(): {
  group: THREE.Group;
  neuronMat: THREE.ShaderMaterial;
  pulsePoints: THREE.Points;
  pulsePhases: Float32Array;
  pulsePaths: THREE.CatmullRomCurve3[];
  rings: THREE.Group;
} {
  const group = new THREE.Group();

  // Deterministic PRNG for clean repeatable anatomy
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const positions: number[] = [];
  const sizes: number[] = [];
  const brightness: number[] = [];

  // 1) Dual Cerebral Hemispheres — 4,400 cortical neurons arranged on folded gyri/sulci surface
  const cortexPoints: THREE.Vector3[] = [];
  for (let i = 0; i < 4400; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const u = rand();
    const v = rand();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);

    let x = Math.sin(phi) * Math.cos(theta);
    let y = Math.cos(phi);
    let z = Math.sin(phi) * Math.sin(theta);

    // Sculpt authentic brain proportions: elongated A-P (Z), arched crown (Y), narrow medial fissure (X)
    x *= 0.88;
    y *= 1.02;
    z *= 1.48;

    // Flatten medial longitudinal fissure
    if (side * x < 0) {
      x *= 0.16;
    }

    // Frontal pole taper + occipital curve + temporal bulge
    if (z > 0.3) x *= 0.92;
    if (y < -0.15 && z > -0.5 && z < 0.65) {
      x *= 1.16;
      y -= 0.14;
    }
    if (y < -0.55) {
      y = -0.55 + (y + 0.55) * 0.32;
    }

    // Multi-frequency gyri / sulci cortical folding
    const sulci =
      Math.sin(x * 7.5 + z * 5.2) * Math.cos(y * 7.0 - z * 4.4) * 0.11 +
      Math.sin(z * 12.2 + y * 6.5) * 0.045;

    const r = 1.15 + sulci;
    const px = x * r + side * 0.62;
    const py = y * r + 2.35;
    const pz = z * r;

    positions.push(px, py, pz);
    // Brighter on gyral crowns, darker inside sulcal valleys for unmistakable 3D cortical relief!
    const crown = Math.max(0.18, Math.min(1.0, 0.55 + sulci * 4.2));
    brightness.push(crown);
    sizes.push(2.4 + crown * 2.8);

    if (i % 18 === 0) {
      cortexPoints.push(new THREE.Vector3(px, py, pz));
    }
  }

  // 2) Twin Cerebellum Lobes (600 striated neurons beneath occipital lobes)
  for (let i = 0; i < 600; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const r = 0.52 + Math.sin(phi * 16) * 0.03;
    const px = Math.sin(phi) * Math.cos(theta) * r * 1.1 + side * 0.45;
    const py = Math.cos(phi) * r * 0.68 + 1.25;
    const pz = Math.sin(phi) * Math.sin(theta) * r * 0.85 - 0.88;
    positions.push(px, py, pz);
    brightness.push(0.75);
    sizes.push(2.2);
  }

  // 3) Brainstem + Graceful S-Curved Spinal Cord + 28 Vertebral Ganglia + Bilateral Nerve Plexuses
  const spineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.85, -0.15),
    new THREE.Vector3(0, 0.9, -0.26),
    new THREE.Vector3(0, -0.45, -0.04),
    new THREE.Vector3(0, -2.0, 0.18),
    new THREE.Vector3(0, -3.7, -0.1),
    new THREE.Vector3(0, -5.4, 0.06),
  ]);

  // 950 spinal cord & ganglion neurons
  for (let i = 0; i < 950; i += 1) {
    const t = rand();
    const pt = spineCurve.getPointAt(t);
    const angle = rand() * Math.PI * 2;
    const rad = (0.14 + Math.sin(t * 28 * Math.PI) * 0.05) * Math.sqrt(rand());
    positions.push(
      pt.x + Math.cos(angle) * rad,
      pt.y,
      pt.z + Math.sin(angle) * rad,
    );
    brightness.push(0.55 + Math.abs(Math.sin(t * 28 * Math.PI)) * 0.45);
    sizes.push(2.5);
  }

  // Luminous Synaptic Fiber Tracts (intra-cortical + spinal + bilateral peripheral nerve plexuses)
  const linePositions: number[] = [];
  const pulsePaths: THREE.CatmullRomCurve3[] = [spineCurve];

  // Intra-cortical synaptic connections between nearby cortical clusters
  for (let i = 0; i < cortexPoints.length; i += 1) {
    const a = cortexPoints[i];
    if (!a) continue;
    for (let j = i + 1; j < cortexPoints.length; j += 1) {
      const b = cortexPoints[j];
      if (!b) continue;
      const d = a.distanceTo(b);
      if (d > 0.35 && d < 0.92 && rand() > 0.55) {
        linePositions.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
  }

  // Bilateral peripheral nerve roots radiating from 20 spinal levels
  for (let i = 0; i < 20; i += 1) {
    const t = 0.08 + (i / 19) * 0.88;
    const origin = spineCurve.getPointAt(t);
    ([-1, 1] as const).forEach((side) => {
      const span = 1.4 + Math.sin(t * Math.PI) * 1.9;
      const mid = origin
        .clone()
        .add(new THREE.Vector3(side * span * 0.48, -0.22, 0.25));
      const end = origin
        .clone()
        .add(
          new THREE.Vector3(
            side * span,
            -0.68 - (i % 3) * 0.16,
            Math.cos(i * 0.9) * 0.45,
          ),
        );
      const curve = new THREE.CatmullRomCurve3([origin, mid, end]);
      const pts = curve.getPoints(12);
      for (let k = 0; k < pts.length - 1; k += 1) {
        const p0 = pts[k];
        const p1 = pts[k + 1];
        if (p0 && p1) {
          linePositions.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
        }
      }
      // Also sprinkle fine neurons along each peripheral nerve root
      for (let k = 1; k < pts.length; k += 2) {
        const pk = pts[k];
        if (pk) {
          positions.push(pk.x, pk.y, pk.z);
          brightness.push(0.45);
          sizes.push(1.8);
        }
      }
      pulsePaths.push(curve);
    });
  }

  // Build GPU-accelerated glowing neural point cloud
  const neuronGeo = new THREE.BufferGeometry();
  neuronGeo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  neuronGeo.setAttribute("aSize", new THREE.Float32BufferAttribute(sizes, 1));
  neuronGeo.setAttribute(
    "aBright",
    new THREE.Float32BufferAttribute(brightness, 1),
  );

  const neuronMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aBright;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vBright;

      void main() {
        vec3 p = position;
        // Subtle organic neural breathing wave along Y axis
        float wave = sin(p.y * 1.4 - uTime * 2.2) * 0.5 + 0.5;
        vBright = aBright * (0.72 + wave * 0.38);

        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = aSize * uPixelRatio * (10.5 / max(1.0, -mvPos.z));
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vBright;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float core = smoothstep(0.5, 0.08, d);
        gl_FragColor = vec4(vec3(0.95, 0.95, 0.93) * vBright, core * vBright * 0.92);
      }
    `,
  });

  group.add(new THREE.Points(neuronGeo, neuronMat));

  // Synaptic fiber tracts
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(linePositions, 3),
  );
  const lineMat = new THREE.LineBasicMaterial({
    color: 0xdadAD6,
    transparent: true,
    opacity: 0.22,
  });
  group.add(new THREE.LineSegments(lineGeo, lineMat));

  // Traveling Action Potential Pulses
  const pulseCount = 110;
  const pulsePos = new Float32Array(pulseCount * 3);
  const pulsePhases = new Float32Array(pulseCount);
  for (let i = 0; i < pulseCount; i += 1) {
    pulsePhases[i] = rand();
  }
  const pulseGeo = new THREE.BufferGeometry();
  pulseGeo.setAttribute("position", new THREE.BufferAttribute(pulsePos, 3));
  const pulseMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.12,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const pulsePoints = new THREE.Points(pulseGeo, pulseMat);
  group.add(pulsePoints);

  // Delicate Stereotactic Hairline Rings
  const rings = new THREE.Group();
  rings.position.set(0, 2.25, 0);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x989892,
    transparent: true,
    opacity: 0.22,
  });
  [
    { r: 2.65, rx: Math.PI / 2.25, ry: 0.22 },
    { r: 3.15, rx: Math.PI / 3.0, ry: -0.55 },
  ].forEach((cfg) => {
    const rMesh = new THREE.Mesh(
      new THREE.TorusGeometry(cfg.r, 0.006, 6, 128),
      ringMat,
    );
    rMesh.rotation.set(cfg.rx, cfg.ry, 0);
    rings.add(rMesh);
  });
  group.add(rings);

  return { group, neuronMat, pulsePoints, pulsePhases, pulsePaths, rings };
}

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
    float ring = exp(-abs(distPulse - (1.0 - uPulse) * 0.85) * 30.0) * uPulse;
    uv += normalize(vUv - uPulseOrigin + 0.0001) * ring * 0.01;

    if (uMode == 2) {
      vec3 c = texture2D(tDiffuse, uv).rgb;
      float val = clamp(luma(c) * 1.15 + ring * 0.35, 0.0, 1.0);
      vec3 mono = mix(vec3(0.02, 0.02, 0.02), vec3(0.95, 0.95, 0.93), val);
      gl_FragColor = vec4(mono, 1.0);
      return;
    }

    if (uMode == 1) {
      float c = luma(texture2D(tDiffuse, uv).rgb);
      float threshold = bayer4(floor(fragCoord * 0.5));
      float dithered = step(threshold, clamp(c * 1.25 + ring * 0.35, 0.0, 1.0));
      vec3 mono = mix(vec3(0.02, 0.02, 0.02), vec3(0.93, 0.93, 0.90), dithered);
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
    float cursorLift = exp(-mouseDist * 8.0) * 0.1;

    float intensity = clamp(pow(cLuma, 0.82) * 1.35 + cursorLift + ring * 0.45, 0.0, 1.0);
    float glyphIdx = floor(intensity * (uGlyphCount - 0.001));
    vec2 atlasUv = vec2((glyphIdx + localUv.x) / uGlyphCount, localUv.y);
    float glyphMask = texture2D(tAscii, atlasUv).r;

    vec3 bg = vec3(0.02, 0.02, 0.02);
    vec3 fg = vec3(0.94, 0.94, 0.91) * mix(0.28, 1.0, intensity);
    vec3 color = mix(bg, fg, glyphMask * step(0.04, intensity));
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
    fps: 60,
    eeg: "▁▂▃▂▁▂▄▆▄▂▁▂▃▂▁▂",
  });

  const shaderModeRef = useRef<ShaderMode>(shaderMode);
  useEffect(() => {
    shaderModeRef.current = shaderMode;
  }, [shaderMode]);

  const scrollProgressRef = useRef<number>(0);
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

  // Drive the 3D Action Spiral directly from vertical page scroll across the 460vh runway!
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

    const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);
    camera.position.set(0, 1.4, 9.2);

    const cns = buildNeuralCns();
    if (cns.neuronMat.uniforms.uPixelRatio) {
      cns.neuronMat.uniforms.uPixelRatio.value = dpr;
    }
    cns.group.scale.setScalar(1.22);
    cns.group.position.set(0, 0.25, 0);
    cnsScene.add(cns.group);

    // Compact, airy, non-intrusive 3D spiral planes (1.72 × 1.02)
    const spiralGroup = new THREE.Group();
    spiralScene.add(spiralGroup);
    const planeGeo = new THREE.PlaneGeometry(1.72, 1.02);

    const spiralNodes = projects.map((project, idx) => {
      const texture = createCompactPlateTexture(project, idx, projects.length);
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      });
      const mesh = new THREE.Mesh(planeGeo, material);
      mesh.userData = { projectIndex: idx, slug: project.slug };
      spiralGroup.add(mesh);
      return { index: idx, project, mesh, texture, material };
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
      uCellSize: { value: 7.5 * dpr },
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

      // Target spiral position driven smoothly by scroll (0 -> count - 1) + subtle drag offset
      const progress = scrollProgressRef.current;
      const targetPos = progress * (count - 1) + dragOffsetRef.current;
      spiralPosRef.current += (targetPos - spiralPosRef.current) * 0.1;

      const rawIdx = Math.round(spiralPosRef.current) % count;
      const snappedIdx = rawIdx < 0 ? rawIdx + count : rawIdx;
      if (snappedIdx !== lastSnappedRef.current) {
        lastSnappedRef.current = snappedIdx;
        setActiveIndex(snappedIdx);
        playSpiralSnap();
      }

      // Animate 6,500-neuron CNS + synaptic action potentials
      if (cns.neuronMat.uniforms.uTime) {
        cns.neuronMat.uniforms.uTime.value = elapsed;
      }
      if (!reducedMotion) {
        cns.group.rotation.y = elapsed * 0.14 + progress * Math.PI * 2.2;
        cns.rings.rotation.y = -elapsed * 0.25;
        cns.rings.rotation.z = Math.sin(elapsed * 0.35) * 0.1;

        const pAttr = cns.pulsePoints.geometry.attributes
          .position as THREE.BufferAttribute;
        for (let i = 0; i < cns.pulsePhases.length; i += 1) {
          const next =
            ((cns.pulsePhases[i] ?? 0) + dt * (0.24 + (i % 5) * 0.06)) % 1;
          cns.pulsePhases[i] = next;
          const curve = cns.pulsePaths[i % cns.pulsePaths.length];
          if (curve) {
            const pt = curve.getPointAt(next);
            pAttr.setXYZ(i, pt.x, pt.y, pt.z);
          }
        }
        pAttr.needsUpdate = true;
      }

      // Scroll-choreographed 3D Camera Flight descending along the CNS as you scroll
      const camYTarget = 2.0 - progress * 4.4 + (0.5 - pointerNormRef.current.y) * 0.8;
      const camXTarget = (pointerNormRef.current.x - 0.5) * 1.4 + Math.sin(progress * Math.PI * 2) * 0.7;
      const camZTarget = 8.9 - Math.sin(progress * Math.PI) * 1.1;
      camera.position.x += (camXTarget - camera.position.x) * 0.07;
      camera.position.y += (camYTarget - camera.position.y) * 0.07;
      camera.position.z += (camZTarget - camera.position.z) * 0.07;
      camera.lookAt(0, 1.5 - progress * 4.2, 0);

      // Position compact 3D spiral plates orbiting gracefully around the CNS column
      const sp = spiralPosRef.current;
      const spiralCenterY = 1.5 - progress * 4.2;
      for (const node of spiralNodes) {
        let rel = (node.index - sp) % count;
        if (rel > count / 2) rel -= count;
        if (rel < -count / 2) rel += count;

        const absRel = Math.abs(rel);
        const visible = absRel <= 4.8;
        node.mesh.visible = visible;
        if (!visible) continue;

        const angle = rel * 0.72;
        const radius = 3.85;
        const x = Math.sin(angle) * radius;
        const z = Math.cos(angle) * radius;
        const y = spiralCenterY - rel * 0.92;

        const isFocused = absRel < 0.42;
        node.mesh.position.set(x, y, z + (isFocused ? 0.55 : 0));
        node.mesh.rotation.set(0, angle * 0.78, rel * -0.025);

        const scale = isFocused ? 1.12 : Math.max(0.68, 1 - absRel * 0.08);
        node.mesh.scale.setScalar(scale);

        const depthFactor = Math.max(0.22, (Math.cos(angle) + 1) * 0.5);
        node.material.opacity = isFocused ? 0.98 : Math.max(0.2, depthFactor * 0.86);
        const tint = isFocused ? 1.0 : 0.42 + depthFactor * 0.58;
        node.material.color.setRGB(tint, tint, tint);
      }

      // Raycast compact 3D spiral planes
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

      // Pass 1: Render 6,500-neuron CNS to offscreen target
      renderer.setRenderTarget(renderTarget);
      renderer.clear();
      renderer.render(cnsScene, camera);

      // Pass 2: Full-screen GLSL ASCII / Bayer Dither / Neural 3D composite
      renderer.setRenderTarget(null);
      renderer.clear();
      renderer.render(postScene, postCamera);

      // Pass 3: Render compact crisp 3D spiral plates around the CNS
      renderer.clearDepth();
      renderer.render(spiralScene, camera);

      hudTimer += dt;
      if (hudTimer >= 0.1) {
        hudTimer = 0;
        const speed = Math.min(
          1,
          Math.abs(targetPos - spiralPosRef.current) * 0.7 +
            pulseRef.current * 0.8 +
            0.18,
        );
        eegHistory.shift();
        eegHistory.push(Math.min(7, Math.floor(speed * 7.99)));
        const deg = (((cns.group.rotation.y * 180) / Math.PI) % 360 + 360) % 360;
        setTelemetry({
          theta: deg.toFixed(1).padStart(5, "0"),
          fps: currentFps,
          eeg: eegHistory.map((v) => eegGlyphs[v] ?? "▁").join(""),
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

  // Hero text gently glides up & softens as user scrolls deep into the spiral
  const heroOpacity = Math.max(0.18, 1 - scrollPct / 38);
  const heroShift = Math.min(40, scrollPct * 0.8);

  return (
    <section
      ref={runwayRef}
      data-section="cortex-webgl"
      className="pf-scroll-runway"
      aria-label="Scroll-driven 3D CNS and Infinite Action Spiral"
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

        {/* TOP-LEFT: ULTRA-MINIMALIST LIGHT NAME + DENSE MICRO-ANNOTATIONS AROUND IT (ZERO BOXES) */}
        <div
          className="pf-hero-float"
          style={{
            opacity: heroOpacity,
            transform: `translate3d(0, -${heroShift}px, 0)`,
          }}
        >
          <div className="pf-micro-ruler">
            <span>+ 00.01</span>
            <span className="pf-micro-ruler-line" />
            <span>{profileLocation} · 12.9716°N 77.5946°E</span>
            <span className="pf-micro-ruler-line" />
            <span>┃▌█▐▌┃█</span>
          </div>

          <div className="pf-minimal-name-row">
            <h1 className="pf-minimal-name" data-field="name">
              {profileName}
            </h1>
            <span className="pf-minimal-handle" data-field="handle">
              / {profileHandle}
            </span>
          </div>

          <div className="pf-annotation-cloud">
            <span>
              CNS <strong>6.5K NEURONS</strong>
            </span>
            <span>
              STATUS{" "}
              <strong>
                {healthyCount}/{totalMonitored} LIVE
              </strong>
            </span>
            <span>
              SPIRAL <strong>{String(scrollPct).padStart(3, "0")}%</strong>
            </span>
            <span>SCROLL TO DESCEND ↓</span>
          </div>
        </div>

        {/* TOP-RIGHT: FLOATING SYNAPTIC TELEMETRY (ZERO BOXES) */}
        <aside className="pf-float-tr" aria-hidden="true">
          <span className="pf-eeg-inline">{telemetry.eeg}</span>
          <span>
            θ <strong>{telemetry.theta}°</strong> · <strong>{telemetry.fps}</strong>{" "}
            FPS
          </span>
          <span>
            NODE{" "}
            <strong>
              {String(activeIndex + 1).padStart(2, "0")}/
              {String(count).padStart(2, "0")}
            </strong>{" "}
            · {hoveredSlug ? hoveredSlug.toUpperCase() : "SCROLL LOCK"}
          </span>
        </aside>

        {/* RIGHT EDGE HAIRLINE SCROLL VERNIER */}
        <div className="pf-scroll-vernier" aria-hidden="true">
          <div
            className="pf-scroll-vernier-fill"
            style={{ height: `${scrollPct}%` }}
          />
        </div>

        {/* BOTTOM-LEFT: ACTIVE SPIRAL PROJECT (WHISPER-CLEAN, ZERO BOX) */}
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
              <span>{activeProject.effectiveStatus}</span>
              {activeProject.hackathon ? (
                <>
                  <span className="pf-micro-ruler-line" />
                  <span>{activeProject.hackathon}</span>
                </>
              ) : null}
            </div>

            <h2 className="pf-active-title">{activeProject.title}</h2>

            <div className="pf-inline-links">
              <Link
                href={`/projects/${activeProject.slug}`}
                className="pf-inline-link"
                data-primary="true"
                data-cursor="DOSSIER"
                onClick={() => playClick()}
              >
                Inspect →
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
                  Live ↗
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
                  Repo ↗
                </a>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* BOTTOM-RIGHT: FLOATING GLSL SHADER SWITCHER (ZERO BOXES) */}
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
          <span>SCROLL TO DRIVE SPIRAL · CLICK ANY PLATE</span>
        </div>
      </div>
    </section>
  );
}
