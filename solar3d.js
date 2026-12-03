// 태양계 3D — Three.js로 만든 우주 공간
// 구성: 별 배경 · 은하수 · 성운 · 태양(움직이는 표면 + 빛 번짐) · 8개 행성 · 달 · 소행성대 · 토성/천왕성 고리
// 행성 무늬는 그림 파일 없이 코드로 직접 그립니다.

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { CSS2DRenderer, CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";

/* ───────────── 천체 정보 ─────────────
   r: 크기, dist: 태양과의 거리(화면용으로 줄임), period: 공전 주기(지구=1년),
   day: 자전 주기(지구=1일, 음수는 반대로 돎), tilt: 자전축 기울기(도) */
const SUN = {
  name: "태양", icon: "☀️", r: 6,
  desc: "태양계 전체 질량의 대부분을 차지하는 별이에요. 스스로 빛과 열을 내서 지구에 생명이 살 수 있게 해 줘요.",
  facts: [["종류", "별 (항성)"], ["표면 온도", "약 5,500 ℃"]]
};
const PLANETS = [
  { name: "수성", icon: "🌑", r: 0.5, dist: 12, period: 0.24, day: 58.6, tilt: 0, look: "rocky",
    colors: ["#8a8580", "#a8a29a", "#6b6762", "#c2bbb2"],
    desc: "태양과 가장 가깝고, 태양계에서 가장 작은 행성이에요.", facts: [["태양과의 거리", "0.39 AU"], ["위성", "없음"]] },
  { name: "금성", icon: "🟡", r: 0.95, dist: 17, period: 0.62, day: -243, tilt: 177, look: "cloud",
    colors: ["#e8c98a", "#d9b06a", "#f2dcaa", "#c99a55"],
    desc: "두꺼운 이산화탄소 대기 때문에 태양계에서 가장 뜨거운 행성이에요.", facts: [["태양과의 거리", "0.72 AU"], ["위성", "없음"]] },
  { name: "지구", icon: "🌍", r: 1, dist: 23, period: 1, day: 1, tilt: 23.4, look: "earth",
    colors: ["#1f5fae", "#2f7d3a", "#8a7a4a", "#ffffff"], atmosphere: "#6cc4ff",
    desc: "액체 상태의 물이 있고, 생명이 사는 것으로 알려진 유일한 행성이에요.", facts: [["태양과의 거리", "1 AU"], ["위성", "1개 (달)"]] },
  { name: "화성", icon: "🔴", r: 0.7, dist: 30, period: 1.88, day: 1.03, tilt: 25, look: "mars",
    colors: ["#b5532e", "#8f3d22", "#d0754a", "#6e2e1a"], atmosphere: "#ff9a6a",
    desc: "흙 속의 산화철 때문에 붉게 보여요. 태양계에서 가장 높은 화산이 있어요.", facts: [["태양과의 거리", "1.52 AU"], ["위성", "2개"]] },
  { name: "목성", icon: "🟠", r: 3, dist: 46, period: 11.86, day: 0.41, tilt: 3, look: "gas",
    colors: ["#d8c3a0", "#b08a62", "#efe2c8", "#9c6b45", "#c9a57d"], spot: "#b5523b",
    desc: "태양계에서 가장 큰 행성이에요. 거대한 폭풍인 '대적점'이 있어요.", facts: [["태양과의 거리", "5.2 AU"], ["위성", "아주 많음"]] },
  { name: "토성", icon: "🪐", r: 2.6, dist: 63, period: 29.46, day: 0.45, tilt: 26.7, look: "gas",
    colors: ["#e6d3a3", "#cdb27c", "#f3e6c4", "#b99a63"], ring: { inner: 3.4, outer: 6.2, color: [230, 210, 170], bright: 1 },
    desc: "얼음과 암석 조각으로 된 아름다운 고리가 있어요. 밀도가 물보다 낮아요.", facts: [["태양과의 거리", "9.5 AU"], ["위성", "아주 많음"]] },
  { name: "천왕성", icon: "🔵", r: 1.7, dist: 79, period: 84, day: -0.72, tilt: 98, look: "ice",
    colors: ["#9fe3ea", "#86d0dc", "#b6eef2"], atmosphere: "#9fe3ea", ring: { inner: 2.3, outer: 3.0, color: [180, 220, 230], bright: 0.35 },
    desc: "자전축이 거의 옆으로 누워 있어서, 굴러가듯 태양 둘레를 돌아요.", facts: [["태양과의 거리", "19.2 AU"], ["위성", "많음"]] },
  { name: "해왕성", icon: "🌀", r: 1.65, dist: 93, period: 164.8, day: 0.67, tilt: 28, look: "ice",
    colors: ["#3f6fe0", "#2f56c0", "#6a92f0"], atmosphere: "#5a8cff",
    desc: "태양에서 가장 먼 행성이에요. 태양계에서 가장 강한 바람이 불어요.", facts: [["태양과의 거리", "30.1 AU"], ["위성", "많음"]] }
];

const ORBIT_SECONDS = 40;   // 1배 속도에서 지구가 태양을 한 바퀴 도는 데 걸리는 시간(초)

/* ───────────── 기본 준비 ───────────── */
const container = document.getElementById("space3d");
const header = document.querySelector("header");
function fitContainer() { container.style.top = header.offsetHeight + "px"; }
fitContainer();

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const labelRenderer = new CSS2DRenderer();
labelRenderer.domElement.className = "label-layer";
container.prepend(labelRenderer.domElement);
container.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color("#02040c");

const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 6000);
const HOME_POS = new THREE.Vector3(0, 75, 155);
camera.position.copy(HOME_POS);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 10;
controls.maxDistance = 420;

// 빛 번짐(블룸) 효과
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.75, 0.45, 0.85);
composer.addPass(bloom);
composer.addPass(new OutputPass());

/* ───────────── 도구 ───────────── */
// 항상 같은 무늬가 나오도록 씨앗값이 있는 난수
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mixColor(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",")})`;
}
function canvasTexture(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}
function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")];
}
// 가운데가 밝고 바깥이 사라지는 동그라미 (빛, 성운용)
function glowTexture(inner = "rgba(255,255,255,1)", outer = "rgba(255,255,255,0)") {
  const [c, g] = makeCanvas(256, 256);
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.25, inner.replace(/[\d.]+\)$/, "0.45)"));
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  return canvasTexture(c);
}

/* ───────────── 행성 무늬 그리기 ───────────── */
function paintBands(g, w, h, colors, rand, { bands = 14, wobble = 1.2, contrast = 1 } = {}) {
  const table = Array.from({ length: 64 }, rand);
  const noise = x => {
    const i = Math.floor(x) & 63, f = x - Math.floor(x), s = f * f * (3 - 2 * f);
    return table[i] * (1 - s) + table[(i + 1) & 63] * s;
  };
  for (let y = 0; y < h; y++) {
    const t = y / h;
    let v = 0.5 + 0.5 * Math.sin(t * Math.PI * bands + noise(t * 24) * wobble * 3);
    v = Math.min(1, Math.max(0, 0.5 + (v - 0.5) * contrast + (noise(t * 90) - 0.5) * 0.25));
    const k = v * (colors.length - 1), i = Math.floor(k);
    g.fillStyle = mixColor(colors[i], colors[Math.min(i + 1, colors.length - 1)], k - i);
    g.fillRect(0, y, w, 1);
  }
  // 띠를 따라 흐르는 소용돌이
  for (let n = 0; n < 500; n++) {
    const y = rand() * h, x = rand() * w;
    g.globalAlpha = 0.05 + rand() * 0.1;
    g.fillStyle = colors[Math.floor(rand() * colors.length)];
    g.beginPath();
    g.ellipse(x, y, 20 + rand() * 80, 1 + rand() * 4, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
}

function paintRocky(g, w, h, colors, rand, craters = true) {
  g.fillStyle = colors[0];
  g.fillRect(0, 0, w, h);
  for (let n = 0; n < 2200; n++) {
    g.globalAlpha = 0.08 + rand() * 0.25;
    g.fillStyle = colors[Math.floor(rand() * colors.length)];
    g.beginPath();
    g.arc(rand() * w, rand() * h, 2 + rand() * 22, 0, Math.PI * 2);
    g.fill();
  }
  if (craters) {
    for (let n = 0; n < 160; n++) {
      const x = rand() * w, y = rand() * h, r = 2 + rand() * 10;
      g.globalAlpha = 0.35;
      g.fillStyle = "#3d3a37";
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 0.3;
      g.strokeStyle = "#d8d2c8";
      g.lineWidth = 1;
      g.beginPath(); g.arc(x - 0.6, y - 0.6, r, Math.PI * 0.9, Math.PI * 1.9); g.stroke();
    }
  }
  g.globalAlpha = 1;
}

function planetTexture(p, seed) {
  const rand = rng(seed);
  const [c, g] = makeCanvas(1024, 512);
  const w = c.width, h = c.height;
  if (p.look === "rocky") paintRocky(g, w, h, p.colors, rand);
  if (p.look === "mars") {
    paintRocky(g, w, h, p.colors, rand, false);
    // 극지방 얼음
    const cap = (y0, y1) => {
      const grad = g.createLinearGradient(0, y0, 0, y1);
      grad.addColorStop(0, "rgba(255,255,255,0.95)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = grad;
      g.fillRect(0, Math.min(y0, y1), w, Math.abs(y1 - y0));
    };
    cap(0, 34); cap(h, h - 28);
  }
  if (p.look === "cloud") paintBands(g, w, h, p.colors, rand, { bands: 6, wobble: 2.5, contrast: 0.5 });
  if (p.look === "gas") {
    paintBands(g, w, h, p.colors, rand, { bands: 16, wobble: 1, contrast: 1.2 });
    if (p.spot) {
      // 목성의 대적점
      g.globalAlpha = 0.9;
      const grad = g.createRadialGradient(660, 330, 4, 660, 330, 46);
      grad.addColorStop(0, p.spot);
      grad.addColorStop(1, "rgba(181,82,59,0)");
      g.fillStyle = grad;
      g.beginPath(); g.ellipse(660, 330, 60, 28, 0, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1;
    }
  }
  if (p.look === "ice") paintBands(g, w, h, p.colors, rand, { bands: 8, wobble: 0.6, contrast: 0.35 });
  if (p.look === "earth") {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#1a4f94"); grad.addColorStop(0.5, "#2266b8"); grad.addColorStop(1, "#1a4f94");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    // 대륙: 작은 원을 겹쳐 덩어리로
    for (let k = 0; k < 9; k++) {
      const cx = rand() * w, cy = h * (0.2 + rand() * 0.6), size = 40 + rand() * 90;
      for (let n = 0; n < 90; n++) {
        const a = rand() * Math.PI * 2, d = rand() * size;
        g.globalAlpha = 0.5 + rand() * 0.5;
        g.fillStyle = rand() < 0.7 ? "#2f7d3a" : (rand() < 0.5 ? "#8a7a4a" : "#3e8f47");
        g.beginPath();
        g.arc((cx + Math.cos(a) * d * 1.6 + w) % w, cy + Math.sin(a) * d * 0.8, 6 + rand() * 18, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.globalAlpha = 1;
    g.fillStyle = "#f4f8ff";
    g.fillRect(0, 0, w, 18); g.fillRect(0, h - 22, w, 22);
  }
  return canvasTexture(c);
}

function cloudTexture(seed) {
  const rand = rng(seed);
  const [c, g] = makeCanvas(1024, 512);
  for (let n = 0; n < 420; n++) {
    g.globalAlpha = 0.06 + rand() * 0.22;
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.ellipse(rand() * 1024, 40 + rand() * 432, 10 + rand() * 50, 3 + rand() * 12, 0, 0, Math.PI * 2);
    g.fill();
  }
  return canvasTexture(c);
}

function ringTexture(ring, seed) {
  const rand = rng(seed);
  const [c, g] = makeCanvas(1024, 8);
  const [r, gr, b] = ring.color;
  for (let x = 0; x < 1024; x++) {
    const t = x / 1024;
    let a = (0.35 + 0.65 * rand()) * (0.55 + 0.45 * Math.sin(t * 60));
    if (t > 0.58 && t < 0.64) a *= 0.08;             // 카시니 간극
    a *= Math.min(1, t * 6) * Math.min(1, (1 - t) * 8) * ring.bright;
    g.fillStyle = `rgba(${r},${gr},${b},${a.toFixed(3)})`;
    g.fillRect(x, 0, 1, 8);
  }
  return canvasTexture(c);
}

/* ───────────── 배경: 별 · 은하수 · 성운 ───────────── */
const starMaterial = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uPixelRatio: { value: renderer.getPixelRatio() } },
  vertexShader: `
    attribute float aSize; attribute float aPhase; attribute vec3 aColor;
    uniform float uTime; uniform float uPixelRatio;
    varying vec3 vColor;
    void main() {
      vColor = aColor;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mv;
      float twinkle = 0.75 + 0.25 * sin(uTime * (0.8 + aPhase * 2.0) + aPhase * 30.0);
      gl_PointSize = aSize * twinkle * uPixelRatio;
    }`,
  fragmentShader: `
    varying vec3 vColor;
    void main() {
      float d = length(gl_PointCoord - 0.5);
      float a = smoothstep(0.5, 0.0, d);
      gl_FragColor = vec4(vColor * a, a);
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
});

function makeStars(count, { radius = 1500, spread = 500, band = null, sizeRange = [0.8, 2.6], palette }) {
  const rand = rng(count * 7 + radius);
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
  const size = new Float32Array(count), phase = new Float32Array(count);
  const v = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    if (band) {
      // 은하수: 평평한 띠 모양으로 모음
      const a = rand() * Math.PI * 2;
      const off = (rand() + rand() + rand() - 1.5) * band;
      v.set(Math.cos(a) * radius, off, Math.sin(a) * radius);
    } else {
      v.set(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).normalize().multiplyScalar(radius + rand() * spread);
    }
    v.toArray(pos, i * 3);
    c.set(palette[Math.floor(rand() * palette.length)]).multiplyScalar(0.6 + rand() * 0.6);
    c.toArray(col, i * 3);
    size[i] = sizeRange[0] + Math.pow(rand(), 3) * (sizeRange[1] - sizeRange[0]);
    phase[i] = rand();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
  return new THREE.Points(geo, starMaterial);
}

const sky = new THREE.Group();
scene.add(sky);
sky.add(makeStars(7000, { palette: ["#ffffff", "#cfe6ff", "#a8d4ff", "#fff1d6", "#ffd9b0"], sizeRange: [0.8, 3.2] }));
const milkyWay = new THREE.Group();
milkyWay.add(makeStars(14000, { radius: 1700, band: 140, palette: ["#bcd2ff", "#d8c8ff", "#9fc3ff", "#ffffff"], sizeRange: [0.6, 1.8] }));
milkyWay.rotation.set(0.9, 0.3, 0.4);
sky.add(milkyWay);

// 성운: 큰 빛 덩어리를 은하수 근처에 흩뿌림
const nebulaTex = glowTexture();
const nebulaColors = ["#4b3cff", "#7d3cff", "#1f8fff", "#3cffd6", "#ff3c9b", "#2a5bff"];
const nebRand = rng(42);
for (let i = 0; i < 16; i++) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: nebulaTex, color: nebulaColors[i % nebulaColors.length],
    transparent: true, opacity: 0.05 + nebRand() * 0.08,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  const a = nebRand() * Math.PI * 2;
  sprite.position.set(Math.cos(a) * 1500, (nebRand() - 0.5) * 300, Math.sin(a) * 1500);
  const s = 500 + nebRand() * 700;
  sprite.scale.set(s, s * (0.5 + nebRand() * 0.5), 1);
  milkyWay.add(sprite);
}

/* ───────────── 태양 ───────────── */
const sunMaterial = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 } },
  vertexShader: `
    varying vec3 vPos; varying vec3 vNormal; varying vec3 vView;
    void main() {
      vPos = position;
      vNormal = normalize(normalMatrix * normal);
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vView = normalize(-mv.xyz);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    uniform float uTime;
    varying vec3 vPos; varying vec3 vNormal; varying vec3 vView;
    float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float noise(vec3 x) {
      vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
    }
    float fbm(vec3 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
    void main() {
      vec3 p = normalize(vPos) * 3.2;
      float n = fbm(p + vec3(uTime * 0.07, uTime * 0.04, 0.0));
      float n2 = fbm(p * 2.3 - vec3(0.0, uTime * 0.06, uTime * 0.03));
      float t = n * 0.65 + n2 * 0.35;
      vec3 col = mix(vec3(0.95, 0.28, 0.03), vec3(1.0, 0.86, 0.38), smoothstep(0.32, 0.72, t));
      col = mix(col, vec3(1.0, 0.97, 0.8), smoothstep(0.7, 0.85, t) * 0.6);
      float rim = pow(1.0 - max(dot(vNormal, vView), 0.0), 2.0);
      col += vec3(1.0, 0.55, 0.15) * rim;
      gl_FragColor = vec4(col * 1.9, 1.0);
    }`
});
const sun = new THREE.Mesh(new THREE.SphereGeometry(SUN.r, 64, 64), sunMaterial);
sun.userData.body = SUN;
scene.add(sun);

const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({
  map: glowTexture("rgba(255,170,60,1)", "rgba(255,120,20,0)"),
  transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false
}));
sunGlow.scale.set(SUN.r * 4.2, SUN.r * 4.2, 1);
sun.add(sunGlow);

scene.add(new THREE.PointLight("#fff4e0", 3.2, 0, 0));
scene.add(new THREE.AmbientLight("#4a6a9a", 0.12));

/* ───────────── 대기 빛 (가장자리가 빛나는 막) ───────────── */
function atmosphere(radius, color, power = 3.0, strength = 1.2) {
  return new THREE.Mesh(
    new THREE.SphereGeometry(radius, 48, 48),
    new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(color) }, uPower: { value: power }, uStrength: { value: strength } },
      vertexShader: `
        varying vec3 vNormal; varying vec3 vView;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform vec3 uColor; uniform float uPower; uniform float uStrength;
        varying vec3 vNormal; varying vec3 vView;
        void main() {
          float i = pow(1.0 - abs(dot(vNormal, vView)), uPower) * uStrength;
          gl_FragColor = vec4(uColor * i, i);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    })
  );
}

/* ───────────── 행성 만들기 ───────────── */
const orbitLines = new THREE.Group();
scene.add(orbitLines);
const clickable = [sun];
const bodies = [];        // { data, group, spinner, mesh, angle, speed, spin }
const labels = [];

function addLabel(obj, data, height) {
  const div = document.createElement("div");
  div.className = "planet-label";
  div.textContent = `${data.icon} ${data.name}`;
  div.addEventListener("click", e => { e.stopPropagation(); focusOn(data.name); });
  const label = new CSS2DObject(div);
  label.position.set(0, height, 0);
  obj.add(label);
  labels.push(label);
}
addLabel(sun, SUN, SUN.r + 1.8);

PLANETS.forEach((p, idx) => {
  const group = new THREE.Group();          // 공전 위치
  const tilt = new THREE.Group();           // 자전축 기울기
  tilt.rotation.z = THREE.MathUtils.degToRad(p.tilt);
  group.add(tilt);
  scene.add(group);

  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(p.r, 64, 64),
    new THREE.MeshStandardMaterial({ map: planetTexture(p, idx * 101 + 7), roughness: 1, metalness: 0 })
  );
  mesh.userData.body = p;
  tilt.add(mesh);
  clickable.push(mesh);

  if (p.look === "earth") {
    const clouds = new THREE.Mesh(
      new THREE.SphereGeometry(p.r * 1.02, 64, 64),
      new THREE.MeshStandardMaterial({ map: cloudTexture(9), transparent: true, depthWrite: false, roughness: 1 })
    );
    mesh.add(clouds);
    mesh.userData.clouds = clouds;
  }
  if (p.atmosphere) tilt.add(atmosphere(p.r * 1.12, p.atmosphere, 3.2, p.look === "earth" ? 1.6 : 0.9));
  if (p.look === "cloud") tilt.add(atmosphere(p.r * 1.08, "#ffd98a", 2.5, 0.8));

  if (p.ring) {
    const { inner, outer } = p.ring;
    const geo = new THREE.RingGeometry(inner, outer, 192, 1);
    const pos = geo.attributes.position, uv = geo.attributes.uv, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      uv.setXY(i, (v.length() - inner) / (outer - inner), 0.5);
    }
    const ring = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      map: ringTexture(p.ring, idx + 3), transparent: true, side: THREE.DoubleSide,
      depthWrite: false, roughness: 1, metalness: 0
    }));
    ring.rotation.x = -Math.PI / 2;
    tilt.add(ring);
  }

  // 궤도선
  const pts = [];
  for (let i = 0; i <= 256; i++) {
    const a = (i / 256) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * p.dist, 0, Math.sin(a) * p.dist));
  }
  orbitLines.add(new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: "#7dd3fc", transparent: true, opacity: 0.18 })
  ));

  addLabel(group, p, p.r + (p.ring ? 1.2 : 0.9));

  const body = {
    data: p, group, mesh,
    angle: rng(idx + 99)() * Math.PI * 2,
    speed: (Math.PI * 2 / ORBIT_SECONDS) / p.period,
    spin: Math.sign(p.day) * (Math.PI * 2) / (8 * Math.sqrt(Math.abs(p.day)))
  };

  // 지구의 달
  if (p.look === "earth") {
    const moonPivot = new THREE.Group();
    group.add(moonPivot);
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(0.27, 32, 32),
      new THREE.MeshStandardMaterial({ map: planetTexture({ look: "rocky", colors: ["#9a9a9a", "#b8b8b8", "#7a7a7a", "#cfcfcf"] }, 77), roughness: 1 })
    );
    moon.position.set(2.3, 0, 0);
    moonPivot.add(moon);
    body.moonPivot = moonPivot;
  }
  bodies.push(body);
});

/* ───────────── 소행성대 (화성과 목성 사이) ───────────── */
const ASTEROIDS = 1800;
const belt = new THREE.InstancedMesh(
  new THREE.IcosahedronGeometry(0.14, 0),
  new THREE.MeshStandardMaterial({ color: "#8f8577", roughness: 1, flatShading: true }),
  ASTEROIDS
);
{
  const rand = rng(2024), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const s = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < ASTEROIDS; i++) {
    const a = rand() * Math.PI * 2, r = 35 + rand() * 6 + (rand() - 0.5) * 2;
    v.set(Math.cos(a) * r, (rand() - 0.5) * 1.6, Math.sin(a) * r);
    q.setFromEuler(e.set(rand() * 6, rand() * 6, rand() * 6));
    const k = 0.4 + Math.pow(rand(), 2) * 2.2;
    s.set(k, k * (0.6 + rand() * 0.5), k);
    belt.setMatrixAt(i, m.compose(v, q, s));
  }
}
scene.add(belt);

/* ───────────── 화면 크기 ───────────── */
function resize() {
  fitContainer();
  const w = container.clientWidth, h = container.clientHeight;
  renderer.setSize(w, h);
  labelRenderer.setSize(w, h);
  composer.setSize(w, h);
  bloom.resolution.set(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
resize();

/* ───────────── 고르기 · 따라가기 ───────────── */
const info = document.getElementById("space-info");
let focus = null;           // 따라가는 천체 { obj, data }
let flying = false;         // 카메라가 날아가는 중인지
const flyOffset = new THREE.Vector3();
const lastPos = new THREE.Vector3();
const tmp = new THREE.Vector3();
let homeFlying = false;

function findBody(name) {
  if (name === SUN.name) return { obj: sun, data: SUN };
  const b = bodies.find(b => b.data.name === name);
  return b && { obj: b.mesh, data: b.data };
}

function showInfo(data) {
  document.getElementById("info-icon").textContent = data.icon;
  document.getElementById("info-name").textContent = data.name;
  document.getElementById("info-desc").textContent = data.desc;
  const ul = document.getElementById("info-facts");
  ul.innerHTML = "";
  data.facts.forEach(([k, v]) => {
    const li = document.createElement("li");
    const span = document.createElement("span");
    span.textContent = k;
    li.append(span, v);
    ul.appendChild(li);
  });
  info.hidden = false;
  document.querySelectorAll(".planet-picks button").forEach(b => b.classList.toggle("active", b.dataset.name === data.name));
}

function focusOn(name) {
  const target = findBody(name);
  if (!target) return;
  focus = target;
  homeFlying = false;
  flying = true;
  target.obj.getWorldPosition(lastPos);
  const r = target.data.r;
  // 해가 비치는 쪽에서 비스듬히 바라보도록
  const toSun = lastPos.lengthSq() > 0 ? lastPos.clone().negate().normalize() : new THREE.Vector3(0, 0, 1);
  const side = new THREE.Vector3().crossVectors(toSun, new THREE.Vector3(0, 1, 0)).normalize();
  const dist = r * (target.data.ring ? 6 : 5.5) + 2;
  flyOffset.copy(toSun).multiplyScalar(dist).addScaledVector(side, dist * 0.45).add(new THREE.Vector3(0, dist * 0.35, 0));
  controls.minDistance = r * 1.6;
  showInfo(target.data);
}

function goHome() {
  focus = null;
  flying = false;
  homeFlying = true;
  controls.minDistance = 10;
  info.hidden = true;
  document.querySelectorAll(".planet-picks button").forEach(b => b.classList.remove("active"));
}

controls.addEventListener("start", () => { flying = false; homeFlying = false; });

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downAt = null;
function pick(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(clickable, false)[0];
  return hit && hit.object.userData.body;
}
renderer.domElement.addEventListener("pointerdown", e => { downAt = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener("pointerup", e => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;   // 끌기는 클릭이 아님
  const body = pick(e);
  if (body) focusOn(body.name);
});
renderer.domElement.addEventListener("pointermove", e => {
  renderer.domElement.style.cursor = pick(e) ? "pointer" : "grab";
});

/* ───────────── 조작판 ───────────── */
let speedScale = 1;
let paused = false;
const speedInput = document.getElementById("speed");
const speedVal = document.getElementById("speed-val");
const pauseBtn = document.getElementById("pause");
speedInput.addEventListener("input", () => {
  speedScale = Number(speedInput.value);
  speedVal.textContent = speedScale.toFixed(1) + "배";
});
pauseBtn.addEventListener("click", () => {
  paused = !paused;
  pauseBtn.textContent = paused ? "▶ 재생" : "⏸ 멈춤";
});
document.getElementById("reset").addEventListener("click", goHome);
document.getElementById("info-close").addEventListener("click", goHome);
document.getElementById("show-orbits").addEventListener("change", e => { orbitLines.visible = e.target.checked; });
document.getElementById("show-labels").addEventListener("change", e => {
  labelRenderer.domElement.style.display = e.target.checked ? "" : "none";
});
window.addEventListener("keydown", e => { if (e.key === "Escape") goHome(); });

const picks = document.getElementById("planet-picks");
[SUN, ...PLANETS].forEach(d => {
  const b = document.createElement("button");
  b.dataset.name = d.name;
  b.textContent = `${d.icon} ${d.name}`;
  b.addEventListener("click", () => focusOn(d.name));
  picks.appendChild(b);
});

/* ───────────── 움직이기 ───────────── */
const clock = new THREE.Clock();
let elapsed = 0;

function animate() {
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  const step = paused ? 0 : dt * speedScale;

  starMaterial.uniforms.uTime.value = elapsed;
  sunMaterial.uniforms.uTime.value = elapsed;
  sun.rotation.y += step * 0.05;
  sky.rotation.y += dt * 0.002;

  bodies.forEach(b => {
    b.angle += b.speed * step;
    b.group.position.set(Math.cos(b.angle) * b.data.dist, 0, -Math.sin(b.angle) * b.data.dist);
    b.mesh.rotation.y += b.spin * step;
    if (b.mesh.userData.clouds) b.mesh.userData.clouds.rotation.y += b.spin * step * 0.25;
    if (b.moonPivot) b.moonPivot.rotation.y += step * 1.1;
  });
  belt.rotation.y += step * 0.02;

  // 카메라: 고른 천체를 따라감
  if (focus) {
    focus.obj.getWorldPosition(tmp);
    if (flying) {
      camera.position.lerp(tmp.clone().add(flyOffset), 0.07);
      controls.target.lerp(tmp, 0.12);
      if (camera.position.distanceTo(tmp.clone().add(flyOffset)) < 0.05) flying = false;
    } else {
      const delta = tmp.clone().sub(lastPos);
      camera.position.add(delta);
      controls.target.add(delta);
    }
    lastPos.copy(tmp);
  } else if (homeFlying) {
    camera.position.lerp(HOME_POS, 0.05);
    controls.target.lerp(new THREE.Vector3(), 0.08);
    if (camera.position.distanceTo(HOME_POS) < 0.1) homeFlying = false;
  }

  controls.update();
  composer.render();
  labelRenderer.render(scene, camera);
  requestAnimationFrame(animate);
}

animate();
window.space3dReady = true;
document.getElementById("space-loading").remove();
