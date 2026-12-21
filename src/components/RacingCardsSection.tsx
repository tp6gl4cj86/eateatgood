import { useEffect, useMemo, useRef, useState } from 'react';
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

interface FxEntry {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  fx: RacingFx;
  color: string;
  visible: boolean;
  scene?: any;
  camera?: any;
  points?: any;
  orbit?: any;
  bolt?: any;
  glow?: any;
  flash?: any;
  embers?: any;
  emberParams?: Float32Array;
  flames?: any[];
  params?: Float32Array;
  orbitParams?: Float32Array;
  nextBolt: number;
  boltUntil: number;
}

const fxEntries = new Set<FxEntry>();
let threeMod: any = null;
let renderer: any = null;
let spriteTex: any = null;
let rafId: number | null = null;
let lastFrame = 0;
let webglFailed = false;
const failListeners = new Set<() => void>();

const RISE_FX: RacingFx[] = ['fire', 'light', 'water', 'poison', 'dark', 'psychic'];
const FALL_FX: RacingFx[] = ['ice', 'grass', 'rock', 'flying'];
// 每種屬性的粒子速度個性（火最快、冰雪緩降、飛行疾馳）
const FX_SPEED: Partial<Record<RacingFx, number>> = {
  fire: 2.1, bolt: 0.7, ice: 0.6, grass: 0.7, rock: 0.85, water: 1.3,
  psychic: 1.2, dragon: 1.1, light: 1.0, dark: 0.85, poison: 1.1,
  flying: 1.45, steel: 0.9,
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

function buildScene(THREE: any, entry: FxEntry) {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1.35, 1.35, 1.85, -1.85, 0.1, 10);
  camera.position.z = 5;
  const color = new THREE.Color(entry.color).lerp(new THREE.Color(0xffffff), 0.28).multiplyScalar(1.7);

  // 卡面內粒子：每張卡都要有明顯存在感，不只火/電專屬層
  const N = entry.fx === 'fire' ? 320 : entry.fx === 'bolt' ? 260 : 330;
  const pos = new Float32Array(N * 3);
  const params = new Float32Array(N * 4); // speed, driftPhase, sizeSeed, sway
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() * 2 - 1) * 1.15;
    pos[i * 3 + 1] = (Math.random() * 2 - 1) * 1.65;
    pos[i * 3 + 2] = Math.random() * 0.6;
    params[i * 4] = 0.25 + Math.random() * 0.75;
    params[i * 4 + 1] = Math.random() * Math.PI * 2;
    params[i * 4 + 2] = Math.random();
    params[i * 4 + 3] = 0.05 + Math.random() * 0.16;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color, size: entry.fx === 'dark' ? 0.72 : 0.56, map: spriteTex,
    transparent: true, opacity: entry.fx === 'dark' ? 0.85 : 1,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
  });
  const points = new THREE.Points(geo, mat);
  scene.add(points);

  // 環繞卡片的軌道粒子（前景大顆、背面被卡面遮擋的景深感由 z 與透明度營造）
  const M = 88;
  const opos = new Float32Array(M * 3);
  const oparams = new Float32Array(M * 3); // angle, speed, radiusJitter
  for (let i = 0; i < M; i++) {
    oparams[i * 3] = (i / M) * Math.PI * 2 + Math.random() * 0.3;
    oparams[i * 3 + 1] = 0.25 + Math.random() * 0.45;
    oparams[i * 3 + 2] = 0.92 + Math.random() * 0.22;
  }
  const ogeo = new THREE.BufferGeometry();
  ogeo.setAttribute('position', new THREE.BufferAttribute(opos, 3));
  const omat = new THREE.PointsMaterial({
    color, size: 0.68, map: spriteTex, transparent: true, opacity: 1,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
  });
  const orbit = new THREE.Points(ogeo, omat);
  scene.add(orbit);

  // 底部屬性光暈（火屬性最強、脈動；其他屬性淡淡襯底）
  const glowMat = new THREE.SpriteMaterial({
    color: entry.fx === 'fire' ? new THREE.Color(0xff5a1f).multiplyScalar(1.8) : color,
    map: spriteTex, transparent: true,
    opacity: entry.fx === 'fire' ? 0.95 : 0.9,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const glow = new THREE.Sprite(glowMat);
  glow.position.set(0, -1.55, 0.2);
  glow.scale.set(2.55, 1.7, 1);
  scene.add(glow);

  // 電屬性：鋸齒閃電
  let bolt: any = null;
  let flash: any = null;
  if (entry.fx === 'bolt') {
    // LineBasicMaterial 線寬固定 1px，用多條平行偏移線疊出粗電弧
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

  // 全屬性亮色粒子層（白芯＋屬性色）：每張卡都要看得見粒子在動，
  // 火屬性是白熱火星＋底部火舌，其他屬性依升/降方向飄移。
  let embers: any = null;
  let emberParams: Float32Array | undefined;
  let flames: any[] = [];
  {
    const EN = entry.fx === 'fire' ? 260 : 290;
    const epos = new Float32Array(EN * 3);
    const ecol = new Float32Array(EN * 3);
    emberParams = new Float32Array(EN * 3); // speed, phase, sway
    const base = new THREE.Color(entry.color);
    const palette = entry.fx === 'fire'
      ? [0xffffff, 0xffe9a3, 0xffc93d, 0xff7a2f, 0xff3d00].map(
          (h) => new THREE.Color(h).multiplyScalar(2.2),
        )
      : [
          new THREE.Color(0xffffff).multiplyScalar(2.6),
          base.clone().lerp(new THREE.Color(0xffffff), 0.45).multiplyScalar(2.8),
          base.clone().multiplyScalar(2.6),
          base.clone().lerp(new THREE.Color(0xffffff), 0.2).multiplyScalar(2.2),
        ];
    for (let i = 0; i < EN; i++) {
      epos[i * 3] = (Math.random() * 2 - 1) * 1.05;
      epos[i * 3 + 1] = -1.7 + Math.random() * 3.3;
      epos[i * 3 + 2] = 0.7;
      const c = palette[Math.floor(Math.random() * palette.length)];
      ecol[i * 3] = c.r; ecol[i * 3 + 1] = c.g; ecol[i * 3 + 2] = c.b;
      emberParams[i * 3] = 0.55 + Math.random() * 1.15;
      emberParams[i * 3 + 1] = Math.random() * Math.PI * 2;
      emberParams[i * 3 + 2] = 0.1 + Math.random() * 0.3;
    }
    const egeo = new THREE.BufferGeometry();
    egeo.setAttribute('position', new THREE.BufferAttribute(epos, 3));
    egeo.setAttribute('color', new THREE.BufferAttribute(ecol, 3));
    embers = new THREE.Points(egeo, new THREE.PointsMaterial({
      size: 0.54, map: spriteTex, vertexColors: true, transparent: true, opacity: 1,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
    }));
    scene.add(embers);
  }
  if (entry.fx === 'fire') {
    // 底部一排火舌：拉長的橙黃光暈上下竄動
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

  entry.scene = scene;
  entry.camera = camera;
  entry.points = points;
  entry.orbit = orbit;
  entry.bolt = bolt;
  entry.glow = glow;
  entry.flash = flash;
  entry.embers = embers;
  entry.emberParams = emberParams;
  entry.flames = flames;
  entry.params = params;
  entry.orbitParams = oparams;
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
  const pos = entry.points.geometry.getAttribute('position');
  const params = entry.params!;
  const dir = RISE_FX.includes(entry.fx) ? 1 : FALL_FX.includes(entry.fx) ? -1 : 0.18;
  const speedMul = FX_SPEED[entry.fx] ?? 1;
  for (let i = 0; i < pos.count; i++) {
    let y = pos.getY(i) + dir * params[i * 4] * speedMul * dt;
    if (y > 1.75) y = -1.75;
    if (y < -1.75) y = 1.75;
    const x = pos.getX(i) + Math.sin(t * 1.6 + params[i * 4 + 1]) * params[i * 4 + 3] * dt;
    pos.setXY(i, x > 1.3 ? -1.3 : x < -1.3 ? 1.3 : x, y);
  }
  pos.needsUpdate = true;

  const opos = entry.orbit.geometry.getAttribute('position');
  const op = entry.orbitParams!;
  for (let i = 0; i < opos.count; i++) {
    op[i * 3] += op[i * 3 + 1] * dt;
    const a = op[i * 3];
    const r = op[i * 3 + 2];
    opos.setXYZ(i, Math.cos(a) * 1.06 * r, Math.sin(a) * 1.48 * r, Math.sin(a) * 0.9);
  }
  opos.needsUpdate = true;

  if (entry.glow) {
    const pulse = 0.82 + Math.sin(t * (entry.fx === 'fire' ? 7 : 2.4)) * 0.18
      + Math.sin(t * 13.7) * (entry.fx === 'fire' ? 0.1 : 0.03);
    entry.glow.material.opacity = (entry.fx === 'fire' ? 0.95 : 0.9) * pulse;
    const gs = entry.fx === 'fire' ? 1 + Math.sin(t * 5.3) * 0.13 : 1;
    entry.glow.scale.set(2.55 * gs, 1.7 * gs, 1);
  }
  if (entry.embers && entry.emberParams) {
    const ep = entry.embers.geometry.getAttribute('position');
    const prm = entry.emberParams;
    const edir = FALL_FX.includes(entry.fx) ? -1 : 1;
    for (let i = 0; i < ep.count; i++) {
      let y = ep.getY(i) + edir * prm[i * 3] * (entry.fx === 'fire' ? 1 : FX_SPEED[entry.fx] ?? 1) * dt;
      if (y > 1.75) y = -1.75;
      if (y < -1.75) y = 1.75;
      const x = ep.getX(i) + Math.sin(t * 3.2 + prm[i * 3 + 1]) * prm[i * 3 + 2] * dt;
      ep.setXY(i, x > 1.25 ? -1.25 : x < -1.25 ? 1.25 : x, y);
    }
    ep.needsUpdate = true;
    entry.flames?.forEach((f: any) => {
      const ph = f.userData.phase;
      const flick = 0.75 + Math.sin(t * 9 + ph) * 0.22 + Math.sin(t * 17.3 + ph * 2.1) * 0.14;
      f.scale.set(0.55 * (0.9 + flick * 0.2), 1.5 * flick, 1);
      f.position.y = -1.85 + 0.75 * flick;
      f.material.opacity = 0.65 + flick * 0.35;
    });
  }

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
      entry.flash.material.opacity *= 0.72; // 白光快速衰減
    }
  }
}

function fxLoop(now: number) {
  rafId = null;
  if (now - lastFrame < 33) {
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
    fxEntries.forEach((e) => { if (!e.scene) buildScene(threeMod, e); });
    kickLoop();
  } catch {
    webglFailed = true;
    failListeners.forEach((fn) => fn());
  }
}

function CardFxCanvas({ card }: { card: RacingCard }) {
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
      visible: false, nextBolt: 0, boltUntil: 0,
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
    rx: -dBeta * 0.5, // 最大約 ±16°
    ry: dGamma * 0.5,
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
    el.style.setProperty('--o', '1');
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

  return { state, supported, toggle, showPrompt, acceptPrompt, declinePrompt };
}

/* ================= 卡片 ================= */

function stars(place: number | null): string {
  if (place == null) return '☆☆☆☆☆';
  const s = place >= 70 ? 5 : place >= 55 ? 4.5 : place >= 45 ? 4 : place >= 35 ? 3.5 : 3;
  const f = Math.floor(s);
  return '★'.repeat(f) + (s > f ? '☆' : '') + '☆'.repeat(5 - Math.ceil(s));
}

function RacingCardView({ card, onSelect }: { card: RacingCard; onSelect?: (card: RacingCard, rect: DOMRect) => void }) {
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
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.dataset.pointerActive = '1';
    const r = el.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * 100;
    const py = ((e.clientY - r.top) / r.height) * 100;
    el.style.setProperty('--px', px.toFixed(1));
    el.style.setProperty('--py', py.toFixed(1));
    el.style.setProperty('--rx', ((50 - py) / 6).toFixed(2) + 'deg');
    el.style.setProperty('--ry', ((px - 50) / 6).toFixed(2) + 'deg');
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
        <CardFxCanvas card={card} />
        <div className="rc-holo" aria-hidden="true" />
        <div className="rc-frame" aria-hidden="true" />
        <div className="rc-top">
          <div className="rc-bp">
            <small>BP</small>
            <b>{power ?? '—'}</b>
          </div>
          <div className="rc-badges">
            <span className="rc-rarity">{card.rarity}</span>
            <span className="rc-stars">{stars(card.place)}</span>
            <span className="rc-fxchip">{FX_LABEL[card.fx]}{card.rarity === 'SSR' ? '・閃卡' : ''}</span>
          </div>
        </div>
        <div className="rc-action"><small>ACTION</small> {card.action}</div>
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
  const wrapRef = useRef<HTMLDivElement>(null);
  const [fromTransform, setFromTransform] = useState('');
  const [phase, setPhase] = useState<'enter' | 'open' | 'exit'>('enter');

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prevOverflow; };
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const dx = fromRect.left + fromRect.width / 2 - (r.left + r.width / 2);
    const dy = fromRect.top + fromRect.height / 2 - (r.top + r.height / 2);
    const s = fromRect.width / r.width;
    setFromTransform(`translate(${dx}px, ${dy}px) scale(${s}) rotateY(75deg)`);
    const raf = requestAnimationFrame(() =>
      requestAnimationFrame(() => setPhase('open')),
    );
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = () => {
    setPhase('exit');
    window.setTimeout(onClose, 430);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return createPortal(
    <div
      className="rc-preview-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`${card.name} 全螢幕預覽`}
      style={{ opacity: phase === 'open' ? 1 : 0 }}
      onClick={close}
    >
      <div
        ref={wrapRef}
        className="rc-preview-card"
        style={{
          transform: phase === 'open' ? 'none' : fromTransform,
          opacity: fromTransform ? 1 : 0,
          transition: phase === 'enter' && !fromTransform
            ? 'none'
            : 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.4s ease',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <RacingCardView card={card} />
      </div>
      <button type="button" className="rc-btn rc-preview-close" onClick={close} aria-label="關閉預覽">
        ✕ 關閉
      </button>
      <p className="rc-preview-hint">點任意處關閉</p>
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
