"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { PublicProject } from "@/lib/data/projects";
import {
  playClick,
  playHoverTick,
  playModeSwitch,
  playSpiralSnap,
} from "@/lib/sound";

type ShaderMode = 0 | 1 | 2; // 0 = GLSL ASCII, 1 = BAYER DITHER, 2 = RAW MONOLITH
type StageFocus = "both" | "spiral" | "cns";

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
    ctx.font = '700 24px "IBM Plex Mono", ui-monospace, monospace';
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

function createProjectPlateTexture(
  project: PublicProject,
  index: number,
  total: number,
): THREE.CanvasTexture {
  const w = 1024;
  const h = 624;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Pure carbon drafting plate background
    ctx.fillStyle = "#090909";
    ctx.fillRect(0, 0, w, h);

    // Subtle architectural grid inside plate
    ctx.strokeStyle = "rgba(234, 234, 230, 0.06)";
    ctx.lineWidth = 1;
    for (let gx = 64; gx < w; gx += 64) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
    }
    for (let gy = 64; gy < h; gy += 64) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }

    // Outer crisp white frame + inner hairline
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, w - 28, h - 28);

    ctx.strokeStyle = "#4a4a46";
    ctx.lineWidth = 2;
    ctx.strokeRect(30, 30, w - 60, h - 60);

    // Inverted high-contrast header band
    ctx.fillStyle = "#eaeae6";
    ctx.fillRect(30, 30, w - 60, 76);

    ctx.fillStyle = "#050505";
    ctx.font = '700 32px "IBM Plex Mono", monospace';
    ctx.fillText(
      `NODE ${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`,
      54,
      80,
    );

    const statusLabel = `[${project.effectiveStatus.toUpperCase()}]`;
    const statusWidth = ctx.measureText(statusLabel).width;
    ctx.fillText(statusLabel, w - 54 - statusWidth, 80);

    // Oversized sculptural Syne display title
    ctx.fillStyle = "#ffffff";
    const titleUpper = project.title.toUpperCase();
    const titleFontSize = titleUpper.length > 13 ? 58 : 74;
    ctx.font = `800 ${titleFontSize}px "Syne", sans-serif`;
    ctx.fillText(titleUpper, 54, 224, w - 108);

    // Hackathon or slug metadata line
    ctx.fillStyle = "#c8c8c0";
    ctx.font = '600 28px "IBM Plex Mono", monospace';
    const sub = project.hackathon
      ? `EVENT // ${project.hackathon.toUpperCase()}`
      : `ROUTE // /PROJECTS/${project.slug.toUpperCase()}`;
    ctx.fillText(sub, 54, 294, w - 108);

    // Divider rule
    ctx.strokeStyle = "#585854";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(54, 344);
    ctx.lineTo(w - 54, 344);
    ctx.stroke();

    // Crisp telemetry waveform bar
    const seed = index * 17 + project.slug.length * 13;
    for (let i = 0; i < 46; i += 1) {
      const barH = 18 + Math.abs(Math.sin(seed + i * 0.55) * 76);
      ctx.fillStyle = i % 6 === 0 ? "#ffffff" : "#80807a";
      ctx.fillRect(54 + i * 20, 474 - barH, 11, barH);
    }

    // Bottom action & status strip
    ctx.strokeStyle = "#3a3a36";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(54, 504);
    ctx.lineTo(w - 54, 504);
    ctx.stroke();

    ctx.fillStyle = "#eaeae6";
    ctx.font = '600 26px "IBM Plex Mono", monospace';
    const footerLeft = project.featured ? "★ FEATURED MODULE" : "ARCHIVE NODE";
    const footerRight = project.liveUrl ? "CLICK TO INSPECT ↗" : "OPEN DOSSIER →";
    ctx.fillText(footerLeft, 54, 556);
    const frW = ctx.measureText(footerRight).width;
    ctx.fillText(footerRight, w - 54 - frW, 556);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Procedural 3D Anatomical Cerebral Cortex + Cerebellum + Articulated Spinal Cord (CNS) */
function buildCnsSculpture(): {
  group: THREE.Group;
  synapsePoints: THREE.Points;
  synapsePhases: Float32Array;
  synapsePaths: THREE.CatmullRomCurve3[];
  rings: THREE.Group;
} {
  const group = new THREE.Group();

  const cortexMat = new THREE.MeshStandardMaterial({
    color: 0xe6e6e2,
    roughness: 0.42,
    metalness: 0.18,
    flatShading: false,
  });

  const wireMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    wireframe: true,
    transparent: true,
    opacity: 0.16,
  });

  // Dual Cerebral Hemispheres with procedural gyri/sulci folding
  const createHemisphere = (side: -1 | 1) => {
    const geo = new THREE.IcosahedronGeometry(1.18, 4);
    const pos = geo.attributes.position;
    if (pos) {
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i += 1) {
        v.fromBufferAttribute(pos, i);

        // Elongate front-to-back (Z), slightly flatten medial wall (X)
        v.z *= 1.32;
        v.y *= 0.92;
        v.x *= 0.72;

        // Flatten medial fissure facing x=0
        if (side * v.x < 0) {
          v.x *= 0.28;
        }

        // Temporal lobe pinch near lower mid-back
        if (v.y < -0.1 && v.z < 0.2) {
          v.x *= 1.08;
        }

        // Layered cortical gyri/sulci folds
        const fold =
          Math.sin(v.x * 7.2 + v.z * 4.1) *
            Math.cos(v.y * 6.8 - v.z * 3.6) *
            0.095 +
          Math.sin(v.z * 11.4 + v.y * 5.2) * 0.045;

        const len = v.length() || 1;
        v.addScaledVector(v.clone().divideScalar(len), fold);
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      geo.computeVertexNormals();
    }

    const hemiGroup = new THREE.Group();
    const solid = new THREE.Mesh(geo, cortexMat);
    const wire = new THREE.Mesh(geo, wireMat);
    wire.scale.setScalar(1.015);
    hemiGroup.add(solid, wire);
    hemiGroup.position.set(side * 0.64, 2.05, 0.05);
    return hemiGroup;
  };

  group.add(createHemisphere(-1));
  group.add(createHemisphere(1));

  // Twin Cerebellum Lobes
  const cerebellumGeo = new THREE.SphereGeometry(0.52, 20, 14);
  cerebellumGeo.scale(1.15, 0.72, 0.85);
  [-0.42, 0.42].forEach((xOffset) => {
    const lobe = new THREE.Mesh(cerebellumGeo, cortexMat);
    lobe.position.set(xOffset, 1.02, -0.78);
    group.add(lobe);
  });

  // Brainstem & Descending S-Curve Spinal Cord
  const spinePoints = [
    new THREE.Vector3(0, 1.45, -0.12),
    new THREE.Vector3(0, 0.7, -0.22),
    new THREE.Vector3(0, -0.35, -0.05),
    new THREE.Vector3(0, -1.65, 0.14),
    new THREE.Vector3(0, -3.1, -0.08),
    new THREE.Vector3(0, -4.45, 0.05),
  ];
  const spineCurve = new THREE.CatmullRomCurve3(spinePoints);
  const cordGeo = new THREE.TubeGeometry(spineCurve, 48, 0.19, 12, false);
  const cordMesh = new THREE.Mesh(cordGeo, cortexMat);
  group.add(cordMesh);

  // 26 Articulated Vertebral Neural Segments + Bilateral Peripheral Axons
  const vertebraGeo = new THREE.TorusGeometry(0.36, 0.058, 8, 20);
  const nerveMat = new THREE.LineBasicMaterial({
    color: 0xd0d0ca,
    transparent: true,
    opacity: 0.48,
  });

  const synapsePaths: THREE.CatmullRomCurve3[] = [spineCurve];

  for (let i = 0; i < 26; i += 1) {
    const t = 0.06 + (i / 25) * 0.92;
    const pt = spineCurve.getPointAt(t);
    const tangent = spineCurve.getTangentAt(t);

    const ring = new THREE.Mesh(vertebraGeo, cortexMat);
    ring.position.copy(pt);
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent);
    const scale = 0.85 + Math.sin(t * Math.PI) * 0.42;
    ring.scale.setScalar(scale);
    group.add(ring);

    // Branching peripheral nerve roots every 2 segments
    if (i % 2 === 0) {
      ([-1, 1] as const).forEach((side) => {
        const reach = 1.15 + Math.sin(t * Math.PI) * 1.45;
        const p1 = pt.clone();
        const p2 = pt
          .clone()
          .add(new THREE.Vector3(side * reach * 0.45, -0.18, 0.22));
        const p3 = pt
          .clone()
          .add(
            new THREE.Vector3(
              side * reach,
              -0.55 - (i % 3) * 0.14,
              Math.cos(i) * 0.35,
            ),
          );
        const nerveCurve = new THREE.CatmullRomCurve3([p1, p2, p3]);
        const nerveGeo = new THREE.BufferGeometry().setFromPoints(
          nerveCurve.getPoints(14),
        );
        group.add(new THREE.Line(nerveGeo, nerveMat));
        synapsePaths.push(nerveCurve);
      });
    }
  }

  // Stereotactic Cranial Calibration Rings
  const rings = new THREE.Group();
  rings.position.set(0, 1.95, 0);
  const ringConfigs = [
    { radius: 2.35, rx: Math.PI / 2.2, ry: 0.2 },
    { radius: 2.75, rx: Math.PI / 3.1, ry: -0.6 },
    { radius: 3.15, rx: Math.PI / 1.85, ry: 0.9 },
  ];
  const ringLineMat = new THREE.MeshBasicMaterial({
    color: 0x9a9a94,
    transparent: true,
    opacity: 0.34,
  });

  ringConfigs.forEach((cfg) => {
    const rGeo = new THREE.TorusGeometry(cfg.radius, 0.009, 6, 96);
    const rMesh = new THREE.Mesh(rGeo, ringLineMat);
    rMesh.rotation.set(cfg.rx, cfg.ry, 0);
    rings.add(rMesh);
  });
  group.add(rings);

  // Live Firing Synaptic Action Potentials
  const particleCount = 96;
  const positions = new Float32Array(particleCount * 3);
  const synapsePhases = new Float32Array(particleCount);
  for (let i = 0; i < particleCount; i += 1) {
    synapsePhases[i] = Math.random();
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.14,
    transparent: true,
    opacity: 0.95,
  });
  const synapsePoints = new THREE.Points(pGeo, pMat);
  group.add(synapsePoints);

  return { group, synapsePoints, synapsePhases, synapsePaths, rings };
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
  uniform float uTime;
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

    // Subtle radial shockwave distortion on click
    vec2 uv = vUv;
    float distPulse = distance(vUv, uPulseOrigin);
    float ring = exp(-abs(distPulse - (1.0 - uPulse) * 0.9) * 28.0) * uPulse;
    uv += normalize(vUv - uPulseOrigin + 0.0001) * ring * 0.012;

    if (uMode == 2) {
      // RAW MONOLITH: Pure monochrome studio render + subtle Sobel edge & scanline
      vec2 px = 1.0 / uResolution;
      float c = luma(texture2D(tDiffuse, uv).rgb);
      float gx = luma(texture2D(tDiffuse, uv + vec2(px.x, 0.0)).rgb) - luma(texture2D(tDiffuse, uv - vec2(px.x, 0.0)).rgb);
      float gy = luma(texture2D(tDiffuse, uv + vec2(0.0, px.y)).rgb) - luma(texture2D(tDiffuse, uv - vec2(0.0, px.y)).rgb);
      float edge = clamp(length(vec2(gx, gy)) * 2.2, 0.0, 1.0);
      float val = clamp(c * 1.08 + edge * 0.35 + ring * 0.45, 0.0, 1.0);
      float scan = 0.96 + 0.04 * sin(fragCoord.y * 1.5);
      vec3 mono = mix(vec3(0.02, 0.02, 0.02), vec3(0.94, 0.94, 0.92), val * scan);
      gl_FragColor = vec4(mono, 1.0);
      return;
    }

    if (uMode == 1) {
      // BAYER 4x4 ORDERED MONOCHROME DITHER + SOBEL CONTOUR
      vec2 px = 1.5 / uResolution;
      float c = luma(texture2D(tDiffuse, uv).rgb);
      float gx = luma(texture2D(tDiffuse, uv + vec2(px.x, 0.0)).rgb) - luma(texture2D(tDiffuse, uv - vec2(px.x, 0.0)).rgb);
      float gy = luma(texture2D(tDiffuse, uv + vec2(0.0, px.y)).rgb) - luma(texture2D(tDiffuse, uv - vec2(0.0, px.y)).rgb);
      float edge = clamp(length(vec2(gx, gy)) * 3.0, 0.0, 1.0);
      float threshold = bayer4(floor(fragCoord * 0.5));
      float dithered = step(threshold, clamp(c * 1.12 + ring * 0.4, 0.0, 1.0));
      float outVal = max(dithered * 0.92, step(0.28, edge));
      vec3 mono = mix(vec3(0.02, 0.02, 0.02), vec3(0.93, 0.93, 0.90), outVal);
      gl_FragColor = vec4(mono, 1.0);
      return;
    }

    // MODE 0: GLSL ASCII-SHADER HYBRID (Quantized cell luminance + Sobel edge + Glyph Atlas)
    float cell = max(6.0, uCellSize);
    vec2 cellIndex = floor(fragCoord / cell);
    vec2 cellCenterUv = (cellIndex + 0.5) * cell / uResolution;
    vec2 localUv = fract(fragCoord / cell);

    // Sample center + neighbors for crisp Sobel contour boost
    vec2 stepUv = cell / uResolution;
    float cLuma = luma(texture2D(tDiffuse, cellCenterUv).rgb);
    float lR = luma(texture2D(tDiffuse, cellCenterUv + vec2(stepUv.x, 0.0)).rgb);
    float lL = luma(texture2D(tDiffuse, cellCenterUv - vec2(stepUv.x, 0.0)).rgb);
    float lU = luma(texture2D(tDiffuse, cellCenterUv + vec2(0.0, stepUv.y)).rgb);
    float lD = luma(texture2D(tDiffuse, cellCenterUv - vec2(0.0, stepUv.y)).rgb);
    float edge = clamp(length(vec2(lR - lL, lU - lD)) * 1.9, 0.0, 1.0);

    // Subtle cursor lens brightening
    float mouseDist = distance(cellCenterUv, uMouse);
    float cursorLift = exp(-mouseDist * 7.5) * 0.14;

    float intensity = clamp(pow(cLuma, 0.88) * 1.15 + edge * 0.42 + cursorLift + ring * 0.55, 0.0, 1.0);
    float glyphIdx = floor(intensity * (uGlyphCount - 0.001));

    vec2 atlasUv = vec2((glyphIdx + localUv.x) / uGlyphCount, localUv.y);
    float glyphMask = texture2D(tAscii, atlasUv).r;

    // Crisp monochrome bone-white glyphs on carbon black
    float brightness = mix(0.22, 1.0, intensity);
    vec3 bg = vec3(0.02, 0.02, 0.02);
    vec3 fg = vec3(0.93, 0.93, 0.90) * brightness;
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
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [shaderMode, setShaderMode] = useState<ShaderMode>(0);
  const [cellSize, setCellSize] = useState<number>(9);
  const [stageFocus, setStageFocus] = useState<StageFocus>("both");
  const [autoOrbit, setAutoOrbit] = useState<boolean>(true);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [telemetry, setTelemetry] = useState({
    theta: "000.0",
    phi: "+00.0",
    fps: 60,
    eeg: "▁▂▃▂▁▂▄▆▄▂▁▂▃▂▁▂▄▅▃▁",
  });

  // Mutable animation state refs for zero-re-render 60fps loop
  const shaderModeRef = useRef<ShaderMode>(shaderMode);
  const cellSizeRef = useRef<number>(cellSize);
  const stageFocusRef = useRef<StageFocus>(stageFocus);
  const autoOrbitRef = useRef<boolean>(autoOrbit);

  const spiralPosRef = useRef<number>(0);
  const spiralTargetRef = useRef<number>(0);
  const spiralVelRef = useRef<number>(0);
  const camYawRef = useRef<number>(0);
  const camPitchRef = useRef<number>(0.08);
  const pointerNormRef = useRef<{ x: number; y: number }>({ x: 0.5, y: 0.5 });
  const pointerNdcRef = useRef<THREE.Vector2>(new THREE.Vector2(-9, -9));
  const draggingRef = useRef<boolean>(false);
  const dragMovedRef = useRef<boolean>(false);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pulseRef = useRef<number>(0);
  const pulseOriginRef = useRef<{ x: number; y: number }>({ x: 0.5, y: 0.5 });
  const lastSnappedRef = useRef<number>(0);

  useEffect(() => {
    shaderModeRef.current = shaderMode;
  }, [shaderMode]);
  useEffect(() => {
    cellSizeRef.current = cellSize;
  }, [cellSize]);
  useEffect(() => {
    stageFocusRef.current = stageFocus;
  }, [stageFocus]);
  useEffect(() => {
    autoOrbitRef.current = autoOrbit;
  }, [autoOrbit]);

  const count = Math.max(1, projects.length);
  const activeProject = useMemo(
    () => projects[activeIndex] ?? projects[0],
    [projects, activeIndex],
  );

  const stepToIndex = useCallback(
    (targetIdx: number) => {
      playClick();
      setAutoOrbit(false);
      // Shortest wrapped delta on infinite spiral
      const cur = spiralTargetRef.current;
      const curMod = ((Math.round(cur) % count) + count) % count;
      let diff = targetIdx - curMod;
      if (diff > count / 2) diff -= count;
      if (diff < -count / 2) diff += count;
      spiralTargetRef.current = Math.round(cur) + diff;
    },
    [count],
  );

  const stepBy = useCallback((delta: number) => {
    playClick();
    setAutoOrbit(false);
    spiralTargetRef.current = Math.round(spiralTargetRef.current) + delta;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = stageRef.current;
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

    // Pass-1 Scene: Giant 3D Anatomical CNS Sculpture (rendered through GLSL ASCII / Dither shader)
    const cnsScene = new THREE.Scene();
    cnsScene.fog = new THREE.FogExp2(0x050505, 0.04);

    // Pass-2 Scene: Crisp Anti-Aliased 3D Spiral Project Plates (100% readable in all modes)
    const spiralScene = new THREE.Scene();
    spiralScene.fog = new THREE.FogExp2(0x050505, 0.045);

    const camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 80);
    camera.position.set(0, 0.35, 9.5);

    // High-contrast monochrome sculptural studio lighting
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.6);
    keyLight.position.set(6, 8, 9);
    cnsScene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 1.95);
    rimLight.position.set(-7, 4, -6);
    cnsScene.add(rimLight);

    const underLight = new THREE.PointLight(0xdadada, 1.5, 24);
    underLight.position.set(0, -4.5, 4);
    cnsScene.add(underLight);

    cnsScene.add(new THREE.AmbientLight(0xffffff, 0.25));

    // Build Bigger 3D Anatomical CNS Column
    const cns = buildCnsSculpture();
    cns.group.position.set(0, 0.25, 0);
    cns.group.scale.setScalar(1.36);
    cnsScene.add(cns.group);

    // Build Larger, Ultra-Readable Interactive Infinite 3D Action Spiral Planes
    const spiralGroup = new THREE.Group();
    spiralScene.add(spiralGroup);

    const planeGeo = new THREE.PlaneGeometry(3.45, 2.1);
    const frameGeo = new THREE.EdgesGeometry(planeGeo);

    interface SpiralPlaneNode {
      index: number;
      project: PublicProject;
      mesh: THREE.Mesh;
      border: THREE.LineSegments;
      texture: THREE.CanvasTexture;
      material: THREE.MeshBasicMaterial;
    }

    const spiralNodes: SpiralPlaneNode[] = projects.map((project, idx) => {
      const texture = createProjectPlateTexture(project, idx, projects.length);
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.94,
      });
      const mesh = new THREE.Mesh(planeGeo, material);
      mesh.userData = { projectIndex: idx, slug: project.slug };

      const borderMat = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.65,
      });
      const border = new THREE.LineSegments(frameGeo, borderMat);
      mesh.add(border);
      spiralGroup.add(mesh);

      return { index: idx, project, mesh, border, texture, material };
    });

    // Post-processing 2-Pass RenderTarget + Custom GLSL ASCII/Dither Shader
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
      uCellSize: { value: cellSizeRef.current * dpr },
      uGlyphCount: { value: ASCII_RAMP.length },
      uMode: { value: shaderModeRef.current },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uTime: { value: 0 },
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
    const postQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat);
    postScene.add(postQuad);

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
    const eegHistory = new Array<number>(20).fill(1);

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

      // Smooth infinite spiral physics
      if (!draggingRef.current) {
        if (autoOrbitRef.current && !reducedMotion) {
          spiralTargetRef.current += dt * 0.22;
        }
        if (Math.abs(spiralVelRef.current) > 0.0005) {
          spiralTargetRef.current += spiralVelRef.current;
          spiralVelRef.current *= 0.91;
        }
      }

      const diff = spiralTargetRef.current - spiralPosRef.current;
      spiralPosRef.current += diff * 0.1;

      // Active snapped index
      const rawIdx = Math.round(spiralPosRef.current) % count;
      const snappedIdx = rawIdx < 0 ? rawIdx + count : rawIdx;
      if (snappedIdx !== lastSnappedRef.current) {
        lastSnappedRef.current = snappedIdx;
        setActiveIndex(snappedIdx);
        playSpiralSnap();
      }

      // Toggle CNS & Spiral visibility by focus mode
      cns.group.visible = stageFocusRef.current !== "spiral";
      spiralGroup.visible = stageFocusRef.current !== "cns";

      // Animate CNS Sculpture
      if (!reducedMotion) {
        cns.group.rotation.y =
          elapsed * 0.22 + camYawRef.current * 0.55 + spiralPosRef.current * 0.14;
        cns.rings.rotation.y = -elapsed * 0.35;
        cns.rings.rotation.z = Math.sin(elapsed * 0.4) * 0.12;

        // Animate firing synaptic action potentials along spinal cord & peripheral axons
        const pAttr = cns.synapsePoints.geometry.attributes
          .position as THREE.BufferAttribute;
        for (let i = 0; i < cns.synapsePhases.length; i += 1) {
          const nextPhase = ((cns.synapsePhases[i] ?? 0) + dt * (0.28 + (i % 5) * 0.07)) % 1;
          cns.synapsePhases[i] = nextPhase;
          const curve = cns.synapsePaths[i % cns.synapsePaths.length];
          if (curve) {
            const pt = curve.getPointAt(nextPhase);
            pAttr.setXYZ(i, pt.x, pt.y, pt.z);
          }
        }
        pAttr.needsUpdate = true;
      }

      // Position all 16 3D spiral planes along infinite 3D helix
      const spiralPos = spiralPosRef.current;
      for (const node of spiralNodes) {
        let rel = (node.index - spiralPos) % count;
        if (rel > count / 2) rel -= count;
        if (rel < -count / 2) rel += count;

        const absRel = Math.abs(rel);
        const visible = absRel <= 5.2;
        node.mesh.visible = visible;
        if (!visible) continue;

        const angle = rel * 0.64;
        const radius = stageFocusRef.current === "spiral" ? 4.55 : 4.95;
        const x = Math.sin(angle) * radius;
        const z = Math.cos(angle) * radius - 0.5;
        const y = -rel * 1.42 + 0.15;

        const isFocused = absRel < 0.42;
        const zBoost = isFocused ? 0.95 : 0;

        node.mesh.position.set(x, y, z + zBoost);
        node.mesh.rotation.set(0, angle * 0.72, rel * -0.032);

        const scale = isFocused ? 1.15 : Math.max(0.72, 1 - absRel * 0.07);
        node.mesh.scale.setScalar(scale);
        // Dim rear-arc planes behind the ASCII CNS for clear 3D depth separation
        const depthShade = Math.max(0.28, (Math.cos(angle) + 1) * 0.5);
        node.material.opacity = isFocused
          ? 1.0
          : Math.max(0.24, depthShade * 0.92);
        const tint = isFocused ? 1.0 : 0.45 + depthShade * 0.55;
        node.material.color.setRGB(tint, tint, tint);
      }

      // Subtle camera parallax orbit
      const targetCamX = (pointerNormRef.current.x - 0.5) * 1.65;
      const targetCamY = 0.35 + (0.5 - pointerNormRef.current.y) * 1.25 + camPitchRef.current;
      camera.position.x += (targetCamX - camera.position.x) * 0.06;
      camera.position.y += (targetCamY - camera.position.y) * 0.06;
      camera.lookAt(0, 0.15, 0);

      // Raycast against visible 3D spiral planes
      if (spiralGroup.visible && !draggingRef.current) {
        raycaster.setFromCamera(pointerNdcRef.current, camera);
        const hits = raycaster.intersectObjects(
          spiralNodes.map((n) => n.mesh),
          false,
        );
        const firstHit = hits[0];
        const hitIdx = firstHit
          ? (firstHit.object.userData.projectIndex as number)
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

      // Decay click shockwave pulse
      if (pulseRef.current > 0.001) {
        pulseRef.current *= 0.9;
      } else {
        pulseRef.current = 0;
      }

      // Update GLSL post uniforms
      postUniforms.uMode.value = shaderModeRef.current;
      postUniforms.uCellSize.value = cellSizeRef.current * dpr;
      postUniforms.uTime.value = elapsed;
      postUniforms.uMouse.value.set(
        pointerNormRef.current.x,
        1.0 - pointerNormRef.current.y,
      );
      postUniforms.uPulse.value = pulseRef.current;
      postUniforms.uPulseOrigin.value.set(
        pulseOriginRef.current.x,
        1.0 - pulseOriginRef.current.y,
      );

      // Pass 1: Render giant CNS sculpture to offscreen WebGLRenderTarget
      renderer.setRenderTarget(renderTarget);
      renderer.clear();
      renderer.render(cnsScene, camera);

      // Pass 2: Render full-screen GLSL ASCII / Bayer Dither / Raw post-process for CNS
      renderer.setRenderTarget(null);
      renderer.clear();
      renderer.render(postScene, postCamera);

      // Pass 3: Render crisp anti-aliased 3D spiral project rectangles directly on top
      if (spiralGroup.visible) {
        renderer.clearDepth();
        renderer.render(spiralScene, camera);
      }

      // Throttled live HUD telemetry + ASCII EEG oscilloscope (~10Hz)
      hudTimer += dt;
      if (hudTimer >= 0.1) {
        hudTimer = 0;
        const energy = Math.min(
          1,
          Math.abs(diff) * 0.45 +
            Math.abs(spiralVelRef.current) * 3.5 +
            pulseRef.current * 0.9 +
            (Math.sin(elapsed * 5.2) * 0.5 + 0.5) * 0.25,
        );
        eegHistory.shift();
        eegHistory.push(Math.min(7, Math.floor(energy * 7.99)));
        const eegStr = eegHistory.map((v) => eegGlyphs[v] ?? "▁").join("");
        const degYaw = (((cns.group.rotation.y * 180) / Math.PI) % 360 + 360) % 360;
        const degPitch = camera.position.y * 12;

        setTelemetry({
          theta: degYaw.toFixed(1).padStart(5, "0"),
          phi: `${degPitch >= 0 ? "+" : ""}${degPitch.toFixed(1)}`,
          fps: currentFps,
          eeg: eegStr,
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
      frameGeo.dispose();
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
    setAutoOrbit(false);
    lastPointerRef.current = { x: e.clientX, y: e.clientY };

    const rect = e.currentTarget.getBoundingClientRect();
    pulseOriginRef.current = {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    };
    pulseRef.current = 1.0;
    playClick();

    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    pointerNormRef.current = { x: nx, y: ny };
    pointerNdcRef.current.set(nx * 2 - 1, -(ny * 2 - 1));

    if (!draggingRef.current) return;
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      dragMovedRef.current = true;
    }
    lastPointerRef.current = { x: e.clientX, y: e.clientY };

    const delta = (-dy * 0.8 - dx * 0.55) * 0.008;
    spiralTargetRef.current += delta;
    spiralVelRef.current = delta * 0.5;
    camYawRef.current += dx * 0.005;
    camPitchRef.current = Math.max(-0.6, Math.min(0.8, camPitchRef.current + dy * 0.003));
  };

  const handlePointerUp = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;

    // If it was a clean click on a hovered 3D plane, focus or open it
    if (!dragMovedRef.current && hoveredSlug) {
      const hitIdx = projects.findIndex((p) => p.slug === hoveredSlug);
      if (hitIdx >= 0) {
        if (hitIdx === activeIndex) {
          router.push(`/projects/${hoveredSlug}`);
        } else {
          stepToIndex(hitIdx);
        }
        return;
      }
    }

    spiralTargetRef.current = Math.round(spiralTargetRef.current);
  };

  const shaderLabel =
    shaderMode === 0 ? "GLSL:ASCII" : shaderMode === 1 ? "GLSL:BAYER" : "GLSL:RAW";

  return (
    <section
      ref={stageRef}
      data-section="cortex-webgl"
      className="pf-cortex-stage"
      data-cursor={hoveredSlug ? "INSPECT" : "ORBIT"}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      tabIndex={0}
      aria-label="Interactive 3D Anatomical CNS and Infinite Project Spiral"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          stepBy(1);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          stepBy(-1);
        } else if (e.key === "1") {
          playModeSwitch();
          setShaderMode(0);
        } else if (e.key === "2") {
          playModeSwitch();
          setShaderMode(1);
        } else if (e.key === "3") {
          playModeSwitch();
          setShaderMode(2);
        }
      }}
    >
      <canvas ref={canvasRef} className="pf-cortex-canvas" />
      <div className="pf-stage-grid-overlay" aria-hidden="true" />

      {/* LEFT MARGIN VERNIER RAIL — DIRECT 16-NODE INDEX */}
      <aside className="pf-stage-rail-left" aria-label="Project spiral index">
        <span className="pf-rail-vert-label">IDX 01–{String(count).padStart(2, "0")}</span>
        <div className="pf-rail-index-strip">
          {projects.map((p, idx) => (
            <button
              key={p.slug}
              type="button"
              className="pf-rail-node-btn"
              data-active={String(idx === activeIndex)}
              title={`${String(idx + 1).padStart(2, "0")} — ${p.title}`}
              onClick={() => stepToIndex(idx)}
            >
              {String(idx + 1).padStart(2, "0")}
            </button>
          ))}
        </div>
        <span className="pf-rail-vert-label">CNS</span>
      </aside>

      {/* RIGHT MARGIN TELEMETRY RAIL */}
      <aside className="pf-stage-rail-right" aria-hidden="true">
        <span className="pf-rail-vert-label">{shaderLabel}</span>
        <span className="pf-rail-vert-label">
          θ {telemetry.theta}° · φ {telemetry.phi}°
        </span>
        <span className="pf-rail-vert-label">{telemetry.fps} FPS</span>
      </aside>

      {/* TOP-LEFT IDENTITY LOCKUP */}
      <div className="pf-hud-tl">
        <p className="pf-hero-kicker">
          FIG. 01 // {profileLocation.toUpperCase()} · 12.9716°N 77.5946°E ·{" "}
          {healthyCount}/{totalMonitored} LIVE
        </p>
        <h1 className="pf-hero-display" data-field="name">
          {profileName}
          <br />
          <span className="pf-hero-handle-stroke" data-field="handle">
            {"//"} {profileHandle}
          </span>
        </h1>
        <p className="pf-hero-subline">
          CENTRAL NERVOUS SYSTEM + 16-NODE INFINITE 3D SPIRAL. DRAG STAGE TO ORBIT
          CORTEX. CLICK ANY PLANE TO LOCK TARGET.
        </p>
      </div>

      {/* TOP-RIGHT LIVE SYNAPTIC TELEMETRY & 16-NODE ASCII MATRIX */}
      <aside className="pf-hud-tr" aria-label="Live WebGL telemetry">
        <div className="pf-telemetry-kv">
          <span>SYNAPTIC.EEG</span>
          <strong>{telemetry.fps} FPS</strong>
        </div>
        <div className="pf-eeg-strip" aria-hidden="true">
          {telemetry.eeg}
        </div>
        <div className="pf-telemetry-kv">
          <span>PIPELINE</span>
          <strong>{shaderLabel}</strong>
        </div>
        <div className="pf-telemetry-kv">
          <span>CAMERA</span>
          <strong>
            θ{telemetry.theta}° φ{telemetry.phi}°
          </strong>
        </div>
        <div className="pf-telemetry-kv">
          <span>RAYCAST</span>
          <strong>{hoveredSlug ? hoveredSlug.toUpperCase() : "FREE ORBIT"}</strong>
        </div>
        <div className="pf-matrix-dots" aria-label="Project live status matrix">
          {projects.map((p, idx) => (
            <button
              key={p.slug}
              type="button"
              className="pf-matrix-cell"
              data-live={String(p.isLive)}
              data-active={String(idx === activeIndex)}
              title={`${p.title} (${p.effectiveStatus})`}
              onClick={() => stepToIndex(idx)}
            >
              {p.isLive ? "■" : "□"}
            </button>
          ))}
        </div>
      </aside>

      {/* BOTTOM-LEFT ACTIVE NODE TECHNICAL DOSSIER */}
      {activeProject ? (
        <div
          className="pf-hud-bl"
          data-entity="project"
          data-project-slug={activeProject.slug}
          data-project-status={activeProject.effectiveStatus}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontFamily: "var(--font-mono)",
              fontSize: 10,
              letterSpacing: "0.14em",
              color: "var(--ink-secondary)",
              marginBottom: 8,
            }}
          >
            <span>
              LOCKED NODE [{String(activeIndex + 1).padStart(2, "0")}/
              {String(count).padStart(2, "0")}]
            </span>
            <span className="pf-status-tag" data-status={activeProject.effectiveStatus}>
              <span
                className="pf-status-glyph"
                data-state={activeProject.effectiveStatus}
              />
              {activeProject.effectiveStatus}
            </span>
          </div>

          <h2
            style={{
              margin: 0,
              fontFamily: "var(--font-display)",
              fontSize: 24,
              fontWeight: 700,
              letterSpacing: "-0.02em",
              textTransform: "uppercase",
              color: "var(--ink-peak)",
            }}
          >
            {activeProject.title}
          </h2>

          {activeProject.hackathon ? (
            <p
              style={{
                margin: "4px 0 0",
                fontFamily: "var(--font-mono)",
                fontSize: 10.5,
                color: "var(--ink-secondary)",
                letterSpacing: "0.08em",
              }}
            >
              EVENT // {activeProject.hackathon.toUpperCase()}
            </p>
          ) : null}

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
              marginTop: 12,
            }}
          >
            <Link
              href={`/projects/${activeProject.slug}`}
              className="pf-btn-primary"
              data-cursor="DOSSIER"
              onClick={() => playClick()}
            >
              OPEN DOSSIER →
            </Link>
            {activeProject.liveUrl && activeProject.isLive ? (
              <a
                href={`/go/${activeProject.slug}`}
                rel="noopener noreferrer"
                className="pf-btn-ghost"
                data-action="visit-live"
                data-cursor="LAUNCH"
                onClick={() => playClick()}
              >
                LIVE ↗
              </a>
            ) : null}
            {activeProject.repoUrl ? (
              <a
                href={activeProject.repoUrl}
                rel="noopener noreferrer"
                className="pf-btn-ghost"
                data-action="visit-repo"
                data-cursor="CODE"
                onClick={() => playClick()}
              >
                REPO ↗
              </a>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* BOTTOM-RIGHT LIVE GLSL SHADER & STAGE CONTROLS */}
      <div className="pf-hud-br">
        <div className="pf-seg-group" role="group" aria-label="GLSL shader mode">
          {(
            [
              [0, "01 ASCII"],
              [1, "02 DITHER"],
              [2, "03 RAW"],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              className="pf-seg-btn"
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

        <div className="pf-seg-group" role="group" aria-label="Stage view controls">
          {(
            [
              ["both", "CNS+SPIRAL"],
              ["cns", "CNS ONLY"],
              ["spiral", "SPIRAL ONLY"],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              className="pf-seg-btn"
              data-active={String(stageFocus === val)}
              onClick={() => {
                playClick();
                setStageFocus(val);
              }}
            >
              {label}
            </button>
          ))}
          {shaderMode === 0 ? (
            <button
              type="button"
              className="pf-seg-btn"
              onClick={() => {
                playClick();
                setCellSize((c) => (c === 9 ? 12 : c === 12 ? 7 : 9));
              }}
            >
              CELL:{cellSize}PX
            </button>
          ) : null}
        </div>
      </div>

      {/* BOTTOM CALIBRATION SCRUBBER BAR */}
      <div className="pf-hud-bottom-bar">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button
            type="button"
            className="pf-hud-btn"
            onClick={() => stepBy(-1)}
            data-cursor="PREV"
          >
            ◀ PREV
          </button>
          <button
            type="button"
            className="pf-hud-btn"
            data-active={String(autoOrbit)}
            onClick={() => {
              playClick();
              setAutoOrbit((v) => !v);
            }}
          >
            {autoOrbit ? "ORBIT: ON" : "ORBIT: PAUSED"}
          </button>
          <button
            type="button"
            className="pf-hud-btn"
            onClick={() => stepBy(1)}
            data-cursor="NEXT"
          >
            NEXT ▶
          </button>
        </div>

        <span style={{ display: "none" }} className="pf-sr-hint">
          DRAG TO ORBIT · ARROWS TO STEP · 1/2/3 SHADER
        </span>

        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span>DRAG: ORBIT · KEYS 1/2/3: GLSL SHADER · ⌘K: PALETTE</span>
          <a href="#infographics" className="pf-hud-btn" onClick={() => playClick()}>
            SPEC SHEET ↓
          </a>
        </div>
      </div>
    </section>
  );
}
