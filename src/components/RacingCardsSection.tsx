import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  FX_COLOR,
  FX_LABEL,
  RACING_CARDS,
  RacingCard,
  RacingFx,
  cardPower,
} from '../data/racingCards';
import './racingCards.css';

/* ============================================================
   Three.js 粒子特效：單一共用 WebGL renderer，逐卡渲染後複製到
   各卡的 2D canvas（避免 13 個 WebGL context）。粒子依屬性配色，
   一部分在卡面內升降飄移、一部分環繞卡片軌道飛行（前景大顆
   半透明營造景深）。離屏卡片暫停；prefers-reduced-motion 停用；
   WebGL 失敗時退回 CSS 粒子。
   ============================================================ */

interface FxElement {
  sprite: any;
  kind: 'drift' | 'orbit';
  speed: number;
  phase: number;
  sway: number;
  spin: number;
  baseScale: number;
  angle: number;
  orbitSpeed: number;
  twinkle: number;
  baseX?: number;
  seed?: number;
  splashH?: number;
}

interface FxEntry {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  fx: RacingFx;
  color: string;
  visible: boolean;
  scene?: any;
  camera?: any;
  elements?: FxElement[];
  shaderMat?: any;
  intensityMul?: number;
  bolt?: any;
  flash?: any;
  flames?: any[];
  waves?: any[];
  nextBolt: number;
  boltUntil: number;
}

const fxEntries = new Set<FxEntry>();
let threeMod: any = null;
let renderer: any = null;
let spriteTex: any = null;
let shapeTex: Record<string, any> = {};
let rafId: number | null = null;
let lastFrame = 0;
let webglFailed = false;
const failListeners = new Set<() => void>();

/* 每種屬性都有看得懂形狀的元素在飄落／上升／環繞，
   不是粉塵：雪花、葉子、岩石、羽毛、水泡、星芒、鋼片、光環、鬼火… */
type FxShape = 'snow' | 'leaf' | 'rock' | 'feather' | 'bubble' | 'ring' | 'star' | 'shard' | 'wisp' | 'spark' | 'ember' | 'drop' | 'rain';
interface FxTheme {
  shape: FxShape;
  dir: 1 | -1; // 1 上升 -1 飄落
  drift: number; // 卡面內元素數
  orbit: number; // 環繞元素數
  size: [number, number];
  speed: [number, number];
  sway: number;
  spin: number;
  twinkle?: boolean;
  motion?: 'splash' | 'rain';
}
const FX_THEME: Record<RacingFx, FxTheme> = {
  bolt:    { shape: 'spark',   dir: -1, drift: 13, orbit: 8, size: [0.3, 0.55],  speed: [0.9, 1.7],  sway: 0.12, spin: 2.2, twinkle: true },
  dragon:  { shape: 'wisp',    dir: 1,  drift: 9, orbit: 10, size: [0.42, 0.72], speed: [0.45, 0.85], sway: 0.22, spin: 0.7 },
  light:   { shape: 'star',    dir: -1, drift: 15, orbit: 7, size: [0.34, 0.62], speed: [0.35, 0.7],  sway: 0.16, spin: 1.4, twinkle: true },
  steel:   { shape: 'shard',   dir: -1, drift: 18, orbit: 7, size: [0.38, 0.64],  speed: [0.7, 1.25],  sway: 0.08, spin: 2.6, twinkle: true },
  flying:  { shape: 'feather', dir: -1, drift: 12, orbit: 6, size: [0.44, 0.74], speed: [0.32, 0.62], sway: 0.42, spin: 1.1 },
  psychic: { shape: 'ring',    dir: 1,  drift: 9, orbit: 10, size: [0.4, 0.7],   speed: [0.4, 0.8],   sway: 0.2,  spin: 1.8, twinkle: true },
  rock:    { shape: 'rock',    dir: -1, drift: 14, orbit: 5,  size: [0.32, 0.58], speed: [0.85, 1.5],  sway: 0.06, spin: 2.4 },
  ice:     { shape: 'snow',    dir: -1, drift: 17, orbit: 6, size: [0.34, 0.62], speed: [0.38, 0.75], sway: 0.3,  spin: 1.2 },
  fire:    { shape: 'ember',   dir: 1,  drift: 20, orbit: 6, size: [0.3, 0.58],  speed: [0.8, 1.6],   sway: 0.26, spin: 0.6, twinkle: true },
  grass:   { shape: 'leaf',    dir: -1, drift: 15, orbit: 6, size: [0.38, 0.66], speed: [0.42, 0.8],  sway: 0.4,  spin: 1.9 },
  dark:    { shape: 'wisp',    dir: 1,  drift: 13, orbit: 8, size: [0.44, 0.76], speed: [0.36, 0.7],  sway: 0.26, spin: 0.8 },
  water:   { shape: 'rain',    dir: -1, drift: 36, orbit: 0, size: [0.3, 0.52],  speed: [1.6, 2.6],  sway: 0,    spin: 0, motion: 'rain' },
  poison:  { shape: 'bubble',  dir: 1,  drift: 15, orbit: 7, size: [0.36, 0.66], speed: [0.45, 0.9],  sway: 0.22, spin: 0.5, twinkle: true },
  fairy:   { shape: 'star',    dir: -1, drift: 16, orbit: 8, size: [0.32, 0.58], speed: [0.4, 0.8],   sway: 0.3,  spin: 1.6, twinkle: true },
  fighting:{ shape: 'spark',   dir: -1, drift: 15, orbit: 6, size: [0.34, 0.6],  speed: [0.9, 1.6],   sway: 0.1,  spin: 2.4, twinkle: true },
  ground:  { shape: 'rock',    dir: -1, drift: 14, orbit: 5, size: [0.3, 0.54],  speed: [0.8, 1.4],   sway: 0.08, spin: 2.2 },
  ghost:   { shape: 'wisp',    dir: 1,  drift: 12, orbit: 8, size: [0.42, 0.72], speed: [0.35, 0.7],  sway: 0.28, spin: 0.7, twinkle: true },
  normal:  { shape: 'ring',    dir: -1, drift: 12, orbit: 6, size: [0.34, 0.6],  speed: [0.4, 0.75],  sway: 0.2,  spin: 1.2, twinkle: true },
  bug:     { shape: 'leaf',    dir: -1, drift: 14, orbit: 7, size: [0.34, 0.6],  speed: [0.5, 0.95],  sway: 0.45, spin: 2.0 },
};

function makeSprite(THREE: any) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.32, 'rgba(255,255,255,0.98)');
  grad.addColorStop(0.62, 'rgba(255,255,255,0.5)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/* 形狀貼圖：白／灰階繪製，材質再用屬性色染色 */
function makeShapeTextures(THREE: any) {
  const make = (draw: (g: CanvasRenderingContext2D) => void) => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    g.translate(64, 64);
    draw(g);
    return new THREE.CanvasTexture(c);
  };
  const glow = (g: CanvasRenderingContext2D, r: number, a = 0.5) => {
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, r);
    grad.addColorStop(0, `rgba(255,255,255,${a})`);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
  };
  shapeTex = {
    snow: make((g) => {
      glow(g, 56, 0.35);
      g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        g.save(); g.rotate((i * Math.PI) / 3);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -50); g.stroke();
        g.lineWidth = 5;
        g.beginPath(); g.moveTo(0, -30); g.lineTo(-13, -43); g.moveTo(0, -30); g.lineTo(13, -43); g.stroke();
        g.restore();
      }
    }),
    leaf: make((g) => {
      g.rotate(-0.6);
      const grad = g.createLinearGradient(0, -52, 0, 52);
      grad.addColorStop(0, '#c9f7c0'); grad.addColorStop(0.55, '#4cc95e'); grad.addColorStop(1, '#1e7d34');
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(0, -54);
      g.bezierCurveTo(34, -20, 30, 30, 0, 54);
      g.bezierCurveTo(-30, 30, -34, -20, 0, -54);
      g.fill();
      g.strokeStyle = 'rgba(12,70,26,0.8)'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(0, -50); g.lineTo(0, 56); g.stroke();
    }),
    rock: make((g) => {
      const pts: Array<[number, number]> = [[-38, -18], [-14, -44], [26, -38], [46, -6], [30, 34], [-8, 46], [-42, 22]];
      const grad = g.createLinearGradient(-40, -44, 40, 46);
      grad.addColorStop(0, '#e9e4da'); grad.addColorStop(0.5, '#a2937d'); grad.addColorStop(1, '#5d5245');
      g.fillStyle = grad;
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(45,38,30,0.85)'; g.lineWidth = 4; g.stroke();
      g.beginPath(); g.moveTo(-14, -44); g.lineTo(-4, 4); g.lineTo(30, 34);
      g.moveTo(-4, 4); g.lineTo(46, -6); g.stroke();
    }),
    feather: make((g) => {
      g.rotate(0.5);
      const grad = g.createLinearGradient(0, -56, 0, 56);
      grad.addColorStop(0, '#ffffff'); grad.addColorStop(1, '#bfe4ff');
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(0, -58);
      g.bezierCurveTo(26, -30, 24, 26, 2, 52);
      g.bezierCurveTo(-16, 26, -20, -28, 0, -58);
      g.fill();
      g.strokeStyle = 'rgba(90,140,190,0.8)'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(0, -56); g.lineTo(2, 60); g.stroke();
      g.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        const y = -38 + i * 15;
        g.beginPath(); g.moveTo(0, y); g.lineTo(17, y - 10); g.stroke();
        g.beginPath(); g.moveTo(0, y); g.lineTo(-14, y - 9); g.stroke();
      }
    }),
    bubble: make((g) => {
      glow(g, 52, 0.3);
      g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 6;
      g.beginPath(); g.arc(0, 0, 42, 0, Math.PI * 2); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.9)';
      g.beginPath(); g.arc(-16, -18, 9, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(14, 20, 5, 0, Math.PI * 2); g.fill();
    }),
    ring: make((g) => {
      glow(g, 58, 0.4);
      g.strokeStyle = '#fff'; g.lineWidth = 9;
      g.beginPath(); g.arc(0, 0, 38, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(0, 0, 10, 0, Math.PI * 2); g.fill();
    }),
    star: make((g) => {
      glow(g, 58, 0.45);
      g.fillStyle = '#fff';
      g.beginPath();
      g.moveTo(0, -56); g.quadraticCurveTo(7, -7, 56, 0); g.quadraticCurveTo(7, 7, 0, 56);
      g.quadraticCurveTo(-7, 7, -56, 0); g.quadraticCurveTo(-7, -7, 0, -56);
      g.fill();
    }),
    shard: make((g) => {
      const grad = g.createLinearGradient(-30, -54, 30, 54);
      grad.addColorStop(0, '#fff6da'); grad.addColorStop(0.35, '#f0c268');
      grad.addColorStop(0.62, '#c98f2e'); grad.addColorStop(1, '#7c5216');
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(0, -56); g.lineTo(26, -8); g.lineTo(10, 54); g.lineTo(-20, 20); g.lineTo(-26, -16);
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,240,200,0.95)'; g.lineWidth = 3; g.stroke();
      g.strokeStyle = 'rgba(90,58,14,0.8)';
      g.beginPath(); g.moveTo(0, -56); g.lineTo(-2, 54); g.moveTo(-2, 10); g.lineTo(26, -8); g.stroke();
    }),
    wisp: make((g) => {
      glow(g, 56, 0.4);
      const grad = g.createRadialGradient(0, 16, 2, 0, 0, 54);
      grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.45, 'rgba(255,255,255,0.85)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(0, -58);
      g.bezierCurveTo(30, -18, 34, 22, 16, 42);
      g.bezierCurveTo(6, 54, -6, 54, -16, 42);
      g.bezierCurveTo(-34, 22, -28, -20, 0, -58);
      g.fill();
    }),
    spark: make((g) => {
      glow(g, 54, 0.45);
      g.fillStyle = '#fff';
      g.beginPath();
      g.moveTo(12, -58); g.lineTo(-26, 8); g.lineTo(-2, 8); g.lineTo(-14, 58);
      g.lineTo(28, -10); g.lineTo(2, -10);
      g.closePath(); g.fill();
    }),
    ember: make((g) => {
      const grad = g.createRadialGradient(0, 0, 0, 0, 0, 52);
      grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.35, 'rgba(255,255,255,0.95)');
      grad.addColorStop(0.7, 'rgba(255,255,255,0.4)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grad;
      g.beginPath(); g.arc(0, 0, 52, 0, Math.PI * 2); g.fill();
    }),
    rain: make((g) => {
      const grad = g.createLinearGradient(0, -58, 0, 58);
      grad.addColorStop(0, 'rgba(160,215,255,0)');
      grad.addColorStop(0.55, 'rgba(190,230,255,0.85)');
      grad.addColorStop(1, '#ffffff');
      g.strokeStyle = grad; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, -58); g.lineTo(0, 58); g.stroke();
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(4, -40); g.lineTo(4, 52); g.stroke();
    }),
    drop: make((g) => {
      glow(g, 52, 0.3);
      const grad = g.createLinearGradient(0, -52, 0, 52);
      grad.addColorStop(0, '#ffffff'); grad.addColorStop(1, '#a8dcff');
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(0, -54);
      g.bezierCurveTo(30, -6, 38, 18, 26, 38);
      g.bezierCurveTo(14, 56, -14, 56, -26, 38);
      g.bezierCurveTo(-38, 18, -30, -6, 0, -54);
      g.fill();
    }),
  };
}


/* Shader 特效層（參考使用者提供的三種核心演算法）：
   0 火焰邊框 Fire Aura：FBM + UV 距離場，邊緣距離結合向上捲動雜訊，
     色階黑 → 屬性色 → 亮芯。
   1 雷電脈衝 Lightning：Domain Warping + 閾值截斷，
     abs(n1 - n2) 以 smoothstep 提取極細亮線模擬電弧。
   2 爆發閃光 Energy Flash：極座標 + 菲涅爾邊緣增強，
     向外擴散光環與放射狀光束。
   卡面在世界座標約 x ±1.07、y ±1.52（canvas 比卡片大一圈）。 */
const FX_SHADER_MODE: Record<RacingFx, { mode: number; intensity: number; speed: number }> = {
  fire:    { mode: 0, intensity: 1.0,  speed: 1.5 },
  dragon:  { mode: 0, intensity: 0.95, speed: 1.1 },
  dark:    { mode: 0, intensity: 0.85, speed: 0.9 },
  poison:  { mode: 0, intensity: 0.85, speed: 1.0 },
  ice:     { mode: 0, intensity: 0.8,  speed: 0.55 },
  grass:   { mode: 0, intensity: 0.65, speed: 0.8 },
  bolt:    { mode: 1, intensity: 1.0,  speed: 1.6 },
  steel:   { mode: 1, intensity: 0.6,  speed: 0.9 },
  light:   { mode: 2, intensity: 0.95, speed: 1.2 },
  psychic: { mode: 2, intensity: 0.95, speed: 1.4 },
  water:   { mode: 2, intensity: 0.65, speed: 0.8 },
  flying:  { mode: 2, intensity: 0.6,  speed: 1.1 },
  rock:    { mode: 2, intensity: 0.55, speed: 0.7 },
  fairy:   { mode: 2, intensity: 0.85, speed: 1.1 },
  fighting:{ mode: 0, intensity: 0.9,  speed: 1.4 },
  ground:  { mode: 0, intensity: 0.7,  speed: 0.8 },
  ghost:   { mode: 0, intensity: 0.8,  speed: 0.7 },
  normal:  { mode: 2, intensity: 0.55, speed: 0.8 },
  bug:     { mode: 2, intensity: 0.6,  speed: 1.0 },
};

const FX_VERTEX = /* glsl */ `
  varying vec2 vPos;
  void main() {
    vPos = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FX_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vPos;
  uniform float uTime;
  uniform vec3 uColor;
  uniform int uMode;
  uniform float uIntensity;
  uniform float uSpeed;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.55;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.03 + vec2(17.3, 9.1);
      a *= 0.5;
    }
    return v;
  }
  float sdBox(vec2 p, vec2 b) {
    vec2 d = abs(p) - b;
    return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
  }

  void main() {
    vec2 p = vPos;
    vec2 halfCard = vec2(1.07, 1.52);
    float sd = sdBox(p, halfCard);
    float t = uTime * uSpeed;
    vec3 col = vec3(0.0);
    float alpha = 0.0;

    if (uMode == 0) {
      // Fire Aura：邊緣距離場 + 向上捲動 FBM
      float band = smoothstep(0.34, 0.0, abs(sd - 0.02));
      float flame = fbm(p * vec2(3.2, 2.4) + vec2(0.0, -t * 1.9) + fbm(p * 2.0 + t * 0.35));
      float f = band * smoothstep(0.32, 0.95, flame + band * 0.42);
      vec3 ramp = mix(vec3(0.0), uColor * 0.55, smoothstep(0.0, 0.45, f));
      ramp = mix(ramp, uColor * 1.6, smoothstep(0.4, 0.75, f));
      ramp = mix(ramp, vec3(1.0, 0.97, 0.88) * 1.7, smoothstep(0.78, 1.0, f));
      col = ramp;
      alpha = clamp(f * 1.5, 0.0, 1.0);
    } else if (uMode == 1) {
      // Lightning：Domain Warping 兩組雜訊相減取絕對值，閾值提取亮線
      vec2 warp = vec2(
        fbm(p * 2.2 + vec2(0.0, t * 0.9)),
        fbm(p * 2.2 + vec2(5.2, -t * 0.8))
      );
      float n1 = fbm(p * 3.4 + warp * 2.4 + vec2(0.0, -t * 1.6));
      float n2 = fbm(p * 3.4 - warp * 2.0 + vec2(3.7, t * 1.3));
      float d = abs(n1 - n2);
      float flicker = 0.72 + 0.28 * step(0.35, hash(vec2(floor(uTime * 14.0), 3.7)));
      float edgeBoost = 0.55 + 0.9 * smoothstep(0.4, 0.0, abs(sd));
      float line = smoothstep(0.085, 0.0, d) * flicker * edgeBoost;
      float halo = smoothstep(0.3, 0.0, d) * 0.4 * flicker;
      col = uColor * halo * 1.6 + vec3(1.0) * line * 1.8;
      alpha = clamp(line + halo, 0.0, 1.0);
    } else {
      // Energy Flash：極座標光環 + 放射光束 + 菲涅爾邊緣
      vec2 c = p / halfCard;
      float r = length(c);
      float ang = atan(c.y, c.x);
      float rings = pow(0.5 + 0.5 * sin(r * 16.0 - t * 5.2), 3.0);
      float beams = pow(abs(sin(ang * 6.0 + t * 0.9 + fbm(p * 2.0) * 2.2)), 7.0);
      float fresnel = smoothstep(0.3, 0.0, abs(sd));
      float pulse = 0.68 + 0.32 * sin(t * 2.4);
      float e = (rings * 0.5 + beams * 0.75) * smoothstep(1.45, 0.25, r) * pulse;
      e += fresnel * 0.55 * pulse;
      col = mix(uColor * 1.35, vec3(1.0), clamp(e - 0.55, 0.0, 1.0)) * e;
      alpha = clamp(e * 1.15, 0.0, 1.0);
    }

    gl_FragColor = vec4(col * uIntensity, alpha * uIntensity);
  }
`;

function buildShaderLayer(THREE: any, entry: FxEntry) {
  const cfg = FX_SHADER_MODE[entry.fx];
  const mat = new THREE.ShaderMaterial({
    vertexShader: FX_VERTEX,
    fragmentShader: FX_FRAGMENT,
    uniforms: {
      uTime: { value: Math.random() * 40 },
      uColor: { value: new THREE.Color(entry.color) },
      uMode: { value: cfg.mode },
      uIntensity: { value: cfg.intensity * 0.68 * (entry.intensityMul ?? 1) },
      uSpeed: { value: cfg.speed },
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 3.7), mat);
  plane.position.z = 0.92;
  return plane;
}

function buildScene(THREE: any, entry: FxEntry) {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1.35, 1.35, 1.85, -1.85, 0.1, 10);
  camera.position.z = 5;
  const theme = FX_THEME[entry.fx];
  const baseColor = new THREE.Color(entry.color);
  const tint = baseColor.clone().lerp(new THREE.Color(0xffffff), 0.32).multiplyScalar(1.55);
  const whiteTint = new THREE.Color(0xffffff).multiplyScalar(1.35);
  const tex = shapeTex[theme.shape];
  const rand = (a: number, b: number) => a + Math.random() * (b - a);

  const elements: FxElement[] = [];
  const addElement = (kind: 'drift' | 'orbit', i: number, total: number) => {
    const useWhite = theme.shape === 'leaf' || theme.shape === 'rock' || theme.shape === 'feather' || theme.shape === 'shard' || Math.random() < 0.22;
    const mat = new THREE.SpriteMaterial({
      map: tex,
      color: useWhite ? whiteTint : tint,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      rotation: Math.random() * Math.PI * 2,
    });
    const sprite = new THREE.Sprite(mat);
    const baseScale = rand(theme.size[0], theme.size[1]) * 0.44 * (kind === 'orbit' ? 1.1 : 1);
    sprite.scale.set(baseScale, baseScale, 1);
    if (kind === 'drift') {
      sprite.position.set(rand(-0.96, 0.96), rand(-1.6, 1.6), rand(0.25, 0.75));
    }
    scene.add(sprite);
    elements.push({
      sprite,
      kind,
      speed: rand(theme.speed[0], theme.speed[1]) * 0.52,
      phase: Math.random() * Math.PI * 2,
      sway: theme.sway * rand(0.6, 1.3),
      spin: theme.spin * 0.6 * rand(-1, 1),
      baseScale,
      angle: (i / Math.max(1, total)) * Math.PI * 2 + rand(-0.2, 0.2),
      orbitSpeed: rand(0.3, 0.55) * (entry.fx === 'bolt' || entry.fx === 'psychic' ? 1.45 : 1),
      twinkle: theme.twinkle ? rand(2.2, 4.5) : 0,
      baseX: rand(-0.95, 0.95),
      seed: Math.random(),
      splashH: rand(0.35, 0.95),
    });
  };
  for (let i = 0; i < theme.drift; i++) addElement('drift', i, theme.drift);
  for (let i = 0; i < theme.orbit; i++) addElement('orbit', i, theme.orbit);

  // 電屬性：鋸齒閃電
  let bolt: any = null;
  let flash: any = null;
  if (entry.fx === 'bolt') {
    bolt = new THREE.Group();
    for (let k = -3; k <= 3; k++) {
      const bgeo = new THREE.BufferGeometry();
      bgeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(11 * 3), 3));
      const line = new THREE.Line(
        bgeo,
        new THREE.LineBasicMaterial({
          color: k === 0 ? 0xffffff : 0xffd83d, transparent: true,
          opacity: k === 0 ? 1 : 0.75, blending: THREE.AdditiveBlending,
        }),
      );
      line.position.x = k * 0.022;
      bolt.add(line);
    }
    bolt.visible = false;
    scene.add(bolt);
    flash = new THREE.Sprite(new THREE.SpriteMaterial({
      color: new THREE.Color(0xfff2b0).multiplyScalar(2), map: spriteTex,
      transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    flash.position.set(0, 0.4, 0.5);
    flash.scale.set(3.4, 4.2, 1);
    scene.add(flash);
  }

  // 火屬性：卡面底部火舌（卡內，不做卡下光暈）
  let flames: any[] = [];
  if (entry.fx === 'fire') {
    for (let i = 0; i < 9; i++) {
      const fm = new THREE.SpriteMaterial({
        color: new THREE.Color(i % 2 ? 0xff7a2f : 0xffb03d).multiplyScalar(2),
        map: spriteTex, transparent: true, opacity: 0.85,
        blending: THREE.AdditiveBlending, depthWrite: false,
      });
      const f = new THREE.Sprite(fm);
      f.position.set(-1 + i * 0.25, -1.55, 0.6);
      f.scale.set(0.55, 1.5, 1);
      f.userData.phase = i * 1.37;
      flames.push(f);
      scene.add(f);
    }
  }

  // 岩石：卡片周圍擴散震波
  let waves: any[] = [];
  if (entry.fx === 'rock' || entry.fx === 'ground') {
    for (let i = 0; i < 3; i++) {
      const wm = new THREE.SpriteMaterial({
        map: shapeTex.ring, color: new THREE.Color(0xd8b878).multiplyScalar(1.4),
        transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
      });
      const w = new THREE.Sprite(wm);
      w.position.set(0, 0, 0.3);
      w.userData.offset = i / 3;
      waves.push(w);
      scene.add(w);
    }
  }

  const shaderPlane = buildShaderLayer(THREE, entry);
  scene.add(shaderPlane);
  entry.shaderMat = shaderPlane.material;

  entry.scene = scene;
  entry.camera = camera;
  entry.elements = elements;
  entry.bolt = bolt;
  entry.flash = flash;
  entry.flames = flames;
  entry.waves = waves;
}

function regenBolt(entry: FxEntry) {
  const pts: Array<[number, number]> = [];
  let x = (Math.random() * 2 - 1) * 0.65;
  for (let i = 0; i < 11; i++) {
    const y = 1.85 - (i / 10) * 3.4;
    x += (Math.random() * 2 - 1) * 0.42;
    pts.push([x, y]);
  }
  entry.bolt.children.forEach((line: any) => {
    const attr = line.geometry.getAttribute('position');
    pts.forEach(([px, py], i) => attr.setXYZ(i, px, py, 0.8));
    attr.needsUpdate = true;
  });
}

function stepEntry(entry: FxEntry, t: number, dt: number) {
  const theme = FX_THEME[entry.fx];
  const om = 0.55 + 0.45 * (entry.intensityMul ?? 1); // 列表淡化、全螢幕完整
  if (entry.shaderMat) entry.shaderMat.uniforms.uTime.value += dt;
  const density = (entry.intensityMul ?? 1) >= 1 ? 1 : 0.42; // 列表只留四成元素
  entry.elements?.forEach((el) => {
    const s = el.sprite;
    s.visible = (el.seed ?? 0) < density;
    if (!s.visible) return;
    s.material.rotation += el.spin * dt;
    if (el.twinkle) {
      const tw = 0.55 + 0.45 * Math.sin(t * el.twinkle + el.phase * 3);
      s.material.opacity = (0.35 + 0.65 * tw) * om;
      const sc = el.baseScale * (0.82 + 0.3 * tw);
      s.scale.set(sc, sc, 1);
    }
    if (el.kind === 'drift' && theme.motion === 'rain') {
      // 下雨：細長雨絲快速落下、微微斜
      let y = s.position.y - el.speed * 2.1 * dt;
      if (y < -1.9) { y = 1.9; s.position.x = (el.baseX ?? 0) + (Math.random() * 0.3 - 0.15); }
      s.position.set(s.position.x - el.speed * 0.22 * dt, y, 0.55);
      s.material.rotation = -Math.atan2(0.22, 2.1); // 雨絲斜度 = 落下方向
      s.scale.set(el.baseScale * 0.55, el.baseScale * 1.7, 1);
      s.material.opacity = 0.8 * om;
    } else if (el.kind === 'drift' && theme.motion === 'splash') {
      // 水花：從卡片底部濺起、拋物線落回
      const cycle = (t * el.speed * 0.85 + el.phase) % 1;
      const arc = Math.sin(Math.PI * cycle);
      s.position.set((el.baseX ?? 0) + Math.sin(el.phase * 7) * cycle * 0.22,
        -1.6 + arc * (el.splashH ?? 0.6), 0.55);
      const sc = el.baseScale * (0.65 + 0.55 * cycle);
      s.scale.set(sc, sc * 1.25, 1);
      s.material.opacity = arc * 0.95 * om;
    } else if (el.kind === 'drift') {
      let y = s.position.y + theme.dir * el.speed * dt;
      if (y > 1.85) y = -1.85;
      if (y < -1.85) y = 1.85;
      const x = s.position.x + Math.sin(t * 1.7 + el.phase) * el.sway * dt;
      s.position.set(x > 1.12 ? -1.12 : x < -1.12 ? 1.12 : x, y, s.position.z);
      const dz = Math.sin(t * 0.45 + el.phase * 2.3); // 前後推移
      if (!el.twinkle) {
        const sc = el.baseScale * (0.78 + 0.38 * dz);
        s.scale.set(sc, sc, 1);
        s.material.opacity = (0.62 + 0.38 * (dz * 0.5 + 0.5)) * om;
      }
    } else {
      el.angle += el.orbitSpeed * dt;
      const a = el.angle;
      const depth = Math.sin(a); // >0 卡片前方、<0 繞到卡片後面
      const x = Math.cos(a) * 1.08;
      const y = depth * 1.58;
      s.position.set(x, y, 0.45 + depth * 0.45);
      const sc = el.baseScale * (0.58 + 0.58 * (depth * 0.5 + 0.5));
      if (!el.twinkle) s.scale.set(sc, sc, 1);
      // 後半圈被卡面遮擋：進入卡片輪廓內就淡出，繞出邊緣再出現
      let occ = 1;
      if (depth < 0) {
        const dx = Math.max(Math.abs(x) - 1.07, 0);
        const dy = Math.max(Math.abs(y) - 1.52, 0);
        occ = Math.min(1, Math.hypot(dx, dy) / 0.22);
      }
      s.material.opacity = (0.4 + 0.6 * (depth * 0.5 + 0.5)) * occ * om;
    }
  });

  entry.waves?.forEach((w: any) => {
    w.visible = density >= 1;
    const phase = (t * 0.42 + w.userData.offset) % 1;
    const sc = 1.5 + phase * 2.7;
    w.scale.set(sc, sc * 1.32, 1);
    w.material.opacity = (1 - phase) * 0.6 * om;
  });

  entry.flames?.forEach((f: any) => {
    const ph = f.userData.phase;
    const flick = 0.75 + Math.sin(t * 9 + ph) * 0.22 + Math.sin(t * 17.3 + ph * 2.1) * 0.14;
    f.scale.set(0.55 * (0.9 + flick * 0.2), 1.5 * flick, 1);
    f.position.y = -1.85 + 0.75 * flick;
    f.material.opacity = 0.65 + flick * 0.35;
  });

  if (entry.bolt) {
    if (t > entry.nextBolt) {
      regenBolt(entry);
      entry.bolt.visible = true;
      entry.boltUntil = t + 0.24;
      entry.nextBolt = t + 1.1 + Math.random() * 1.7;
      if (entry.flash) entry.flash.material.opacity = 0.85;
    } else if (t > entry.boltUntil) {
      entry.bolt.visible = false;
      if (entry.flash) entry.flash.material.opacity = 0;
    } else if (entry.flash) {
      entry.flash.material.opacity *= 0.72;
    }
  }
}

function fxLoop(now: number) {
  rafId = null;
  let anyPreview = false;
  fxEntries.forEach((e) => { if (e.visible && (e.intensityMul ?? 1) >= 1) anyPreview = true; });
  if (now - lastFrame < (anyPreview ? 33 : 42)) {
    rafId = requestAnimationFrame(fxLoop);
    return;
  }
  const dt = Math.min(0.05, (now - lastFrame) / 1000 || 0.033);
  lastFrame = now;
  const t = now / 1000;
  let anyVisible = false;
  fxEntries.forEach((entry) => {
    if (!entry.visible || !entry.scene) return;
    anyVisible = true;
    stepEntry(entry, t, dt);
    renderer.render(entry.scene, entry.camera);
    entry.ctx.clearRect(0, 0, entry.canvas.width, entry.canvas.height);
    entry.ctx.drawImage(renderer.domElement, 0, 0, entry.canvas.width, entry.canvas.height);
  });
  if (anyVisible) rafId = requestAnimationFrame(fxLoop);
}

function kickLoop() {
  if (rafId == null && renderer) rafId = requestAnimationFrame(fxLoop);
}

async function ensureThree() {
  if (threeMod || webglFailed) return;
  try {
    threeMod = await import('three');
    renderer = new threeMod.WebGLRenderer({ alpha: true, antialias: false, preserveDrawingBuffer: true });
    renderer.setSize(380, 532);
    renderer.setClearColor(0x000000, 0);
    spriteTex = makeSprite(threeMod);
    makeShapeTextures(threeMod);
    fxEntries.forEach((e) => { if (!e.scene) buildScene(threeMod, e); });
    kickLoop();
  } catch {
    webglFailed = true;
    failListeners.forEach((fn) => fn());
  }
}

function CardFxCanvas({ card, intensityMul = 1 }: { card: RacingCard; intensityMul?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(webglFailed);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) { setFailed(true); return; }
    const entry: FxEntry = {
      canvas, ctx, fx: card.fx, color: FX_COLOR[card.fx],
      visible: false, nextBolt: 0, boltUntil: 0, intensityMul,
    };
    fxEntries.add(entry);
    const onFail = () => setFailed(true);
    failListeners.add(onFail);
    const io = new IntersectionObserver(
      (es) => { entry.visible = es[0].isIntersecting; if (entry.visible) kickLoop(); },
      { rootMargin: '240px' },
    );
    io.observe(canvas);
    if (threeMod && !entry.scene) buildScene(threeMod, entry);
    void ensureThree();
    return () => {
      io.disconnect();
      failListeners.delete(onFail);
      fxEntries.delete(entry);
      entry.scene?.traverse((o: any) => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
    };
  }, [card.fx]);

  if (failed) {
    // CSS 退回粒子
    return (
      <div className="rc-cssfx" aria-hidden="true">
        {Array.from({ length: 30 }, (_, i) => (
          <i
            key={i}
            style={{
              left: `${(i * 41 + 13) % 94}%`,
              width: `${8 + (i % 4) * 3}px`,
              height: `${8 + (i % 4) * 3}px`,
              animationDelay: `${-((i * 37) % 30) / 10}s`,
              animationDuration: `${2.2 + (i % 5) * 0.45}s`,
              background: FX_COLOR[card.fx],
              color: FX_COLOR[card.fx],
            }}
          />
        ))}
      </div>
    );
  }
  return <canvas ref={ref} className="rc-fxcanvas" width={380} height={532} aria-hidden="true" />;
}


/* ============================================================
   手機陀螺儀傾斜：DeviceOrientationEvent beta/gamma 驅動卡片
   3D 傾斜與閃膜光澤（手機沒有 hover）。Android 進分頁預設
   開啟（不需授權）；iOS 需手勢授權 requestPermission，進
   分頁跳遊戲風彈窗詢問，選擇記在 localStorage 不重複跳。
   啟用時第一筆姿態為校正中心，角度 clamp + lerp 平滑；
   pointer hover/拖曳中的卡片跳過不覆寫；
   prefers-reduced-motion 不啟用。
   ============================================================ */

const GYRO_PREF_KEY = 'eateatgood-gyro-pref'; // 'granted' | 'declined'

const gyroCards = new Set<HTMLElement>();
let gyroTarget = { rx: 0, ry: 0, px: 50, py: 50 };
let gyroCurrent = { rx: 0, ry: 0, px: 50, py: 50 };
let gyroBase: { beta: number; gamma: number } | null = null;
let gyroRaf: number | null = null;
let gyroListening = false;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function onDeviceOrientation(e: DeviceOrientationEvent) {
  if (e.beta == null || e.gamma == null) return;
  if (!gyroBase) gyroBase = { beta: e.beta, gamma: e.gamma };
  let dBeta = e.beta - gyroBase.beta;
  let dGamma = e.gamma - gyroBase.gamma;
  // 橫向持機時交換軸向
  const angle = (window.screen?.orientation?.angle ?? 0) % 360;
  if (angle === 90) { const t = dBeta; dBeta = -dGamma; dGamma = t; }
  else if (angle === 270 || angle === -90) { const t = dBeta; dBeta = dGamma; dGamma = -t; }
  // 小死區避免手持微抖；clamp 放寬、係數加大，傾斜與閃膜移動更明顯
  if (Math.abs(dBeta) < 0.8) dBeta = 0;
  if (Math.abs(dGamma) < 0.8) dGamma = 0;
  dBeta = clamp(dBeta, -32, 32);
  dGamma = clamp(dGamma, -32, 32);
  gyroTarget = {
    rx: -dBeta * 0.75, // 最大約 ±24°
    ry: dGamma * 0.75,
    px: clamp(50 + dGamma * 2.4, 0, 100),
    py: clamp(50 + dBeta * 2.4, 0, 100),
  };
}

function gyroLoop() {
  gyroRaf = requestAnimationFrame(gyroLoop);
  const k = 0.16; // lerp 平滑兼靈敏，避免抖動又不拖尾
  gyroCurrent = {
    rx: gyroCurrent.rx + (gyroTarget.rx - gyroCurrent.rx) * k,
    ry: gyroCurrent.ry + (gyroTarget.ry - gyroCurrent.ry) * k,
    px: gyroCurrent.px + (gyroTarget.px - gyroCurrent.px) * k,
    py: gyroCurrent.py + (gyroTarget.py - gyroCurrent.py) * k,
  };
  gyroCards.forEach((el) => {
    if (el.dataset.pointerActive === '1') return; // hover/拖曳優先
    el.style.setProperty('--px', gyroCurrent.px.toFixed(1));
    el.style.setProperty('--py', gyroCurrent.py.toFixed(1));
    el.style.setProperty('--rx', gyroCurrent.rx.toFixed(2) + 'deg');
    el.style.setProperty('--ry', gyroCurrent.ry.toFixed(2) + 'deg');
    el.style.setProperty('--o', '0'); // 陀螺儀時不顯示高光點
  });
}

function startGyro() {
  if (gyroListening) return;
  gyroBase = null; // 以啟用時姿態校正
  gyroTarget = { rx: 0, ry: 0, px: 50, py: 50 };
  gyroCurrent = { rx: 0, ry: 0, px: 50, py: 50 };
  window.addEventListener('deviceorientation', onDeviceOrientation);
  gyroListening = true;
  if (gyroRaf == null) gyroRaf = requestAnimationFrame(gyroLoop);
}

/* 以目前持機姿態重新校正中立點，卡片回到平的 */
function resetGyro() {
  gyroBase = null;
  gyroTarget = { rx: 0, ry: 0, px: 50, py: 50 };
}

function stopGyro() {
  window.removeEventListener('deviceorientation', onDeviceOrientation);
  gyroListening = false;
  gyroBase = null;
  if (gyroRaf != null) cancelAnimationFrame(gyroRaf);
  gyroRaf = null;
  gyroCards.forEach((el) => {
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--o', '0');
  });
}

type GyroState = 'idle' | 'on' | 'denied' | 'unsupported';

function useGyroTilt() {
  const [state, setState] = useState<GyroState>('idle');
  const [showPrompt, setShowPrompt] = useState(false);
  const supported =
    typeof window !== 'undefined' &&
    'DeviceOrientationEvent' in window &&
    window.matchMedia('(pointer: coarse)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // iOS Safari 才有 requestPermission；Android 不需授權
  const needsPermission =
    supported &&
    typeof (window.DeviceOrientationEvent as any)?.requestPermission === 'function';

  const remember = (pref: 'granted' | 'declined') => {
    try { localStorage.setItem(GYRO_PREF_KEY, pref); } catch { /* 隱私模式忽略 */ }
  };
  const remembered = (): string | null => {
    try { return localStorage.getItem(GYRO_PREF_KEY); } catch { return null; }
  };

  // 進賽馬分頁：Android 預設開啟；iOS 依記住的選擇決定直接開或跳彈窗
  useEffect(() => {
    if (!supported) return () => stopGyro();
    if (!needsPermission) {
      startGyro();
      setState('on');
    } else if (remembered() === 'granted') {
      startGyro(); // 之前同意過，不再跳彈窗
      setState('on');
    } else if (remembered() !== 'declined') {
      setShowPrompt(true); // 第一次進來才詢問
    }
    return () => stopGyro(); // 離開分頁移除監聽
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const enable = async (): Promise<boolean> => {
    try {
      const DOE = window.DeviceOrientationEvent as any;
      if (typeof DOE?.requestPermission === 'function') {
        const res = await DOE.requestPermission(); // iOS Safari 手勢授權
        if (res !== 'granted') { remember('declined'); setState('denied'); return false; }
        remember('granted');
      }
      startGyro();
      setState('on');
      return true;
    } catch {
      setState('denied'); // 靜默退回觸控拖曳
      return false;
    }
  };

  const acceptPrompt = async () => {
    setShowPrompt(false);
    await enable();
  };

  const declinePrompt = () => {
    remember('declined'); // 不再跳彈窗，只留按鈕手動開
    setShowPrompt(false);
  };

  const toggle = async () => {
    if (state === 'on') { stopGyro(); setState('idle'); return; }
    await enable();
  };

  const reset = async () => {
    if (state !== 'on') { await enable(); return; }
    resetGyro();
  };
  return { state, supported, toggle, reset, showPrompt, acceptPrompt, declinePrompt };
}

/* ================= 卡片 ================= */

function stars(place: number | null): string {
  if (place == null) return '☆☆☆☆☆';
  const s = place >= 70 ? 5 : place >= 55 ? 4.5 : place >= 45 ? 4 : place >= 35 ? 3.5 : 3;
  const f = Math.floor(s);
  return '★'.repeat(f) + (s > f ? '☆' : '') + '☆'.repeat(5 - Math.ceil(s));
}

function RacingCardView({ card, onSelect, preview = false }: { card: RacingCard; onSelect?: (card: RacingCard, rect: DOMRect) => void; preview?: boolean }) {
  const wrapRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    gyroCards.add(el);
    return () => { gyroCards.delete(el); };
  }, []);
  const power = cardPower(card);
  const color = FX_COLOR[card.fx];

  const onPointer = (e: React.PointerEvent) => {
    const el = wrapRef.current;
    if (!el || gyroListening || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.dataset.pointerActive = '1';
    const r = el.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * 100;
    const py = ((e.clientY - r.top) / r.height) * 100;
    el.style.setProperty('--px', px.toFixed(1));
    el.style.setProperty('--py', py.toFixed(1));
    el.style.setProperty('--rx', ((50 - py) / 3.6).toFixed(2) + 'deg');
    el.style.setProperty('--ry', ((px - 50) / 3.6).toFixed(2) + 'deg');
    el.style.setProperty('--o', '1');
  };
  const onLeave = () => {
    const el = wrapRef.current;
    if (!el) return;
    delete el.dataset.pointerActive;
    if (gyroListening) return; // 陀螺儀接手，不歸零
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--o', '0');
  };

  return (
    <article
      ref={wrapRef}
      className={`rc-card rc-${card.rarity.toLowerCase()}`}
      onPointerMove={onPointer}
      onPointerLeave={onLeave}
      onClick={onSelect ? () => { const r = wrapRef.current?.getBoundingClientRect(); if (r) onSelect(card, r); } : undefined}
      onKeyDown={onSelect ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const r = wrapRef.current?.getBoundingClientRect(); if (r) onSelect(card, r); } } : undefined}
      role={onSelect ? 'button' : undefined}
      tabIndex={onSelect ? 0 : undefined}
      style={onSelect ? { ['--fxc' as any]: color, cursor: 'pointer' } : { ['--fxc' as any]: color }}
      aria-label={`${card.name} ${card.rarity} ${FX_LABEL[card.fx]}屬性卡${onSelect ? '，點擊全螢幕預覽' : ''}`}
    >
      <div className="rc-tilt">
        <img className="rc-art" src={card.img} alt={`${card.name} 角色插圖`} loading="lazy" />
        <div className="rc-shade" aria-hidden="true" />
        <CardFxCanvas card={card} intensityMul={preview ? 1 : 0.55} />
        {preview && <img className="rc-popart" src={card.img} alt="" aria-hidden="true" draggable={false} />}
        <div className="rc-holo" aria-hidden="true" />
        <div className="rc-frame" aria-hidden="true" />
        <div className="rc-top">
          <div className="rc-topleft">
            <div className="rc-bp">
              <small>BP</small>
              <b>{power ?? '—'}</b>
            </div>
            <div className="rc-action">{card.action}</div>
          </div>
          <div className="rc-badges">
            <span className="rc-rarity">{card.rarity}</span>
            <span className="rc-stars">{stars(card.place)}</span>
            <span className="rc-fxchip">{FX_LABEL[card.fx]}</span>
          </div>
        </div>
        <div className="rc-bottom">
        <div className="rc-name"><h4>{card.name}</h4></div>
        <div className="rc-box">
          {card.jockey && <div className="rc-jockey">搭配騎手 <b>{card.jockey}</b></div>}
          {card.win == null ? (
            <p className="rc-meta">勝率／複勝率：尚未確認</p>
          ) : (
            <div className="rc-stats">
              <div className="rc-statrow"><span>勝率</span><div className="rc-bar"><i style={{ width: `${card.win}%` }} /></div><b>{card.win.toFixed(1)}%</b></div>
              <div className="rc-statrow"><span>複勝率</span><div className="rc-bar"><i style={{ width: `${card.place}%` }} /></div><b>{card.place!.toFixed(1)}%</b></div>
            </div>
          )}
          <div className="rc-skill"><b>技能</b> {card.skill}</div>
          <div className="rc-no">{card.id}</div>
        </div>
        </div>
      </div>
    </article>
  );
}


/* 點擊卡片：從列表位置旋轉放大成全螢幕預覽（FLIP + rotateY），
   點背景／Esc／關閉鈕旋轉縮回原位。Portal 到 body 避開分頁
   進場動畫 transform 讓 fixed 定位跑掉的問題。 */
function CardPreview({ card, fromRect, onClose }: {
  card: RacingCard;
  fromRect: DOMRect;
  onClose: () => void;
}) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const fromTransformRef = useRef('');
  const closingRef = useRef(false);

  /* FLIP：掛載當幀（paint 前）先把預覽卡放到原卡位置、縮到原卡
     大小並轉一整圈，下一幀才啟用 transition 旋轉放大到中央，
     看起來就是原卡飛出來旋轉展開，而不是淡入。 */
  useLayoutEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const el = wrapRef.current;
    const overlay = overlayRef.current;
    let raf = 0;
    if (el && overlay) {
      const r = el.getBoundingClientRect();
      const dx = fromRect.left + fromRect.width / 2 - (r.left + r.width / 2);
      const dy = fromRect.top + fromRect.height / 2 - (r.top + r.height / 2);
      const s = fromRect.width / r.width;
      fromTransformRef.current = `translate(${dx}px, ${dy}px) scale(${s}) rotateY(360deg)`;
      el.style.transition = 'none';
      el.style.transform = fromTransformRef.current;
      overlay.style.opacity = '0';
      void el.offsetWidth; // 強制 reflow，確保起始狀態先成立
      raf = requestAnimationFrame(() => {
        el.style.transition = 'transform 0.78s cubic-bezier(0.22, 1, 0.36, 1)';
        el.style.transform = 'none';
        overlay.style.opacity = '1';
      });
    }
    return () => {
      document.body.style.overflow = prevOverflow;
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = () => {
    if (closingRef.current) return;
    closingRef.current = true;
    const el = wrapRef.current;
    const overlay = overlayRef.current;
    if (el) {
      el.style.transition = 'transform 0.68s cubic-bezier(0.55, 0, 0.55, 0.2)';
      el.style.transform = fromTransformRef.current;
    }
    window.setTimeout(onClose, 700);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return createPortal(
    <div
      ref={overlayRef}
      className="rc-preview-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`${card.name} 全螢幕預覽`}
      onClick={close}
    >
      <div ref={wrapRef} className="rc-preview-card">
        <div className="rc-preview-face rc-preview-front">
          <RacingCardView card={card} preview />
        </div>
        <div className="rc-preview-face rc-preview-back" aria-hidden="true">
          <div className="rc-cardback">
            <p className="rc-cardback-brand">FAKER TRAVEL</p>
            <p className="rc-cardback-emblem">✦</p>
            <p className="rc-cardback-sub">KOKURA RACING · 2027</p>
          </div>
        </div>
      </div>
      <button type="button" className="rc-btn rc-preview-close" onClick={close} aria-label="關閉預覽">
        ✕ 關閉
      </button>
      <p className="rc-preview-hint">點擊關閉</p>
    </div>,
    document.body,
  );
}

/* ================= 區塊 ================= */

type Filter = 'all' | 'horse' | 'jockey' | 'ssr';
type SortKey = 'power' | 'place' | 'win';

const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: 'all', label: '全部' },
  { id: 'horse', label: '馬匹' },
  { id: 'jockey', label: '騎手' },
  { id: 'ssr', label: '只看 SSR' },
];
const SORTS: Array<{ id: SortKey; label: string }> = [
  { id: 'power', label: 'BP 戰力' },
  { id: 'place', label: '複勝率' },
  { id: 'win', label: '勝率' },
];

export function RacingCardsSection() {
  const gyro = useGyroTilt();
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<SortKey>('power');
  const [preview, setPreview] = useState<{ card: RacingCard; rect: DOMRect } | null>(null);

  const drawRandom = () => {
    const horses = RACING_CARDS.filter((c) => c.kind === 'horse');
    const card = horses[Math.floor(Math.random() * horses.length)];
    const w = Math.min(300, window.innerWidth * 0.68);
    const rect = new DOMRect(
      window.innerWidth / 2 - w / 2,
      window.innerHeight / 2 - (w * 1.4) / 2,
      w,
      w * 1.4,
    );
    setPreview({ card, rect });
  };

  const cards = useMemo(() => {
    const list = RACING_CARDS.filter((c) =>
      filter === 'all' ? true : filter === 'ssr' ? c.rarity === 'SSR' : c.kind === filter,
    );
    const val = (c: RacingCard) =>
      sort === 'power' ? cardPower(c) ?? -1 : sort === 'place' ? c.place ?? -1 : c.win ?? -1;
    return [...list].sort((a, b) => val(b) - val(a));
  }, [filter, sort]);

  return (
    <div className="mt-8 md:mt-10">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <div>
          <p className="text-sm md:text-xs font-mono tracking-[0.12em] text-[#C9C2B4] mb-1">
            2027/02/27 · 小倉賽馬場
          </p>
          <h3 className="font-serif text-[1.4rem] sm:text-2xl font-semibold text-[#F2EEE6]">
            小倉賽馬攻略卡片
          </h3>
          <p className="text-[15px] md:text-xs text-[#9A9384] mt-1">
            2026 海洋錦標與小倉冬季重賞主角；當天出馬表比賽前幾天才公布，先認識角色怎麼打。
          </p>
        </div>
      </div>

      <div className="rc-analysis">
        <p className="rc-analysis-head">菠蘿簡評 · 誰更有力</p>
        <p>
          小倉直線只有 293m，逃げ・先行最吃香。<b>◎ フリッカージャブ</b>先行＋勝率 53.8%，北九州記念就在小倉贏的；
          <b>○ ピューロマジック</b>逃げ馬 G1 冠軍，搶到領先很難追。
          <b>▲ ルガル</b>先行穩定、複勝率 59%；<b>△ レイピア</b>複勝率 75% 進前三最保險，但差し要提早發動。
          ケイアイセナ也是逃げ，小倉大賞典只輸一個馬頭，別漏看。
        </p>
      </div>

      <div className="rc-controls" role="group" aria-label="卡片篩選">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            className={`rc-btn${filter === f.id ? ' rc-btn-on' : ''}`}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
        {gyro.supported && (
          <>
            <span className="rc-controls-sep" aria-hidden="true" />
            <button
              type="button"
              aria-pressed={gyro.state === 'on'}
              className={`rc-btn rc-btn-gyro${gyro.state === 'on' ? ' rc-btn-on' : ''}`}
              onClick={() => void gyro.toggle()}
            >
              {gyro.state === 'on' ? '陀螺儀開啟中・點按關閉' : gyro.state === 'denied' ? '陀螺儀未授權・點按重試' : '開啟陀螺儀'}
            </button>
          </>
        )}
        <span className="rc-controls-sep" aria-hidden="true" />
        {SORTS.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={sort === s.id}
            className={`rc-btn rc-btn-sort${sort === s.id ? ' rc-btn-on' : ''}`}
            onClick={() => setSort(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>

      {createPortal(
        <button type="button" className="rc-draw" onClick={drawRandom} aria-label="隨機抽馬">
          ✦ 隨機抽馬
        </button>,
        document.body,
      )}

      {gyro.supported &&
        createPortal(
          <div className="rc-gyro-bar">
            <button
              type="button"
              className="rc-gyro-reset"
              onClick={() => void gyro.reset()}
              aria-label="重置陀螺儀"
            >
              ⟳ 重置陀螺儀
            </button>
            <button
              type="button"
              className={`rc-gyro-reset rc-gyro-toggle${gyro.state === 'on' ? ' rc-gyro-on' : ''}`}
              onClick={() => void gyro.toggle()}
              aria-label="陀螺儀開關"
              aria-pressed={gyro.state === 'on'}
            >
              陀螺儀 {gyro.state === 'on' ? '開' : '關'}
            </button>
          </div>,
          document.body,
        )}

      {/* Portal to <body>: the section's entrance animation keeps a
          transform (fill both), which would make this fixed overlay
          position against the tall section instead of the viewport,
          pushing the modal below the fold. */}
      {gyro.showPrompt &&
        createPortal(
          <div className="rc-gyro-overlay" role="dialog" aria-modal="true" aria-labelledby="rc-gyro-title">
            <div className="rc-gyro-modal">
              <p className="rc-gyro-quest">SIDE QUEST · 陀螺儀</p>
              <h4 id="rc-gyro-title">開啟陀螺儀？</h4>
              <p className="rc-gyro-desc">
                傾斜手機就能讓賽馬卡跟著轉、閃膜光澤跟著跑。開啟後系統會再詢問一次授權。
              </p>
              <div className="rc-gyro-actions">
                <button type="button" className="rc-btn rc-btn-on" onClick={() => void gyro.acceptPrompt()}>
                  開啟
                </button>
                <button type="button" className="rc-btn" onClick={gyro.declinePrompt}>
                  不用
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      <div className={`rc-grid${gyro.state === 'on' ? ' rc-gyro-on' : ''}`}>
        {cards.map((c) => (
          <RacingCardView key={c.id} card={c} onSelect={(card, rect) => setPreview({ card, rect })} />
        ))}
      </div>

      {preview && (
        <CardPreview card={preview.card} fromRect={preview.rect} onClose={() => setPreview(null)} />
      )}
    </div>
  );
}
