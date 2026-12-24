import {
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
  ArrowLeft,
  Coins,
  Skull,
  Flame,
} from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { sfx } from './sfx';
import {
  ConcreteStageId,
  EnemyKind,
  MAP_OBSTACLES,
  MapObstacle,
  MetaSave,
  SPRITE_CATALOG,
  STAGES,
  SpriteId,
  UPGRADE_DEFS,
  UpgradeId,
  WAVES,
  loadMetaSave,
  saveMetaSave,
} from './types';

interface OcardRushGameProps {
  onBackToTravel?: () => void;
}

type GamePhase = 'title' | 'playing' | 'levelup' | 'paused' | 'gameover' | 'victory';

interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  radius: number;
  damage: number;
  xpValue: number;
  coinValue: number;
  elite: boolean;
  hitFlash: number;
  burnTimer: number;
  burnTick: number;
  burnDps: number;
  freezeTimer: number;
  shockTimer: number;
  stunTimer: number;
  vulnTimer: number;
  facingLeft: boolean;
  animPhase: number;
  attackTimer?: number;
  vortexTelegraph?: number;
}

interface DyingEnemy {
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  scale: number;
  facingLeft: boolean;
  elapsed: number;
  duration: number;
  poofSpawned: boolean;
  bossBlastTimer?: number;
}

interface DeathPoof {
  x: number;
  y: number;
  scale: number;
  elapsed: number;
  duration: number;
}

interface SupplyCrate {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  radius: number;
  life: number;
  pierce: number;
  hitIds: Set<number>;
  kind: 'beam' | 'line_card' | 'frost_boba' | 'enemy_orb' | 'soup_orb';
  crit?: boolean;
  age?: number;
  returning?: boolean;
  freezeDur?: number;
}

interface HotpotZone {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  tickTimer: number;
  dps: number;
}

interface LaserBeam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  life: number;
  maxLife: number;
}

interface Pickup {
  x: number;
  y: number;
  kind: 'ocoin' | 'bento' | 'chest' | 'magnet_orb';
  value: number;
  bob: number;
  magnetized?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface LightningBolt {
  points: { x: number; y: number }[];
  life: number;
  maxLife: number;
}

interface NovaRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface Afterimage {
  x: number;
  y: number;
  facingRight: boolean;
  spriteId: SpriteId;
  frame: number;
  life: number;
  maxLife: number;
}

interface HudSnapshot {
  hp: number;
  maxHp: number;
  xp: number;
  xpNext: number;
  level: number;
  elapsedSec: number;
  kills: number;
  runCoins: number;
  combo: number;
  feverTimer: number;
  waveIndex: number;
  districtName: string;
  dashRatio: number;
  bossHp: number;
  bossMaxHp: number;
  bossActive: boolean;
  weapons: Record<UpgradeId, number>;
  bannerText: string | null;
}

// 2x2 Interconnected Ocard Metropolis (4x larger than single 1920x1080 room!)
const TILE_W = 1920;
const TILE_H = 1080;
const WORLD_W = TILE_W * 2; // 3840
const WORLD_H = TILE_H * 2; // 2160
const DASH_COOLDOWN_BASE = 2.2;
const DASH_DURATION = 0.2;

const CRATE_SPOTS: [number, number][] = [
  [720, 420],
  [1450, 320],
  [2350, 560],
  [3380, 560],
  [760, 1400],
  [1520, 1520],
  [2620, 1600],
  [3160, 1600],
  [1920, 620],
  [1920, 1540],
];

const EMPTY_WEAPONS: Record<UpgradeId, number> = {
  oorder_beam: 1,
  oboss_orbit: 0,
  rewards_chain: 0,
  line_card: 0,
  remarketing_nova: 0,
  hotpot_zone: 0,
  boba_frost: 0,
  five_star_laser: 0,
  vip_magnet: 0,
};

const META_UPGRADE_CONFIG = [
  { key: 'atk' as const, name: 'POS 火力超頻', desc: '全武器基礎傷害 +12% / 級', icon: '⚔️', baseCost: 25, stepCost: 25 },
  { key: 'hp' as const, name: '旗艦店裝甲', desc: '起始最大生命 +20 HP / 級', icon: '❤️', baseCost: 20, stepCost: 20 },
  { key: 'spd' as const, name: '外送極速鞋', desc: '移速 +7%、衝刺冷卻 -8% / 級', icon: '👟', baseCost: 20, stepCost: 25 },
  { key: 'greed' as const, name: '跨品牌點數倍率', desc: '經驗與 Ocoin 收益 +15% / 級', icon: '🪙', baseCost: 30, stepCost: 30 },
];

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function districtNameAt(x: number, y: number): string {
  if (x < TILE_W && y < TILE_H) return '🏮 夜市美食廣場';
  if (x >= TILE_W && y < TILE_H) return '🍲 火鍋燒肉繁華街';
  if (x < TILE_W && y >= TILE_H) return '🍢 炭火串燒南街';
  return '🎤 星級飯店 KTV 殿堂';
}

// Push a circle cleanly out of an AABB obstacle
function resolveCircleAABB(
  cx: number,
  cy: number,
  r: number,
  ob: MapObstacle
): { x: number; y: number } {
  const closestX = Math.max(ob.x, Math.min(cx, ob.x + ob.w));
  const closestY = Math.max(ob.y, Math.min(cy, ob.y + ob.h));
  const dx = cx - closestX;
  const dy = cy - closestY;
  const d2 = dx * dx + dy * dy;
  if (d2 >= r * r) return { x: cx, y: cy };
  if (d2 > 0.0001) {
    const d = Math.sqrt(d2);
    const push = r - d;
    return { x: cx + (dx / d) * push, y: cy + (dy / d) * push };
  }
  // Center inside rect -> push out via nearest edge
  const left = cx - ob.x;
  const right = ob.x + ob.w - cx;
  const top = cy - ob.y;
  const bottom = ob.y + ob.h - cy;
  const m = Math.min(left, right, top, bottom);
  if (m === left) return { x: ob.x - r, y: cy };
  if (m === right) return { x: ob.x + ob.w + r, y: cy };
  if (m === top) return { x: cx, y: ob.y - r };
  return { x: cx, y: ob.y + ob.h + r };
}

function pointHitsObstacle(x: number, y: number, r: number, ob: MapObstacle): boolean {
  const closestX = Math.max(ob.x, Math.min(x, ob.x + ob.w));
  const closestY = Math.max(ob.y, Math.min(y, ob.y + ob.h));
  const dx = x - closestX;
  const dy = y - closestY;
  return dx * dx + dy * dy < r * r;
}

export function OcardRushGame({ onBackToTravel }: OcardRushGameProps) {
  const [phase, setPhase] = useState<GamePhase>('title');
  const [muted, setMuted] = useState(false);
  const [meta, setMeta] = useState<MetaSave>(() => loadMetaSave());
  const [assetsReady, setAssetsReady] = useState(false);
  const [showCatalog, setShowCatalog] = useState(false);
  const [levelChoices, setLevelChoices] = useState<UpgradeId[]>([]);
  const [endlessMode, setEndlessMode] = useState(false);

  const [hud, setHud] = useState<HudSnapshot>({
    hp: 100,
    maxHp: 100,
    xp: 0,
    xpNext: 10,
    level: 1,
    elapsedSec: 0,
    kills: 0,
    runCoins: 0,
    combo: 0,
    feverTimer: 0,
    waveIndex: 0,
    districtName: '🏮 夜市美食廣場',
    dashRatio: 1,
    bossHp: 0,
    bossMaxHp: 1,
    bossActive: false,
    weapons: { ...EMPTY_WEAPONS },
    bannerText: null,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spritesRef = useRef<Partial<Record<SpriteId, HTMLImageElement>>>({});
  const stageImgsRef = useRef<Partial<Record<ConcreteStageId, HTMLImageElement>>>({});
  const propImgsRef = useRef<Partial<Record<'stall' | 'pillar' | 'arch' | 'barricade' | 'crate', HTMLImageElement>>>({});
  const phaseRef = useRef<GamePhase>('title');
  const metaRef = useRef<MetaSave>(meta);
  const endlessRef = useRef(false);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    metaRef.current = meta;
    saveMetaSave(meta);
  }, [meta]);

  useEffect(() => {
    endlessRef.current = endlessMode;
  }, [endlessMode]);

  // Preload all 11 sprite sheets + 3 HD district backgrounds + 5 illustrated prop sprites
  useEffect(() => {
    let alive = true;
    const spriteIds = Object.keys(SPRITE_CATALOG) as SpriteId[];
    const stageIds = Object.keys(STAGES) as ConcreteStageId[];
    const propKeys: ('stall' | 'pillar' | 'arch' | 'barricade' | 'crate')[] = [
      'stall',
      'pillar',
      'arch',
      'barricade',
      'crate',
    ];
    const total = spriteIds.length + stageIds.length + propKeys.length;
    let loaded = 0;

    const markDone = () => {
      loaded += 1;
      if (alive && loaded >= total) setAssetsReady(true);
    };

    spriteIds.forEach((id) => {
      const img = new Image();
      img.src = SPRITE_CATALOG[id].sheet;
      img.onload = () => {
        if (alive) spritesRef.current[id] = img;
        markDone();
      };
      img.onerror = markDone;
    });

    stageIds.forEach((sid) => {
      const img = new Image();
      img.src = STAGES[sid].image;
      img.onload = () => {
        if (alive) stageImgsRef.current[sid] = img;
        markDone();
      };
      img.onerror = markDone;
    });

    propKeys.forEach((pk) => {
      const img = new Image();
      img.src = `./sprites/ocard/prop_${pk}.png`;
      img.onload = () => {
        if (alive) propImgsRef.current[pk] = img;
        markDone();
      };
      img.onerror = markDone;
    });

    return () => {
      alive = false;
    };
  }, []);

  const simRef = useRef({
    player: {
      x: TILE_W,
      y: TILE_H,
      vx: 0,
      vy: 0,
      facingRight: true,
      hp: 100,
      maxHp: 100,
      xp: 0,
      xpNext: 9,
      level: 1,
      speed: 245,
      magnetRadius: 130,
      critChance: 0.14,
      invuln: 0,
      dashTimer: 0,
      dashCd: 0,
      dashDirX: 1,
      dashDirY: 0,
      attackAnimTimer: 0,
      feverTimer: 0,
      stepDustTimer: 0,
      animTime: 0,
    },
    weapons: { ...EMPTY_WEAPONS } as Record<UpgradeId, number>,
    timers: {
      elapsed: 0,
      spawn: 0,
      elite: 28,
      crateRespawn: 20,
      beam: 0.2,
      chain: 1.5,
      lineCard: 1.2,
      nova: 2.5,
      hotpot: 1.8,
      frost: 1.6,
      laser: 2.4,
      orbitAngle: 0,
      orbitHitMap: new Map<number, number>(),
      hudSync: 0,
      bannerTimer: 0,
      comboTimer: 0,
    },
    bannerText: null as string | null,
    waveIndex: 0,
    bossSpawned: false,
    bossDefeated: false,
    kills: 0,
    runCoins: 0,
    combo: 0,
    shake: 0,
    nextId: 1,
    enemies: [] as Enemy[],
    dyingEnemies: [] as DyingEnemy[],
    poofs: [] as DeathPoof[],
    crates: [] as SupplyCrate[],
    projectiles: [] as Projectile[],
    hotpots: [] as HotpotZone[],
    lasers: [] as LaserBeam[],
    pickups: [] as Pickup[],
    particles: [] as Particle[],
    texts: [] as FloatingText[],
    bolts: [] as LightningBolt[],
    novas: [] as NovaRing[],
    afterimages: [] as Afterimage[],
    keys: new Set<string>(),
    joy: { active: false, pointerId: -1, originX: 0, originY: 0, dx: 0, dy: 0 },
  });

  const triggerDash = useCallback(() => {
    const s = simRef.current;
    if (phaseRef.current !== 'playing') return;
    if (s.player.dashCd > 0 || s.player.dashTimer > 0) return;

    const spdMult = 1 - metaRef.current.upgrades.spd * 0.08;
    s.player.dashTimer = DASH_DURATION;
    s.player.dashCd = Math.max(0.95, DASH_COOLDOWN_BASE * spdMult);
    s.player.invuln = Math.max(s.player.invuln, DASH_DURATION + 0.14);

    const len = Math.hypot(s.player.vx, s.player.vy);
    if (len > 10) {
      s.player.dashDirX = s.player.vx / len;
      s.player.dashDirY = s.player.vy / len;
    } else {
      s.player.dashDirX = s.player.facingRight ? 1 : -1;
      s.player.dashDirY = 0;
    }
    sfx.dash();
    s.shake = Math.max(s.shake, 4);
  }, []);

  const bankRunToMeta = useCallback((wonBoss: boolean) => {
    const s = simRef.current;
    const totalCoins = s.runCoins + (wonBoss ? 40 : 0);
    const score = s.kills * 15 + totalCoins * 10 + Math.floor(s.timers.elapsed * 5) + (wonBoss ? 1500 : 0);
    setMeta((prev) => ({
      ...prev,
      ocoins: prev.ocoins + totalCoins,
      bestScore: Math.max(prev.bestScore, score),
      bestTimeSec: Math.max(prev.bestTimeSec, Math.floor(s.timers.elapsed)),
      bossKills: prev.bossKills + (wonBoss ? 1 : 0),
      runs: prev.runs + 1,
    }));
  }, []);

  const startNewRun = useCallback(() => {
    const m = metaRef.current;
    const maxHp = 100 + m.upgrades.hp * 20;
    const baseSpeed = 248 * (1 + m.upgrades.spd * 0.07);
    const s = simRef.current;

    s.player = {
      x: TILE_W,
      y: TILE_H,
      vx: 0,
      vy: 0,
      facingRight: true,
      hp: maxHp,
      maxHp,
      xp: 0,
      xpNext: 9,
      level: 1,
      speed: baseSpeed,
      magnetRadius: 130,
      critChance: 0.14,
      invuln: 0.8,
      dashTimer: 0,
      dashCd: 0,
      dashDirX: 1,
      dashDirY: 0,
      attackAnimTimer: 0,
      feverTimer: 0,
      stepDustTimer: 0,
      animTime: 0,
    };
    s.weapons = { ...EMPTY_WEAPONS };
    s.timers = {
      elapsed: 0,
      spawn: 0.2,
      elite: 28,
      crateRespawn: 22,
      beam: 0.25,
      chain: 1.5,
      lineCard: 1.2,
      nova: 2.2,
      hotpot: 1.6,
      frost: 1.4,
      laser: 2.2,
      orbitAngle: 0,
      orbitHitMap: new Map(),
      hudSync: 0,
      bannerTimer: 3.8,
      comboTimer: 0,
    };
    s.bannerText = WAVES[0].title;
    s.waveIndex = 0;
    s.bossSpawned = false;
    s.bossDefeated = false;
    s.kills = 0;
    s.runCoins = 0;
    s.combo = 0;
    s.shake = 0;
    s.enemies = [];
    s.dyingEnemies = [];
    s.poofs = [];
    s.crates = CRATE_SPOTS.map(([cx, cy], idx) => ({
      id: 9000 + idx,
      x: cx,
      y: cy,
      hp: 45,
      maxHp: 45,
      hitFlash: 0,
    }));
    s.projectiles = [];
    s.hotpots = [];
    s.lasers = [];
    s.pickups = [];
    s.particles = [];
    s.texts = [];
    s.bolts = [];
    s.novas = [];
    s.afterimages = [];
    setEndlessMode(false);
    setLevelChoices([]);

    setHud({
      hp: maxHp,
      maxHp,
      xp: 0,
      xpNext: 9,
      level: 1,
      elapsedSec: 0,
      kills: 0,
      runCoins: 0,
      combo: 0,
      feverTimer: 0,
      waveIndex: 0,
      districtName: '🏮 Ocard 中央大道',
      dashRatio: 1,
      bossHp: 0,
      bossMaxHp: 1,
      bossActive: false,
      weapons: { ...s.weapons },
      bannerText: WAVES[0].title,
    });

    sfx.levelUp();
    setPhase('playing');
  }, []);

  const pickUpgrade = useCallback((id: UpgradeId) => {
    const s = simRef.current;
    const def = UPGRADE_DEFS[id];
    const current = s.weapons[id] ?? 0;
    if (current < def.maxLevel) {
      s.weapons[id] = current + 1;
    }

    if (id === 'vip_magnet') {
      const lv = s.weapons.vip_magnet;
      const healAmounts = [0, 25, 30, 35, 40, 60];
      if (lv === 1) {
        s.player.magnetRadius += 55;
        s.player.speed *= 1.1;
      } else if (lv === 2) {
        s.player.magnetRadius += 45;
        s.player.speed *= 1.08;
      } else if (lv === 3) {
        s.player.critChance += 0.1;
      } else if (lv === 4) {
        s.player.maxHp += 25;
      } else if (lv >= 5) {
        s.player.maxHp += 30;
        s.player.speed *= 1.08;
        s.player.critChance += 0.1;
        s.player.magnetRadius += 60;
      }
      const heal = healAmounts[Math.min(lv, 5)];
      s.player.hp = Math.min(s.player.maxHp, s.player.hp + heal);
      s.texts.push({ x: s.player.x, y: s.player.y - 44, text: `+${heal} HP`, color: '#4ADE80', life: 1.0, maxLife: 1.0, scale: 1.2 });
    }

    sfx.coin();
    setPhase('playing');
  }, []);

  const openLevelUpChoices = useCallback(() => {
    const s = simRef.current;
    const allIds = Object.keys(UPGRADE_DEFS) as UpgradeId[];
    const available = allIds.filter((id) => s.weapons[id] < UPGRADE_DEFS[id].maxLevel);

    if (available.length === 0) {
      s.player.hp = Math.min(s.player.maxHp, s.player.hp + 40);
      s.runCoins += 20;
      s.texts.push({ x: s.player.x, y: s.player.y - 46, text: '全技能滿級！+40 HP · +20 Ocoin', color: '#FACC15', life: 1.3, maxLife: 1.3, scale: 1.15 });
      sfx.levelUp();
      return;
    }

    const shuffled = [...available].sort(() => Math.random() - 0.5);
    setLevelChoices(shuffled.slice(0, Math.min(3, shuffled.length)));
    sfx.levelUp();
    setPhase('levelup');
  }, []);

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        if (phaseRef.current === 'playing' || phaseRef.current === 'levelup') {
          e.preventDefault();
        }
      }
      simRef.current.keys.add(k);

      if (phaseRef.current === 'playing') {
        if (k === ' ' || k === 'shift') triggerDash();
        else if (k === 'p' || k === 'escape') setPhase('paused');
      } else if (phaseRef.current === 'paused') {
        if (k === 'p' || k === 'escape') setPhase('playing');
      } else if (phaseRef.current === 'levelup') {
        if (k === '1' && levelChoices[0]) pickUpgrade(levelChoices[0]);
        if (k === '2' && levelChoices[1]) pickUpgrade(levelChoices[1]);
        if (k === '3' && levelChoices[2]) pickUpgrade(levelChoices[2]);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      simRef.current.keys.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [levelChoices, pickUpgrade, triggerDash]);

  // 60fps simulation & render loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const spawnParticles = (x: number, y: number, color: string, count = 7, speed = 130) => {
      const s = simRef.current;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const sp = speed * (0.4 + Math.random() * 0.8);
        s.particles.push({
          x,
          y,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp,
          size: 3 + Math.random() * 4,
          color,
          life: 0.24 + Math.random() * 0.34,
          maxLife: 0.58,
        });
      }
    };

    const damageCrate = (c: SupplyCrate, dmg: number) => {
      const s = simRef.current;
      c.hp -= dmg;
      c.hitFlash = 0.1;
      spawnParticles(c.x, c.y, '#D97706', 4, 90);
      if (c.hp <= 0) {
        s.poofs.push({ x: c.x, y: c.y, scale: 1.0, elapsed: 0, duration: 0.34 });
        sfx.coin();
        const r = Math.random();
        if (r < 0.35) {
          s.pickups.push({ x: c.x, y: c.y, kind: 'bento', value: 30, bob: 0 });
        } else if (r < 0.6) {
          s.pickups.push({ x: c.x, y: c.y, kind: 'magnet_orb', value: 1, bob: 0 });
        } else {
          for (let i = 0; i < 4; i++) {
            s.pickups.push({
              x: c.x + (Math.random() - 0.5) * 32,
              y: c.y + (Math.random() - 0.5) * 32,
              kind: 'ocoin',
              value: 3,
              bob: Math.random() * 6,
            });
          }
        }
      }
    };

    const damageEnemy = (
      e: Enemy,
      rawDmg: number,
      knockX: number,
      knockY: number,
      isCrit = false,
      colorOverride?: string
    ) => {
      const s = simRef.current;
      const vulnMult = e.vulnTimer > 0 ? 1.35 : 1;
      const dmg = Math.max(1, Math.round(rawDmg * vulnMult));
      e.hp -= dmg;
      e.hitFlash = 0.1;

      const kbScale = e.kind === 'boss' ? 0.08 : e.kind === 'queue_golem' ? 0.2 : e.elite ? 0.42 : 1;
      e.x += knockX * kbScale;
      e.y += knockY * kbScale;

      s.texts.push({
        x: e.x + (Math.random() - 0.5) * 18,
        y: e.y - e.radius - 8,
        text: isCrit ? `${dmg}!` : `${dmg}`,
        color: colorOverride ?? (isCrit ? '#FACC15' : '#FFFFFF'),
        life: 0.56,
        maxLife: 0.56,
        scale: isCrit ? 1.25 : 0.95,
      });

      sfx.hit(isCrit);

      if (e.hp <= 0) {
        s.kills += 1;
        s.combo += 1;
        s.timers.comboTimer = 3.4;

        // 25-Combo FEVER trigger
        if (s.combo > 0 && s.combo % 25 === 0 && s.player.feverTimer <= 0.5) {
          s.player.feverTimer = 6.5;
          s.shake = Math.max(s.shake, 7);
          sfx.levelUp();
          s.texts.push({
            x: s.player.x,
            y: s.player.y - 68,
            text: '🔥 OCARD 尖峰狂熱 FEVER！攻速↑移速↑',
            color: '#FACC15',
            life: 1.8,
            maxLife: 1.8,
            scale: 1.25,
          });
        }

        // Spawn REAL Death Animation entity instead of vanishing!
        const dirLen = Math.hypot(knockX, knockY) || 1;
        const flyX = (knockX / dirLen) * (e.kind === 'boss' ? 20 : 145);
        const flyY = (knockY / dirLen) * (e.kind === 'boss' ? 20 : 145);
        const scale =
          e.kind === 'boss'
            ? 1.6
            : e.kind === 'queue_golem'
              ? 1.22 * (e.elite ? 1.2 : 1)
              : e.elite
                ? 1.32
                : 1.08;

        s.dyingEnemies.push({
          kind: e.kind,
          x: e.x,
          y: e.y,
          vx: flyX,
          vy: flyY,
          radius: e.radius,
          scale,
          facingLeft: e.facingLeft,
          elapsed: 0,
          duration: e.kind === 'boss' ? 1.55 : 0.48,
          poofSpawned: false,
          bossBlastTimer: e.kind === 'boss' ? 0.1 : undefined,
        });

        // Monster-themed death debris particles
        if (e.kind === 'wraith') {
          spawnParticles(e.x, e.y, '#FEF3C7', 8, 130);
          spawnParticles(e.x, e.y, '#DC2626', 5, 110);
        } else if (e.kind === 'slime') {
          spawnParticles(e.x, e.y, '#D97706', 10, 120);
          spawnParticles(e.x, e.y, '#451A03', 6, 100);
        } else if (e.kind === 'delivery_bot') {
          spawnParticles(e.x, e.y, '#FACC15', 10, 160);
          spawnParticles(e.x, e.y, '#14B8A6', 7, 130);
        } else if (e.kind === 'coupon_bat') {
          spawnParticles(e.x, e.y, '#F43F5E', 8, 140);
          spawnParticles(e.x, e.y, '#FFFBEB', 6, 120);
        } else if (e.kind === 'queue_golem') {
          spawnParticles(e.x, e.y, '#64748B', 14, 150);
          spawnParticles(e.x, e.y, '#FACC15', 6, 110);
        } else {
          spawnParticles(e.x, e.y, '#EF4444', 10, 140);
        }

        // Drops
        if (e.kind === 'boss') {
          s.bossDefeated = true;
          s.shake = 16;
          for (let i = 0; i < 14; i++) {
            const ang = (i / 14) * Math.PI * 2;
            s.pickups.push({ x: e.x + Math.cos(ang) * 52, y: e.y + Math.sin(ang) * 52, kind: 'ocoin', value: 4, bob: Math.random() * 6 });
          }
        } else if (e.elite) {
          s.pickups.push({ x: e.x, y: e.y, kind: 'chest', value: 6, bob: 0 });
          s.pickups.push({ x: e.x + 18, y: e.y - 8, kind: 'bento', value: 30, bob: 1.5 });
        } else {
          s.pickups.push({ x: e.x, y: e.y, kind: 'ocoin', value: e.coinValue, bob: Math.random() * 6 });
          if (Math.random() < 0.045) {
            s.pickups.push({ x: e.x + 12, y: e.y + 8, kind: 'bento', value: 22, bob: Math.random() * 6 });
          }
        }
      }
    };

    const spawnEnemy = (kind: EnemyKind, elite = false) => {
      const s = simRef.current;
      const p = s.player;
      const angle = Math.random() * Math.PI * 2;
      const dist = kind === 'boss' ? 460 : 520 + Math.random() * 180;
      let x = Math.max(96, Math.min(WORLD_W - 96, p.x + Math.cos(angle) * dist));
      let y = Math.max(96, Math.min(WORLD_H - 96, p.y + Math.sin(angle) * dist));
      for (const ob of MAP_OBSTACLES) {
        if (ob.blocksEnemy) {
          const res = resolveCircleAABB(x, y, 36, ob);
          x = res.x;
          y = res.y;
        }
      }

      const timeScale = 1 + s.timers.elapsed / 95;
      const stats: Record<EnemyKind, { hp: number; speed: number; radius: number; damage: number; xp: number; coin: number }> = {
        wraith: { hp: 40, speed: 115, radius: 24, damage: 10, xp: 3, coin: 1 },
        slime: { hp: 58, speed: 90, radius: 23, damage: 12, xp: 4, coin: 2 },
        imp: { hp: 34, speed: 154, radius: 22, damage: 14, xp: 4, coin: 2 },
        delivery_bot: { hp: 64, speed: 106, radius: 26, damage: 13, xp: 5, coin: 3 },
        coupon_bat: { hp: 26, speed: 170, radius: 20, damage: 11, xp: 3, coin: 2 },
        queue_golem: { hp: 165, speed: 68, radius: 34, damage: 18, xp: 9, coin: 4 },
        boss: { hp: 1850, speed: 96, radius: 52, damage: 22, xp: 60, coin: 25 },
      };

      const base = stats[kind];
      const hp = Math.round(base.hp * (kind === 'boss' ? 1 : timeScale) * (elite ? 2.7 : 1));
      s.enemies.push({
        id: s.nextId++,
        kind,
        x,
        y,
        hp,
        maxHp: hp,
        speed: base.speed * (elite ? 1.12 : 1),
        radius: base.radius * (elite ? 1.24 : 1),
        damage: Math.round(base.damage * (elite ? 1.35 : 1)),
        xpValue: base.xp * (elite ? 4 : 1),
        coinValue: base.coin * (elite ? 4 : 1),
        elite,
        hitFlash: 0,
        burnTimer: 0,
        burnTick: 0,
        burnDps: 0,
        freezeTimer: 0,
        shockTimer: 0,
        stunTimer: 0,
        vulnTimer: 0,
        facingLeft: x > p.x,
        animPhase: Math.random() * 4,
        attackTimer: kind === 'boss' ? 3.2 : kind === 'delivery_bot' ? 2.4 + Math.random() : undefined,
        vortexTelegraph: 0,
      });
    };

    const step = (dt: number) => {
      const s = simRef.current;
      const p = s.player;
      const m = metaRef.current;

      const feverActive = p.feverTimer > 0;
      if (feverActive) p.feverTimer = Math.max(0, p.feverTimer - dt);
      if (p.attackAnimTimer > 0) p.attackAnimTimer = Math.max(0, p.attackAnimTimer - dt);

      const atkMult = (1 + m.upgrades.atk * 0.12) * (feverActive ? 1.2 : 1);
      const greedMult = 1 + m.upgrades.greed * 0.15 + (s.weapons.vip_magnet >= 3 ? 0.15 : 0);
      const cdrMult = (s.weapons.vip_magnet >= 4 ? 0.9 : 1) * (feverActive ? 0.72 : 1);
      const critBonus = feverActive ? 0.2 : 0;

      s.timers.elapsed += dt;
      p.animTime += dt;
      if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
      if (p.dashCd > 0) p.dashCd = Math.max(0, p.dashCd - dt);
      if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 28);
      if (s.timers.bannerTimer > 0) {
        s.timers.bannerTimer -= dt;
        if (s.timers.bannerTimer <= 0) s.bannerText = null;
      }
      if (s.timers.comboTimer > 0) {
        s.timers.comboTimer -= dt;
        if (s.timers.comboTimer <= 0) s.combo = 0;
      }

      // Wave progression
      let newWaveIdx = 0;
      for (let i = WAVES.length - 1; i >= 0; i--) {
        if (s.timers.elapsed >= WAVES[i].startSec) {
          newWaveIdx = i;
          break;
        }
      }
      if (newWaveIdx !== s.waveIndex) {
        s.waveIndex = newWaveIdx;
        s.bannerText = WAVES[newWaveIdx].title;
        s.timers.bannerTimer = 4.0;
        if (newWaveIdx === 3 && !s.bossSpawned) {
          s.bossSpawned = true;
          spawnEnemy('boss', false);
          sfx.bossAlert();
          s.shake = 10;
        }
      }

      // Respawn supply crates periodically
      s.timers.crateRespawn -= dt;
      if (s.timers.crateRespawn <= 0 && s.crates.length < 8) {
        s.timers.crateRespawn = 18;
        const spot = CRATE_SPOTS[Math.floor(Math.random() * CRATE_SPOTS.length)];
        if (!s.crates.some((c) => Math.hypot(c.x - spot[0], c.y - spot[1]) < 40)) {
          s.crates.push({ id: s.nextId++, x: spot[0], y: spot[1], hp: 45, maxHp: 45, hitFlash: 0 });
        }
      }

      // Movement input
      let ix = 0;
      let iy = 0;
      if (s.keys.has('w') || s.keys.has('arrowup')) iy -= 1;
      if (s.keys.has('s') || s.keys.has('arrowdown')) iy += 1;
      if (s.keys.has('a') || s.keys.has('arrowleft')) ix -= 1;
      if (s.keys.has('d') || s.keys.has('arrowright')) ix += 1;
      if (s.joy.active) {
        ix = s.joy.dx;
        iy = s.joy.dy;
      }
      const ilen = Math.hypot(ix, iy);
      if (ilen > 0.05) {
        ix /= ilen;
        iy /= ilen;
        if (Math.abs(ix) > 0.1) p.facingRight = ix > 0;
      }

      const moveSpeed = p.speed * (feverActive ? 1.22 : 1);
      if (p.dashTimer > 0) {
        p.dashTimer -= dt;
        const dashSpeed = moveSpeed * 2.95;
        p.vx = p.dashDirX * dashSpeed;
        p.vy = p.dashDirY * dashSpeed;
        s.afterimages.push({
          x: p.x,
          y: p.y,
          facingRight: p.facingRight,
          spriteId: 'hero_run',
          frame: p.animTime * 11,
          life: 0.18,
          maxLife: 0.18,
        });
      } else {
        p.vx = ix * moveSpeed;
        p.vy = iy * moveSpeed;
        if (ilen > 0.1) {
          p.stepDustTimer -= dt;
          if (p.stepDustTimer <= 0) {
            p.stepDustTimer = 0.14;
            s.particles.push({
              x: p.x + (Math.random() - 0.5) * 14,
              y: p.y + 8,
              vx: -p.vx * 0.12 + (Math.random() - 0.5) * 18,
              vy: -12,
              size: 4,
              color: feverActive ? '#FACC15' : 'rgba(226,232,240,0.45)',
              life: 0.25,
              maxLife: 0.25,
            });
          }
        }
      }

      p.x = Math.max(88, Math.min(WORLD_W - 88, p.x + p.vx * dt));
      p.y = Math.max(88, Math.min(WORLD_H - 88, p.y + p.vy * dt));

      // Resolve player collision against solid obstacles
      for (const ob of MAP_OBSTACLES) {
        if (ob.blocksPlayer) {
          const res = resolveCircleAABB(p.x, p.y, 20, ob);
          p.x = res.x;
          p.y = res.y;
        }
      }

      // Enemy spawning
      s.timers.spawn -= dt;
      const maxEnemies = 52 + s.waveIndex * 14;
      if (s.timers.spawn <= 0 && s.enemies.length < maxEnemies) {
        const interval = Math.max(0.3, 0.98 - s.timers.elapsed * 0.005);
        s.timers.spawn = interval;
        const count = s.waveIndex >= 2 ? 2 : 1;
        for (let c = 0; c < count; c++) {
          const r = Math.random();
          if (s.waveIndex === 0) {
            if (r < 0.44) spawnEnemy('wraith');
            else if (r < 0.76) spawnEnemy('slime');
            else spawnEnemy('coupon_bat');
          } else if (s.waveIndex === 1) {
            if (r < 0.2) spawnEnemy('slime');
            else if (r < 0.45) spawnEnemy('imp');
            else if (r < 0.68) spawnEnemy('coupon_bat');
            else if (r < 0.9) spawnEnemy('delivery_bot');
            else spawnEnemy('wraith');
          } else {
            if (r < 0.22) spawnEnemy('imp');
            else if (r < 0.42) spawnEnemy('delivery_bot');
            else if (r < 0.62) spawnEnemy('coupon_bat');
            else if (r < 0.82) spawnEnemy('queue_golem');
            else if (r < 0.92) spawnEnemy('slime');
            else spawnEnemy('wraith');
          }
        }
      }

      // Elite spawns
      s.timers.elite -= dt;
      if (s.timers.elite <= 0 && s.timers.elapsed > 30) {
        s.timers.elite = 25;
        const pool: EnemyKind[] = ['wraith', 'slime', 'imp', 'delivery_bot', 'queue_golem'];
        spawnEnemy(pool[Math.floor(Math.random() * pool.length)], true);
        s.texts.push({ x: p.x, y: p.y - 62, text: '⚠ 菁英尖峰怪出沒！', color: '#FBBF24', life: 1.6, maxLife: 1.6, scale: 1.15 });
      }

      // WEAPON 1: Ocard 線上點光束
      const beamLv = s.weapons.oorder_beam;
      if (beamLv > 0) {
        s.timers.beam -= dt;
        if (s.timers.beam <= 0 && (s.enemies.length > 0 || s.crates.length > 0)) {
          s.timers.beam = (beamLv >= 5 ? 0.36 : beamLv >= 3 ? 0.46 : 0.6) * cdrMult;
          let targetX = 0;
          let targetY = 0;
          let bestD = Infinity;
          for (const e of s.enemies) {
            const d = Math.hypot(e.x - p.x, e.y - p.y);
            if (d < bestD) {
              bestD = d;
              targetX = e.x;
              targetY = e.y;
            }
          }
          if (bestD > 600) {
            for (const c of s.crates) {
              const d = Math.hypot(c.x - p.x, c.y - p.y);
              if (d < bestD) {
                bestD = d;
                targetX = c.x;
                targetY = c.y;
              }
            }
          }
          if (bestD < 620) {
            const baseAng = Math.atan2(targetY - p.y, targetX - p.x);
            if (Math.hypot(p.vx, p.vy) < 15) p.facingRight = Math.cos(baseAng) >= 0;
            p.attackAnimTimer = 0.16;
            const shots = beamLv >= 5 ? 4 : beamLv >= 4 ? 3 : beamLv >= 2 ? 2 : 1;
            const pierce = beamLv >= 5 ? 3 : beamLv >= 3 ? 2 : 1;
            const baseDmg = (18 + beamLv * 7) * atkMult;

            for (let i = 0; i < shots; i++) {
              const ang = baseAng + (i - (shots - 1) / 2) * 0.16;
              const crit = Math.random() < p.critChance + critBonus + (beamLv >= 5 ? 0.2 : 0);
              s.projectiles.push({
                x: p.x + (p.facingRight ? 18 : -18),
                y: p.y - 12,
                vx: Math.cos(ang) * 580,
                vy: Math.sin(ang) * 580,
                damage: crit ? baseDmg * 1.85 : baseDmg,
                radius: beamLv >= 5 ? 9 : 7,
                life: 1.15,
                pierce,
                hitIds: new Set(),
                kind: 'beam',
                crit,
              });
            }
            sfx.shoot();
          }
        }
      }

      // WEAPON 2: Oboss 平板護盾
      const orbitLv = s.weapons.oboss_orbit;
      if (orbitLv > 0) {
        const orbCount = orbitLv >= 5 ? 5 : orbitLv >= 4 ? 4 : orbitLv >= 2 ? 3 : 2;
        const orbRadius = orbitLv >= 3 ? 96 : 78;
        s.timers.orbitAngle += dt * (2.6 + orbitLv * 0.45) * (feverActive ? 1.25 : 1);

        for (const [eid, cd] of s.timers.orbitHitMap.entries()) {
          if (cd - dt <= 0) s.timers.orbitHitMap.delete(eid);
          else s.timers.orbitHitMap.set(eid, cd - dt);
        }

        const dmg = (15 + orbitLv * 8) * atkMult;
        for (let i = 0; i < orbCount; i++) {
          const ang = s.timers.orbitAngle + (i / orbCount) * Math.PI * 2;
          const ox = p.x + Math.cos(ang) * orbRadius;
          const oy = p.y + Math.sin(ang) * orbRadius;
          for (const e of s.enemies) {
            if (e.hp <= 0 || s.timers.orbitHitMap.has(e.id)) continue;
            if (Math.hypot(e.x - ox, e.y - oy) < e.radius + 17) {
              s.timers.orbitHitMap.set(e.id, 0.32);
              const d = Math.hypot(e.x - p.x, e.y - p.y) || 1;
              const crit = Math.random() < p.critChance + critBonus;
              damageEnemy(e, crit ? dmg * 1.7 : dmg, ((e.x - p.x) / d) * 24, ((e.y - p.y) / d) * 24, crit);
              spawnParticles(ox, oy, '#38BDF8', 4, 90);
            }
          }
        }
      }

      // WEAPON 3: Rewards 跨品牌閃電
      const chainLv = s.weapons.rewards_chain;
      if (chainLv > 0) {
        s.timers.chain -= dt;
        if (s.timers.chain <= 0 && s.enemies.length > 0) {
          s.timers.chain = (chainLv >= 3 ? 2.1 : 2.75) * cdrMult;
          const jumps = chainLv >= 5 ? 9 : chainLv >= 4 ? 7 : chainLv >= 2 ? 5 : 3;
          const dmg = (24 + chainLv * 11) * atkMult;
          const hitSet = new Set<number>();
          const pts: { x: number; y: number }[] = [{ x: p.x, y: p.y - 16 }];
          let curX = p.x;
          let curY = p.y;

          for (let j = 0; j < jumps; j++) {
            let best: Enemy | null = null;
            let bestD = 340;
            for (const e of s.enemies) {
              if (e.hp <= 0 || hitSet.has(e.id)) continue;
              const d = Math.hypot(e.x - curX, e.y - curY);
              if (d < bestD) {
                bestD = d;
                best = e;
              }
            }
            if (!best) break;
            hitSet.add(best.id);
            pts.push({ x: best.x, y: best.y - 10 });
            const crit = Math.random() < p.critChance + critBonus + (chainLv >= 4 ? 0.18 : 0);
            damageEnemy(best, crit ? dmg * 1.85 : dmg, 0, 0, crit);
            best.shockTimer = Math.max(best.shockTimer, chainLv >= 3 ? 1.4 : 0.85);
            spawnParticles(best.x, best.y, '#FACC15', 5, 110);
            curX = best.x;
            curY = best.y;
          }

          if (pts.length > 1) {
            p.attackAnimTimer = Math.max(p.attackAnimTimer, 0.2);
            s.bolts.push({ points: pts, life: 0.24, maxLife: 0.24 });
            sfx.lightning();
          }
        }
      }

      // WEAPON 4: LINE 會員卡迴力鏢
      const lineLv = s.weapons.line_card;
      if (lineLv > 0) {
        s.timers.lineCard -= dt;
        if (s.timers.lineCard <= 0) {
          s.timers.lineCard = (lineLv >= 3 ? 1.55 : 2.05) * cdrMult;
          p.attackAnimTimer = Math.max(p.attackAnimTimer, 0.18);
          const count = lineLv >= 5 ? 4 : lineLv >= 4 ? 3 : lineLv >= 2 ? 2 : 1;
          const baseAng = Math.hypot(p.vx, p.vy) > 10 ? Math.atan2(p.vy, p.vx) : p.facingRight ? 0 : Math.PI;
          const dmg = (22 + lineLv * 9) * atkMult;
          for (let i = 0; i < count; i++) {
            const ang = baseAng + (i / count) * Math.PI * 2;
            const crit = Math.random() < p.critChance + critBonus + (lineLv >= 4 ? 0.18 : 0);
            s.projectiles.push({
              x: p.x,
              y: p.y - 8,
              vx: Math.cos(ang) * 435,
              vy: Math.sin(ang) * 435,
              damage: crit ? dmg * 1.8 : dmg,
              radius: lineLv >= 5 ? 18 : 13,
              life: 1.65,
              pierce: 99,
              hitIds: new Set(),
              kind: 'line_card',
              crit,
              age: 0,
              returning: false,
            });
          }
          sfx.shoot();
        }
      }

      // WEAPON 5: 智慧再行銷發券波
      const novaLv = s.weapons.remarketing_nova;
      if (novaLv > 0) {
        s.timers.nova -= dt;
        if (s.timers.nova <= 0) {
          s.timers.nova = (novaLv >= 3 ? 3.2 : 4.2) * cdrMult;
          p.attackAnimTimer = Math.max(p.attackAnimTimer, 0.22);
          const maxR = 152 + novaLv * 32;
          const dmg = (26 + novaLv * 13) * atkMult;
          s.novas.push({ x: p.x, y: p.y, radius: 16, maxRadius: maxR, life: 0.38, maxLife: 0.38, color: '#F43F5E' });
          if (novaLv >= 5) {
            s.novas.push({ x: p.x, y: p.y, radius: 4, maxRadius: maxR * 1.15, life: 0.5, maxLife: 0.5, color: '#FACC15' });
          }
          for (const e of s.enemies) {
            if (e.hp <= 0) continue;
            const d = Math.hypot(e.x - p.x, e.y - p.y);
            if (d <= maxR + e.radius) {
              const critChance = (novaLv >= 5 ? 0.77 : novaLv >= 3 ? 0.45 : p.critChance) + critBonus;
              const crit = Math.random() < critChance;
              damageEnemy(e, crit ? dmg * 2.0 : dmg, ((e.x - p.x) / (d || 1)) * 28, ((e.y - p.y) / (d || 1)) * 28, crit);
              e.freezeTimer = Math.max(e.freezeTimer, 1.4);
            }
          }
          sfx.nova();
          s.shake = Math.max(s.shake, 5);
        }
      }

      // WEAPON 6: 麻辣火鍋滾湯領域
      const hotpotLv = s.weapons.hotpot_zone;
      if (hotpotLv > 0) {
        s.timers.hotpot -= dt;
        if (s.timers.hotpot <= 0 && s.enemies.length > 0) {
          s.timers.hotpot = (hotpotLv >= 4 ? 2.8 : 3.5) * cdrMult;
          const poolCount = hotpotLv >= 5 ? 3 : hotpotLv >= 3 ? 2 : 1;
          const radius = 64 + hotpotLv * 12;
          const dur = 3.8 + hotpotLv * 0.4;
          const dps = (16 + hotpotLv * 9) * atkMult;
          for (let i = 0; i < poolCount; i++) {
            const target = s.enemies[Math.floor(Math.random() * s.enemies.length)];
            s.hotpots.push({ x: target.x + (Math.random() - 0.5) * 40, y: target.y + (Math.random() - 0.5) * 40, radius, life: dur, maxLife: dur, tickTimer: 0.1, dps });
          }
          sfx.nova();
        }
      }

      // WEAPON 7: 手搖去冰微糖暴風
      const frostLv = s.weapons.boba_frost;
      if (frostLv > 0) {
        s.timers.frost -= dt;
        if (s.timers.frost <= 0) {
          s.timers.frost = (frostLv >= 3 ? 1.8 : 2.35) * cdrMult;
          p.attackAnimTimer = Math.max(p.attackAnimTimer, 0.18);
          const count = frostLv >= 5 ? 12 : frostLv >= 4 ? 8 : frostLv >= 2 ? 6 : 4;
          const dmg = (16 + frostLv * 7) * atkMult;
          const baseAng = s.timers.elapsed * 0.9;
          for (let i = 0; i < count; i++) {
            const ang = baseAng + (i / count) * Math.PI * 2;
            s.projectiles.push({
              x: p.x,
              y: p.y - 8,
              vx: Math.cos(ang) * 380,
              vy: Math.sin(ang) * 380,
              damage: dmg,
              radius: 9,
              life: 1.0,
              pierce: frostLv >= 4 ? 3 : 1,
              hitIds: new Set(),
              kind: 'frost_boba',
              freezeDur: 1.8 + frostLv * 0.35,
            });
          }
          sfx.shoot();
        }
      }

      // WEAPON 8: 五星好評聖光砲
      const laserLv = s.weapons.five_star_laser;
      if (laserLv > 0) {
        s.timers.laser -= dt;
        if (s.timers.laser <= 0 && s.enemies.length > 0) {
          s.timers.laser = (laserLv >= 3 ? 2.7 : 3.5) * cdrMult;
          p.attackAnimTimer = Math.max(p.attackAnimTimer, 0.25);
          const beams = laserLv >= 5 ? 3 : laserLv >= 3 ? 2 : 1;
          const width = 22 + laserLv * 6;
          const dmg = (36 + laserLv * 15) * atkMult;

          let target = s.enemies[0];
          let bestD = Infinity;
          for (const e of s.enemies) {
            const d = Math.hypot(e.x - p.x, e.y - p.y);
            if (d < bestD) {
              bestD = d;
              target = e;
            }
          }
          const baseAng = Math.atan2(target.y - p.y, target.x - p.x);

          for (let b = 0; b < beams; b++) {
            const ang = baseAng + (b - (beams - 1) / 2) * 0.28;
            const x2 = p.x + Math.cos(ang) * 680;
            const y2 = p.y + Math.sin(ang) * 680;
            s.lasers.push({ x1: p.x, y1: p.y - 10, x2, y2, width, life: 0.34, maxLife: 0.34 });

            const dx = x2 - p.x;
            const dy = y2 - p.y;
            const l2 = dx * dx + dy * dy;
            for (const e of s.enemies) {
              if (e.hp <= 0) continue;
              const t = Math.max(0, Math.min(1, ((e.x - p.x) * dx + (e.y - p.y) * dy) / l2));
              const px = p.x + t * dx;
              const py = p.y + t * dy;
              if (Math.hypot(e.x - px, e.y - py) <= e.radius + width * 0.55) {
                const crit = Math.random() < p.critChance + critBonus + 0.15;
                damageEnemy(e, crit ? dmg * 1.75 : dmg, 0, 0, crit, '#FDE047');
                e.vulnTimer = Math.max(e.vulnTimer, 3.5 + laserLv * 0.5);
                if (e.kind !== 'boss') e.stunTimer = Math.max(e.stunTimer, 0.9 + laserLv * 0.15);
                spawnParticles(e.x, e.y, '#FDE047', 6, 120);
              }
            }
          }
          sfx.lightning();
          s.shake = Math.max(s.shake, 6);
        }
      }

      // Update Hotpot zones & lasers
      for (let i = s.hotpots.length - 1; i >= 0; i--) {
        const hz = s.hotpots[i];
        hz.life -= dt;
        hz.tickTimer -= dt;
        if (hz.tickTimer <= 0) {
          hz.tickTimer = 0.4;
          for (const e of s.enemies) {
            if (e.hp <= 0) continue;
            if (Math.hypot(e.x - hz.x, e.y - hz.y) <= hz.radius + e.radius) {
              e.burnTimer = Math.max(e.burnTimer, 2.6);
              e.burnDps = Math.max(e.burnDps, hz.dps);
              damageEnemy(e, hz.dps * 0.45, 0, 0, false, '#FB923C');
            }
          }
          spawnParticles(hz.x + (Math.random() - 0.5) * hz.radius, hz.y + (Math.random() - 0.5) * hz.radius * 0.7, '#FB923C', 2, 45);
        }
        if (hz.life <= 0) s.hotpots.splice(i, 1);
      }
      for (let i = s.lasers.length - 1; i >= 0; i--) {
        s.lasers[i].life -= dt;
        if (s.lasers[i].life <= 0) s.lasers.splice(i, 1);
      }

      // Update projectiles (including cover blocking for enemy bullets + smashing supply crates!)
      for (let i = s.projectiles.length - 1; i >= 0; i--) {
        const pr = s.projectiles[i];
        pr.life -= dt;
        if (pr.kind === 'line_card') {
          pr.age = (pr.age ?? 0) + dt;
          if (!pr.returning && pr.age > 0.55) {
            pr.returning = true;
            pr.hitIds.clear();
          }
          if (pr.returning) {
            const ang = Math.atan2(p.y - pr.y, p.x - pr.x);
            pr.vx += Math.cos(ang) * 1450 * dt;
            pr.vy += Math.sin(ang) * 1450 * dt;
            const sp = Math.hypot(pr.vx, pr.vy);
            if (sp > 540) {
              pr.vx = (pr.vx / sp) * 540;
              pr.vy = (pr.vy / sp) * 540;
            }
            if (Math.hypot(p.x - pr.x, p.y - pr.y) < 26) {
              s.projectiles.splice(i, 1);
              continue;
            }
          }
        }

        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;

        if (pr.life <= 0) {
          s.projectiles.splice(i, 1);
          continue;
        }

        if (pr.kind === 'enemy_orb' || pr.kind === 'soup_orb') {
          // Enemy bullets blocked by stalls & pillars (real tactical cover!)
          let blocked = false;
          for (const ob of MAP_OBSTACLES) {
            if (ob.blocksEnemyBullets && pointHitsObstacle(pr.x, pr.y, pr.radius, ob)) {
              spawnParticles(pr.x, pr.y, '#FDBA74', 5, 90);
              blocked = true;
              break;
            }
          }
          if (blocked) {
            s.projectiles.splice(i, 1);
            continue;
          }
          if (p.invuln <= 0 && Math.hypot(p.x - pr.x, p.y - pr.y) < pr.radius + 18) {
            p.hp -= pr.damage;
            p.invuln = 0.65;
            s.shake = Math.max(s.shake, 8);
            sfx.hurt();
            s.texts.push({ x: p.x, y: p.y - 36, text: `-${pr.damage}`, color: '#F87171', life: 0.7, maxLife: 0.7, scale: 1.15 });
            s.projectiles.splice(i, 1);
            if (p.hp <= 0) {
              p.hp = 0;
              sfx.gameOver();
              bankRunToMeta(false);
              setPhase('gameover');
              return;
            }
          }
          continue;
        }

        // Player projectiles hit crates
        let consumed = false;
        for (let ci = s.crates.length - 1; ci >= 0; ci--) {
          const c = s.crates[ci];
          if (pr.hitIds.has(c.id)) continue;
          if (Math.hypot(c.x - pr.x, c.y - pr.y) < 24 + pr.radius) {
            pr.hitIds.add(c.id);
            damageCrate(c, pr.damage);
            if (c.hp <= 0) s.crates.splice(ci, 1);
            pr.pierce -= 1;
            if (pr.pierce <= 0) {
              s.projectiles.splice(i, 1);
              consumed = true;
              break;
            }
          }
        }
        if (consumed) continue;

        for (const e of s.enemies) {
          if (e.hp <= 0 || pr.hitIds.has(e.id)) continue;
          if (Math.hypot(e.x - pr.x, e.y - pr.y) < e.radius + pr.radius) {
            pr.hitIds.add(e.id);
            const sp = Math.hypot(pr.vx, pr.vy) || 1;
            if (pr.kind === 'frost_boba') {
              const shatter = e.freezeTimer > 0 && s.weapons.boba_frost >= 3;
              e.freezeTimer = Math.max(e.freezeTimer, pr.freezeDur ?? 2.0);
              damageEnemy(e, shatter ? pr.damage * 1.9 : pr.damage, (pr.vx / sp) * 8, (pr.vy / sp) * 8, shatter, '#67E8F9');
              spawnParticles(e.x, e.y, '#67E8F9', 6, 100);
            } else {
              damageEnemy(e, pr.damage, (pr.vx / sp) * 12, (pr.vy / sp) * 12, pr.crit);
            }
            pr.pierce -= 1;
            if (pr.pierce <= 0) {
              s.projectiles.splice(i, 1);
              break;
            }
          }
        }
      }

      // Update crate hit-flash
      for (const c of s.crates) {
        if (c.hitFlash > 0) c.hitFlash = Math.max(0, c.hitFlash - dt);
      }

      // Update enemies
      for (let i = s.enemies.length - 1; i >= 0; i--) {
        const e = s.enemies[i];
        if (e.hp <= 0) {
          s.enemies.splice(i, 1);
          continue;
        }

        e.animPhase += dt * (e.kind === 'coupon_bat' ? 12 : e.kind === 'imp' ? 11 : e.kind === 'queue_golem' ? 5.2 : 6.8);
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
        if (e.freezeTimer > 0) e.freezeTimer = Math.max(0, e.freezeTimer - dt);
        if (e.shockTimer > 0) e.shockTimer = Math.max(0, e.shockTimer - dt);
        if (e.stunTimer > 0) e.stunTimer = Math.max(0, e.stunTimer - dt);
        if (e.vulnTimer > 0) e.vulnTimer = Math.max(0, e.vulnTimer - dt);

        if (e.burnTimer > 0) {
          e.burnTimer = Math.max(0, e.burnTimer - dt);
          e.burnTick -= dt;
          if (e.burnTick <= 0) {
            e.burnTick = 0.5;
            damageEnemy(e, Math.max(4, e.burnDps * 0.5), 0, 0, false, '#FB923C');
            spawnParticles(e.x, e.y - 10, '#F97316', 2, 55);
            if (e.hp <= 0) {
              s.enemies.splice(i, 1);
              continue;
            }
          }
        }

        const dx = p.x - e.x;
        const dy = p.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (Math.abs(dx) > 4) e.facingLeft = dx < 0;

        let speedMult = 1;
        if (e.stunTimer > 0) speedMult = 0;
        else if (e.freezeTimer > 0) speedMult = 0.35;
        else if (e.shockTimer > 0) speedMult = 0.6;

        if (speedMult > 0) {
          if (e.kind === 'delivery_bot') {
            const dir = dist > 260 ? 1 : dist < 175 ? -0.6 : 0.15;
            e.x += (dx / dist) * e.speed * dir * speedMult * dt;
            e.y += (dy / dist) * e.speed * dir * speedMult * dt;
            e.attackTimer = (e.attackTimer ?? 2.6) - dt * speedMult;
            if (e.attackTimer <= 0 && dist < 460) {
              e.attackTimer = 2.7;
              const ang = Math.atan2(dy, dx);
              s.projectiles.push({
                x: e.x,
                y: e.y - 10,
                vx: Math.cos(ang) * 240,
                vy: Math.sin(ang) * 240,
                damage: 11,
                radius: 8,
                life: 2.3,
                pierce: 1,
                hitIds: new Set(),
                kind: 'soup_orb',
              });
            }
          } else if (e.kind === 'coupon_bat') {
            const perpX = -dy / dist;
            const perpY = dx / dist;
            const wave = Math.sin(e.animPhase * 0.7) * 0.55;
            e.x += ((dx / dist) + perpX * wave) * e.speed * speedMult * dt;
            e.y += ((dy / dist) + perpY * wave) * e.speed * speedMult * dt;
          } else {
            e.x += (dx / dist) * e.speed * speedMult * dt;
            e.y += (dy / dist) * e.speed * speedMult * dt;
          }
        }

        // Flying monsters (wraith, coupon_bat) glide over low obstacles; ground monsters collide with obstacles!
        if (e.kind !== 'wraith' && e.kind !== 'coupon_bat' && e.kind !== 'boss') {
          for (const ob of MAP_OBSTACLES) {
            if (ob.blocksEnemy) {
              const res = resolveCircleAABB(e.x, e.y, e.radius * 0.85, ob);
              e.x = res.x;
              e.y = res.y;
            }
          }
        }

        // Soft enemy separation
        for (let j = i - 1; j >= Math.max(0, i - 10); j--) {
          const o = s.enemies[j];
          const sdx = e.x - o.x;
          const sdy = e.y - o.y;
          const sd = Math.hypot(sdx, sdy);
          const minD = (e.radius + o.radius) * 0.72;
          if (sd > 0.1 && sd < minD) {
            const push = (minD - sd) * 0.4;
            e.x += (sdx / sd) * push;
            e.y += (sdy / sd) * push;
          }
        }

        // Boss special attacks
        if (e.kind === 'boss') {
          e.attackTimer = (e.attackTimer ?? 3) - dt;
          if (e.vortexTelegraph && e.vortexTelegraph > 0) {
            e.vortexTelegraph -= dt;
            if (dist < 330 && p.dashTimer <= 0) {
              p.x -= (dx / dist) * 65 * dt;
              p.y -= (dy / dist) * 65 * dt;
            }
          }
          if (e.attackTimer <= 0) {
            const enraged = e.hp < e.maxHp * 0.5;
            e.attackTimer = enraged ? 2.6 : 3.4;
            e.vortexTelegraph = 1.1;
            const orbs = enraged ? 12 : 8;
            const baseA = Math.atan2(dy, dx);
            for (let k = 0; k < orbs; k++) {
              const a = baseA + (k / orbs) * Math.PI * 2;
              s.projectiles.push({
                x: e.x,
                y: e.y,
                vx: Math.cos(a) * (enraged ? 245 : 195),
                vy: Math.sin(a) * (enraged ? 245 : 195),
                damage: 16,
                radius: 9,
                life: 3.0,
                pierce: 1,
                hitIds: new Set(),
                kind: 'enemy_orb',
              });
            }
            s.novas.push({ x: e.x, y: e.y, radius: 20, maxRadius: 175, life: 0.4, maxLife: 0.4, color: '#A855F7' });
            sfx.nova();
          }
        }

        // Contact damage
        if (p.invuln <= 0 && e.stunTimer <= 0 && dist < e.radius + 20) {
          p.hp -= e.damage;
          p.invuln = 0.65;
          s.shake = Math.max(s.shake, 9);
          sfx.hurt();
          spawnParticles(p.x, p.y, '#EF4444', 10, 150);
          s.texts.push({ x: p.x, y: p.y - 36, text: `-${e.damage}`, color: '#F87171', life: 0.75, maxLife: 0.75, scale: 1.2 });
          if (p.hp <= 0) {
            p.hp = 0;
            sfx.gameOver();
            bankRunToMeta(false);
            setPhase('gameover');
            return;
          }
        }
      }

      // Update Dying Enemies (real death animations + pixel KO poofs!)
      for (let i = s.dyingEnemies.length - 1; i >= 0; i--) {
        const d = s.dyingEnemies[i];
        d.elapsed += dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.vx *= 0.88;
        d.vy *= 0.88;

        if (d.kind === 'boss') {
          d.bossBlastTimer = (d.bossBlastTimer ?? 0.2) - dt;
          if (d.bossBlastTimer <= 0) {
            d.bossBlastTimer = 0.22;
            s.poofs.push({
              x: d.x + (Math.random() - 0.5) * 90,
              y: d.y - 20 + (Math.random() - 0.5) * 80,
              scale: 1.45,
              elapsed: 0,
              duration: 0.36,
            });
            s.shake = Math.max(s.shake, 9);
            sfx.nova();
          }
        } else if (!d.poofSpawned && d.elapsed >= d.duration * 0.65) {
          d.poofSpawned = true;
          s.poofs.push({ x: d.x, y: d.y - 10, scale: d.scale * 0.95, elapsed: 0, duration: 0.32 });
        }

        if (d.elapsed >= d.duration) {
          if (d.kind === 'boss' && !endlessRef.current) {
            sfx.victory();
            bankRunToMeta(true);
            setPhase('victory');
          }
          s.dyingEnemies.splice(i, 1);
        }
      }

      // Update Death Poof VFX frames
      for (let i = s.poofs.length - 1; i >= 0; i--) {
        s.poofs[i].elapsed += dt;
        if (s.poofs[i].elapsed >= s.poofs[i].duration) s.poofs.splice(i, 1);
      }

      // Pickups
      for (let i = s.pickups.length - 1; i >= 0; i--) {
        const pk = s.pickups[i];
        pk.bob += dt * 5;
        const dx = p.x - pk.x;
        const dy = p.y - pk.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (pk.magnetized || dist < p.magnetRadius) {
          const pull = pk.magnetized ? 760 : 470 + (1 - dist / p.magnetRadius) * 320;
          pk.x += (dx / dist) * pull * dt;
          pk.y += (dy / dist) * pull * dt;
        }
        if (dist < 28) {
          if (pk.kind === 'bento') {
            p.hp = Math.min(p.maxHp, p.hp + pk.value);
            s.texts.push({ x: p.x, y: p.y - 38, text: `+${pk.value} HP 便當`, color: '#4ADE80', life: 0.9, maxLife: 0.9, scale: 1.05 });
            sfx.coin();
          } else if (pk.kind === 'magnet_orb') {
            s.pickups.forEach((other) => {
              if (other.kind === 'ocoin' || other.kind === 'chest') other.magnetized = true;
            });
            s.texts.push({ x: p.x, y: p.y - 46, text: '🧲 全商圈點數磁鐵爆發！', color: '#38BDF8', life: 1.4, maxLife: 1.4, scale: 1.2 });
            sfx.levelUp();
          } else {
            const coinGain = Math.max(1, Math.round(pk.value * greedMult));
            const xpGain = Math.max(1, Math.round((pk.kind === 'chest' ? 12 : pk.value * 2) * greedMult));
            s.runCoins += coinGain;
            p.xp += xpGain;
            sfx.coin();
            if (pk.kind === 'chest') {
              s.texts.push({ x: p.x, y: p.y - 42, text: `超級寶箱 +${coinGain} Ocoin!`, color: '#FACC15', life: 1.1, maxLife: 1.1, scale: 1.2 });
            }
            if (p.xp >= p.xpNext) {
              p.xp -= p.xpNext;
              p.level += 1;
              p.xpNext = Math.round(p.xpNext * 1.38 + 6);
              s.pickups.splice(i, 1);
              openLevelUpChoices();
              return;
            }
          }
          s.pickups.splice(i, 1);
        }
      }

      // FX updates
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.life -= dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }
      for (let i = s.texts.length - 1; i >= 0; i--) {
        const t = s.texts[i];
        t.life -= dt;
        t.y -= 36 * dt;
        if (t.life <= 0) s.texts.splice(i, 1);
      }
      for (let i = s.bolts.length - 1; i >= 0; i--) {
        s.bolts[i].life -= dt;
        if (s.bolts[i].life <= 0) s.bolts.splice(i, 1);
      }
      for (let i = s.novas.length - 1; i >= 0; i--) {
        const nv = s.novas[i];
        nv.life -= dt;
        nv.radius = nv.maxRadius * (1 - nv.life / nv.maxLife);
        if (nv.life <= 0) s.novas.splice(i, 1);
      }
      for (let i = s.afterimages.length - 1; i >= 0; i--) {
        s.afterimages[i].life -= dt;
        if (s.afterimages[i].life <= 0) s.afterimages.splice(i, 1);
      }

      // Sync React HUD
      s.timers.hudSync -= dt;
      if (s.timers.hudSync <= 0) {
        s.timers.hudSync = 0.08;
        const boss = s.enemies.find((en) => en.kind === 'boss');
        const dashMax = Math.max(0.95, DASH_COOLDOWN_BASE * (1 - m.upgrades.spd * 0.08));
        setHud({
          hp: Math.ceil(p.hp),
          maxHp: p.maxHp,
          xp: p.xp,
          xpNext: p.xpNext,
          level: p.level,
          elapsedSec: s.timers.elapsed,
          kills: s.kills,
          runCoins: s.runCoins,
          combo: s.combo,
          feverTimer: p.feverTimer,
          waveIndex: s.waveIndex,
          districtName: districtNameAt(p.x, p.y),
          dashRatio: Math.max(0, Math.min(1, 1 - p.dashCd / dashMax)),
          bossHp: boss ? Math.max(0, boss.hp) : 0,
          bossMaxHp: boss ? boss.maxHp : 1,
          bossActive: Boolean(boss),
          weapons: { ...s.weapons },
          bannerText: s.bannerText,
        });
      }
    };

    const drawSpriteFrame = (
      ctx: CanvasRenderingContext2D,
      id: SpriteId,
      frameIndex: number,
      cx: number,
      cy: number,
      scaleX: number,
      scaleY: number,
      flipX: boolean,
      alpha = 1,
      rotRad = 0
    ) => {
      const img = spritesRef.current[id];
      const metaInfo = SPRITE_CATALOG[id];
      if (!img) return;
      const fi = Math.abs(Math.floor(frameIndex)) % metaInfo.frameCount;
      const dw = Math.round(metaInfo.frameWidth * scaleX);
      const dh = Math.round(metaInfo.frameHeight * scaleY);
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.translate(Math.round(cx), Math.round(cy));
      if (rotRad !== 0) ctx.rotate(rotRad);
      if (flipX) ctx.scale(-1, 1);
      ctx.drawImage(
        img,
        fi * metaInfo.frameWidth,
        0,
        metaInfo.frameWidth,
        metaInfo.frameHeight,
        -Math.round(dw / 2),
        -Math.round(dh * 0.78),
        dw,
        dh
      );
      ctx.restore();
    };

    const drawObstacleBase = (ctx: CanvasRenderingContext2D, ob: MapObstacle) => {
      // Soft elliptical ground contact shadow under every illustrated prop
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      if (ob.kind === 'arch') {
        ctx.beginPath();
        ctx.ellipse(ob.x + 22, ob.y + ob.h - 4, 24, 10, 0, 0, Math.PI * 2);
        ctx.ellipse(ob.x + ob.w - 22, ob.y + ob.h - 4, 24, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.ellipse(ob.x + ob.w / 2, ob.y + ob.h - 2, ob.w * 0.56, Math.max(12, ob.h * 0.42), 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const drawObstacleCanopy = (ctx: CanvasRenderingContext2D, ob: MapObstacle, playerX: number, playerY: number) => {
      const img = propImgsRef.current[ob.kind];
      if (!img) return;

      const underCanopy =
        playerX > ob.x - 24 &&
        playerX < ob.x + ob.w + 24 &&
        playerY > ob.y - ob.canopyH - 28 &&
        playerY < ob.y + ob.h + 10;

      // Preserve natural prop aspect ratio, anchored cleanly to the obstacle's ground footprint
      let drawW = ob.w * 1.25;
      if (ob.kind === 'stall') drawW = ob.w * 1.32;
      else if (ob.kind === 'pillar') drawW = ob.w * 1.38;
      else if (ob.kind === 'arch') drawW = ob.w * 1.36;
      else if (ob.kind === 'barricade') drawW = ob.w * 1.12;
      const drawH = (drawW * img.height) / Math.max(1, img.width);
      const dx = Math.round(ob.x + ob.w / 2 - drawW / 2);
      const dy = Math.round(ob.y + ob.h - drawH + (ob.kind === 'arch' ? 14 : 10));

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.globalAlpha = underCanopy ? 0.46 : 1;
      ctx.drawImage(img, dx, dy, Math.round(drawW), Math.round(drawH));
      ctx.restore();
    };

    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const cw = Math.max(320, Math.floor(rect.width));
      const ch = Math.max(320, Math.floor(rect.height));
      if (canvas.width !== Math.floor(cw * dpr) || canvas.height !== Math.floor(ch * dpr)) {
        canvas.width = Math.floor(cw * dpr);
        canvas.height = Math.floor(ch * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.imageSmoothingEnabled = false;

      const s = simRef.current;
      const p = s.player;

      const shakeX = s.shake > 0 ? (Math.random() - 0.5) * s.shake : 0;
      const shakeY = s.shake > 0 ? (Math.random() - 0.5) * s.shake : 0;
      const camX = Math.max(0, Math.min(WORLD_W - cw, p.x - cw / 2)) + shakeX;
      const camY = Math.max(0, Math.min(WORLD_H - ch, p.y - ch / 2)) + shakeY;

      ctx.fillStyle = '#0B1220';
      ctx.fillRect(0, 0, cw, ch);

      ctx.save();
      ctx.translate(-Math.round(camX), -Math.round(camY));

      // Draw 2x2 High-Resolution 4-District Ocard Metropolis (3840 x 2160) with crisp HD smoothing
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const nm = stageImgsRef.current.nightmarket;
      const hp = stageImgsRef.current.hotpot;
      const ktv = stageImgsRef.current.ktv;
      if (nm) ctx.drawImage(nm, 0, 0, TILE_W, TILE_H);
      if (hp) ctx.drawImage(hp, TILE_W, 0, TILE_W, TILE_H);
      if (hp) {
        ctx.save();
        ctx.translate(TILE_W, TILE_H);
        ctx.scale(-1, 1);
        ctx.drawImage(hp, 0, 0, TILE_W, TILE_H);
        ctx.restore();
      }
      if (ktv) ctx.drawImage(ktv, TILE_W, TILE_H, TILE_W, TILE_H);
      ctx.restore();

      // Subtle dark glaze for crisp foreground readability
      ctx.fillStyle = 'rgba(8, 12, 22, 0.22)';
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // Glowing crosswalk boulevard seams connecting all 4 districts
      ctx.fillStyle = 'rgba(255, 168, 76, 0.14)';
      ctx.fillRect(TILE_W - 28, 80, 56, WORLD_H - 160);
      ctx.fillRect(80, TILE_H - 28, WORLD_W - 160, 56);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(TILE_W, TILE_H, 120, 0, Math.PI * 2);
      ctx.stroke();

      // Outer world boundary
      ctx.strokeStyle = 'rgba(255, 122, 47, 0.45)';
      ctx.lineWidth = 6;
      ctx.strokeRect(72, 72, WORLD_W - 144, WORLD_H - 144);

      // Draw obstacle ground bases
      for (const ob of MAP_OBSTACLES) {
        drawObstacleBase(ctx, ob);
      }

      // Hotpot burning ground zones
      for (const hz of s.hotpots) {
        const a = Math.min(1, hz.life / 0.8);
        ctx.save();
        ctx.globalAlpha = a * 0.55;
        ctx.fillStyle = '#DC2626';
        ctx.beginPath();
        ctx.ellipse(hz.x, hz.y, hz.radius, hz.radius * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 3;
        ctx.stroke();
        const b1 = ((s.timers.elapsed * 2 + hz.x) % 1) * hz.radius * 0.7;
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(hz.x, hz.y, b1, b1 * 0.7, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Nova shockwaves
      for (const nv of s.novas) {
        const a = Math.max(0, nv.life / nv.maxLife);
        ctx.beginPath();
        ctx.arc(nv.x, nv.y, nv.radius, 0, Math.PI * 2);
        ctx.strokeStyle = nv.color;
        ctx.globalAlpha = a * 0.85;
        ctx.lineWidth = 6 * a + 2;
        ctx.stroke();
        ctx.fillStyle = nv.color;
        ctx.globalAlpha = a * 0.14;
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Pickups
      for (const pk of s.pickups) {
        const by = Math.sin(pk.bob) * 3;
        if (pk.kind === 'ocoin') {
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.arc(pk.x, pk.y + by, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FEF08A';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = '#451A03';
          ctx.font = 'bold 9px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('O', pk.x, pk.y + by + 3);
        } else if (pk.kind === 'bento') {
          ctx.fillStyle = '#22C55E';
          ctx.fillRect(pk.x - 9, pk.y + by - 7, 18, 14);
          ctx.strokeStyle = '#DCFCE7';
          ctx.lineWidth = 2;
          ctx.strokeRect(pk.x - 9, pk.y + by - 7, 18, 14);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(pk.x - 2, pk.y + by - 5, 4, 10);
          ctx.fillRect(pk.x - 5, pk.y + by - 2, 10, 4);
        } else if (pk.kind === 'magnet_orb') {
          ctx.fillStyle = '#0EA5E9';
          ctx.beginPath();
          ctx.arc(pk.x, pk.y + by, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#E0F2FE';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🧲', pk.x, pk.y + by + 4);
        } else {
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(pk.x - 12, pk.y + by - 10, 24, 20);
          ctx.strokeStyle = '#713F12';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(pk.x - 12, pk.y + by - 10, 24, 20);
          ctx.fillStyle = '#FEF9C3';
          ctx.fillRect(pk.x - 3, pk.y + by - 3, 6, 6);
        }
      }

      // Dash afterimages
      for (const ai of s.afterimages) {
        drawSpriteFrame(ctx, ai.spriteId, ai.frame, ai.x, ai.y, 1.12, 1.12, !ai.facingRight, (ai.life / ai.maxLife) * 0.42);
      }

      // 2.5D Y-sorted render list (includes Crates, Enemies, Dying Enemies, Hero, AND Obstacle Canopies for real occlusion!)
      type Drawable = { y: number; draw: () => void };
      const drawables: Drawable[] = [];

      // Supply crates (real illustrated Ocard supply crate sprite!)
      for (const c of s.crates) {
        drawables.push({
          y: c.y,
          draw: () => {
            ctx.fillStyle = 'rgba(0,0,0,0.45)';
            ctx.beginPath();
            ctx.ellipse(c.x, c.y + 10, 22, 9, 0, 0, Math.PI * 2);
            ctx.fill();
            const crateImg = propImgsRef.current.crate;
            if (crateImg) {
              ctx.save();
              ctx.imageSmoothingEnabled = true;
              ctx.imageSmoothingQuality = 'high';
              ctx.drawImage(crateImg, Math.round(c.x - 28), Math.round(c.y - 36), 56, 54);
              if (c.hitFlash > 0) {
                ctx.fillStyle = 'rgba(255,255,255,0.55)';
                ctx.beginPath();
                ctx.arc(c.x, c.y - 10, 24, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.restore();
            }
          },
        });
      }

      // Dying Enemies (REAL per-monster death choreography!)
      for (const d of s.dyingEnemies) {
        drawables.push({
          y: d.y,
          draw: () => {
            const t = Math.min(1, d.elapsed / d.duration);
            let sx = d.scale;
            let sy = d.scale;
            let rot = 0;
            let yOff = 0;
            let alpha = 1 - Math.max(0, (t - 0.55) / 0.45);

            if (d.kind === 'slime') {
              // Squashes flat into a caramel puddle!
              sx = d.scale * (1 + t * 0.75);
              sy = d.scale * Math.max(0.18, 1 - t * 0.85);
              yOff = t * 14;
            } else if (d.kind === 'imp') {
              // Tumbles head-over-heels with dizzy stars!
              rot = (d.facingLeft ? 1 : -1) * t * Math.PI * 2.2;
              yOff = -Math.sin(t * Math.PI) * 34;
            } else if (d.kind === 'wraith' || d.kind === 'coupon_bat') {
              // Spirals & crumples away
              rot = t * Math.PI * 3.0;
              sx = d.scale * (1 - t * 0.65);
              sy = d.scale * (1 - t * 0.65);
              yOff = -t * 18;
            } else if (d.kind === 'delivery_bot') {
              // Tips over & sparks
              rot = (d.facingLeft ? 1 : -1) * Math.min(1.4, t * 2.4);
              yOff = t * 8;
            } else if (d.kind === 'queue_golem') {
              // Crumbles downward into rubble
              sx = d.scale * (1 + t * 0.25);
              sy = d.scale * Math.max(0.25, 1 - t * 0.78);
              yOff = t * 16;
            } else if (d.kind === 'boss') {
              // Shakes violently while exploding!
              sx = d.scale * (1 + Math.sin(t * 45) * 0.06);
              sy = d.scale * (1 - Math.sin(t * 45) * 0.06);
              alpha = 1 - Math.max(0, (t - 0.75) / 0.25);
            }

            drawSpriteFrame(ctx, d.kind, 0, d.x, d.y + yOff, sx, sy, !d.facingLeft, alpha, rot);

            // Initial white KO impact flash
            if (t < 0.22) {
              ctx.fillStyle = `rgba(255,255,255,${(1 - t / 0.22) * 0.75})`;
              ctx.beginPath();
              ctx.arc(d.x, d.y - d.radius * 0.5, d.radius * 0.9, 0, Math.PI * 2);
              ctx.fill();
            }
            if (d.kind === 'imp' && t < 0.7) {
              ctx.font = '14px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText('💫', d.x, d.y + yOff - 32);
            }
          },
        });
      }

      // Live Enemies
      for (const e of s.enemies) {
        drawables.push({
          y: e.y,
          draw: () => {
            ctx.fillStyle = 'rgba(0,0,0,0.48)';
            ctx.beginPath();
            ctx.ellipse(e.x, e.y + 8, e.radius * 0.85, e.radius * 0.32, 0, 0, Math.PI * 2);
            ctx.fill();

            if (e.elite) {
              ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.ellipse(e.x, e.y + 6, e.radius * 1.1, e.radius * 0.48, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
            if (e.kind === 'boss' && e.vortexTelegraph && e.vortexTelegraph > 0) {
              ctx.strokeStyle = 'rgba(168, 85, 247, 0.78)';
              ctx.lineWidth = 3.5;
              ctx.beginPath();
              ctx.arc(e.x, e.y - 20, 68 + Math.sin(s.timers.elapsed * 18) * 12, 0, Math.PI * 2);
              ctx.stroke();
            }

            const hopY =
              e.kind === 'slime'
                ? -Math.abs(Math.sin(e.animPhase * 0.9)) * 10
                : e.kind === 'coupon_bat' || e.kind === 'delivery_bot'
                  ? Math.sin(e.animPhase * 0.8) * 7 - 6
                  : 0;

            const scale =
              e.kind === 'boss'
                ? 1.6
                : e.kind === 'queue_golem'
                  ? 1.22 * (e.elite ? 1.2 : 1)
                  : e.elite
                    ? 1.32
                    : 1.08;
            drawSpriteFrame(ctx, e.kind, e.animPhase, e.x, e.y + hopY, scale, scale, !e.facingLeft, 1);

            if (e.freezeTimer > 0) {
              ctx.strokeStyle = 'rgba(103, 232, 249, 0.85)';
              ctx.fillStyle = 'rgba(103, 232, 249, 0.18)';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(e.x, e.y - e.radius * 0.5, e.radius * 0.95, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
            if (e.shockTimer > 0) {
              ctx.strokeStyle = '#FACC15';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(e.x, e.y - e.radius * 0.5, e.radius * 0.82, 0, Math.PI * 2);
              ctx.stroke();
            }
            if (e.hitFlash > 0) {
              ctx.fillStyle = 'rgba(255,255,255,0.55)';
              ctx.beginPath();
              ctx.arc(e.x, e.y - e.radius * 0.55, e.radius * 0.82, 0, Math.PI * 2);
              ctx.fill();
            }

            const statusBadges: string[] = [];
            if (e.burnTimer > 0) statusBadges.push('🔥');
            if (e.freezeTimer > 0) statusBadges.push('❄️');
            if (e.shockTimer > 0) statusBadges.push('⚡');
            if (e.stunTimer > 0) statusBadges.push('💫');
            if (e.vulnTimer > 0) statusBadges.push('🔻');
            if (statusBadges.length > 0) {
              ctx.font = '12px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(statusBadges.join(''), e.x, e.y - e.radius * 1.9 - 16);
            }

            if (e.kind !== 'boss' && e.hp < e.maxHp) {
              const bw = e.elite || e.kind === 'queue_golem' ? 50 : 34;
              const bx = e.x - bw / 2;
              const by = e.y - e.radius * 1.85 - 8;
              ctx.fillStyle = 'rgba(0,0,0,0.7)';
              ctx.fillRect(bx, by, bw, 5);
              ctx.fillStyle = e.elite ? '#FACC15' : '#EF4444';
              ctx.fillRect(bx + 1, by + 1, Math.max(0, (bw - 2) * (e.hp / e.maxHp)), 3);
            }
          },
        });
      }

      // Hero actor (REAL 4-frame leg-striding hero_run when moving, hero_attack on cast, hero when idle!)
      drawables.push({
        y: p.y,
        draw: () => {
          if (p.feverTimer > 0) {
            ctx.save();
            ctx.strokeStyle = '#FACC15';
            ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(p.x, p.y + 4, 34 + Math.sin(p.animTime * 16) * 4, 15, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }

          ctx.fillStyle = 'rgba(0,0,0,0.52)';
          ctx.beginPath();
          ctx.ellipse(p.x, p.y + 8, 22, 8, 0, 0, Math.PI * 2);
          ctx.fill();

          const moving = Math.hypot(p.vx, p.vy) > 10;
          const isAttacking = p.attackAnimTimer > 0 && !moving;
          const spriteId: SpriteId = moving ? 'hero_run' : isAttacking ? 'hero_attack' : 'hero';
          const frame = moving ? p.animTime * 11 : isAttacking ? p.animTime * 16 : p.animTime * 3.5;
          const blink = p.invuln > 0 && Math.floor(p.invuln * 20) % 2 === 0 ? 0.5 : 1;
          drawSpriteFrame(ctx, spriteId, frame, p.x, p.y, 1.12, 1.12, !p.facingRight, blink);
        },
      });

      // Obstacle Canopies & Overhead Arches sorted into 2.5D Y-depth!
      for (const ob of MAP_OBSTACLES) {
        drawables.push({
          y: ob.kind === 'arch' ? ob.y + ob.h + 40 : ob.y + ob.h,
          draw: () => drawObstacleCanopy(ctx, ob, p.x, p.y),
        });
      }

      drawables.sort((a, b) => a.y - b.y);
      drawables.forEach((d) => d.draw());

      // Death Poof 4-frame pixel VFX
      for (const pf of s.poofs) {
        const fi = Math.min(3, Math.floor((pf.elapsed / pf.duration) * 4));
        drawSpriteFrame(ctx, 'fx_death_poof', fi, pf.x, pf.y, pf.scale, pf.scale, false, 1);
      }

      // 5-Star Laser beams
      for (const lz of s.lasers) {
        const a = Math.max(0, lz.life / lz.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = lz.width * a + 6;
        ctx.beginPath();
        ctx.moveTo(lz.x1, lz.y1);
        ctx.lineTo(lz.x2, lz.y2);
        ctx.stroke();
        ctx.strokeStyle = '#FEF9C3';
        ctx.lineWidth = Math.max(4, lz.width * 0.45 * a);
        ctx.stroke();
        ctx.restore();
      }

      // Orbiting Oboss Tablets
      const orbitLv = s.weapons.oboss_orbit;
      if (orbitLv > 0) {
        const orbCount = orbitLv >= 5 ? 5 : orbitLv >= 4 ? 4 : orbitLv >= 2 ? 3 : 2;
        const orbRadius = orbitLv >= 3 ? 96 : 78;
        for (let i = 0; i < orbCount; i++) {
          const ang = s.timers.orbitAngle + (i / orbCount) * Math.PI * 2;
          const ox = p.x + Math.cos(ang) * orbRadius;
          const oy = p.y + Math.sin(ang) * orbRadius;
          ctx.save();
          ctx.translate(ox, oy);
          ctx.rotate(ang + Math.PI / 2);
          ctx.fillStyle = '#0EA5E9';
          ctx.fillRect(-10, -13, 20, 26);
          ctx.fillStyle = '#E0F2FE';
          ctx.fillRect(-7, -9, 14, 16);
          ctx.strokeStyle = '#7DD3FC';
          ctx.lineWidth = 2;
          ctx.strokeRect(-10, -13, 20, 26);
          ctx.restore();
        }
      }

      // Projectiles
      for (const pr of s.projectiles) {
        if (pr.kind === 'beam') {
          ctx.fillStyle = pr.crit ? '#FACC15' : '#FF7A2F';
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFF7ED';
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, pr.radius * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else if (pr.kind === 'frost_boba') {
          ctx.fillStyle = '#22D3EE';
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ECFEFF';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (pr.kind === 'line_card') {
          ctx.save();
          ctx.translate(pr.x, pr.y);
          ctx.rotate((pr.age ?? 0) * 14);
          ctx.fillStyle = '#22C55E';
          ctx.fillRect(-pr.radius, -pr.radius * 0.65, pr.radius * 2, pr.radius * 1.3);
          ctx.strokeStyle = '#DCFCE7';
          ctx.lineWidth = 2;
          ctx.strokeRect(-pr.radius, -pr.radius * 0.65, pr.radius * 2, pr.radius * 1.3);
          ctx.fillStyle = '#052E16';
          ctx.font = 'bold 8px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('LINE', 0, 3);
          ctx.restore();
        } else if (pr.kind === 'soup_orb') {
          ctx.fillStyle = '#FB923C';
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FEF08A';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          ctx.fillStyle = '#DC2626';
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FCA5A5';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      // Chain Lightning
      for (const bolt of s.bolts) {
        const a = Math.max(0, bolt.life / bolt.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 4;
        ctx.beginPath();
        bolt.points.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else {
            const prev = bolt.points[idx - 1];
            ctx.lineTo((prev.x + pt.x) / 2 + (Math.random() - 0.5) * 18, (prev.y + pt.y) / 2 + (Math.random() - 0.5) * 18);
            ctx.lineTo(pt.x, pt.y);
          }
        });
        ctx.stroke();
        ctx.strokeStyle = '#FEF9C3';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }

      // Particles
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x - pt.size / 2), Math.round(pt.y - pt.size / 2), pt.size, pt.size);
      }
      ctx.globalAlpha = 1;

      // Floating numbers
      for (const t of s.texts) {
        const a = Math.max(0, t.life / t.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = `800 ${Math.round(14 * t.scale)}px "JetBrains Mono", "Noto Sans TC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000000';
        ctx.fillText(t.text, t.x + 1.5, t.y + 1.5);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
        ctx.restore();
      }

      ctx.restore(); // end camera

      // LIVE MINI-MAP RADAR (bottom-left during play!)
      if (phaseRef.current === 'playing' || phaseRef.current === 'paused') {
        const mw = cw < 520 ? 120 : 164;
        const mh = Math.round((mw * WORLD_H) / WORLD_W);
        const mx = 14;
        const my = ch - mh - (cw < 520 ? 52 : 58);

        ctx.save();
        ctx.fillStyle = 'rgba(11, 18, 32, 0.82)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1.5;
        ctx.fillRect(mx, my, mw, mh);
        ctx.strokeRect(mx, my, mw, mh);

        // 4 district dividers
        ctx.strokeStyle = 'rgba(255, 168, 76, 0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(mx + mw / 2, my);
        ctx.lineTo(mx + mw / 2, my + mh);
        ctx.moveTo(mx, my + mh / 2);
        ctx.lineTo(mx + mw, my + mh / 2);
        ctx.stroke();

        // Obstacles on radar
        ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
        for (const ob of MAP_OBSTACLES) {
          ctx.fillRect(mx + (ob.x / WORLD_W) * mw, my + (ob.y / WORLD_H) * mh, Math.max(2, (ob.w / WORLD_W) * mw), Math.max(2, (ob.h / WORLD_H) * mh));
        }
        // Crates
        ctx.fillStyle = '#4ADE80';
        for (const c of s.crates) {
          ctx.fillRect(mx + (c.x / WORLD_W) * mw - 1, my + (c.y / WORLD_H) * mh - 1, 3, 3);
        }
        // Enemies
        for (const e of s.enemies) {
          ctx.fillStyle = e.kind === 'boss' ? '#C084FC' : e.elite ? '#FACC15' : '#EF4444';
          const sz = e.kind === 'boss' ? 5 : e.elite ? 3.5 : 2;
          ctx.fillRect(mx + (e.x / WORLD_W) * mw - sz / 2, my + (e.y / WORLD_H) * mh - sz / 2, sz, sz);
        }
        // Player dot
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(mx + (p.x / WORLD_W) * mw, my + (p.y / WORLD_H) * mh, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Mobile virtual joystick
      if (s.joy.active) {
        ctx.save();
        ctx.strokeStyle = 'rgba(247, 215, 116, 0.45)';
        ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s.joy.originX, s.joy.originY, 46, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 122, 47, 0.85)';
        ctx.beginPath();
        ctx.arc(s.joy.originX + s.joy.dx * 34, s.joy.originY + s.joy.dy * 34, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    };

    const loop = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      if (phaseRef.current === 'playing') step(dt);
      render();
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [bankRunToMeta, openLevelUpChoices]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phaseRef.current !== 'playing') return;
    const rect = e.currentTarget.getBoundingClientRect();
    simRef.current.joy = { active: true, pointerId: e.pointerId, originX: e.clientX - rect.left, originY: e.clientY - rect.top, dx: 0, dy: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const joy = simRef.current.joy;
    if (!joy.active || joy.pointerId !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = e.clientX - rect.left - joy.originX;
    const ry = e.clientY - rect.top - joy.originY;
    const dist = Math.hypot(rx, ry);
    if (dist > 4) {
      const clamped = Math.min(dist, 46) / 46;
      joy.dx = (rx / dist) * clamped;
      joy.dy = (ry / dist) * clamped;
    } else {
      joy.dx = 0;
      joy.dy = 0;
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const joy = simRef.current.joy;
    if (joy.pointerId === e.pointerId) {
      joy.active = false;
      joy.dx = 0;
      joy.dy = 0;
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    sfx.muted = next;
  };

  const buyMetaUpgrade = (key: keyof MetaSave['upgrades'], cost: number) => {
    setMeta((prev) => {
      if (prev.ocoins < cost || prev.upgrades[key] >= 5) return prev;
      sfx.levelUp();
      return {
        ...prev,
        ocoins: prev.ocoins - cost,
        upgrades: { ...prev.upgrades, [key]: prev.upgrades[key] + 1 },
      };
    });
  };

  const activeWeaponEntries = (Object.keys(UPGRADE_DEFS) as UpgradeId[]).filter((id) => hud.weapons[id] > 0);
  const catalogSprites = (Object.values(SPRITE_CATALOG) as (typeof SPRITE_CATALOG)[SpriteId][]).filter((s) => s.showInCatalog);

  return (
    <div className="fixed inset-0 w-screen h-[100dvh] bg-[#0B1220] text-[#EDE8DD] overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="w-full h-full block touch-none"
      />

      {/* IN-GAME HUD */}
      {(phase === 'playing' || phase === 'levelup' || phase === 'paused') && (
        <>
          <div className="pointer-events-none absolute top-[max(0.75rem,env(safe-area-inset-top))] left-3 right-3 sm:left-5 sm:right-5 flex items-start justify-between gap-2 z-10">
            <div className="w-[220px] sm:w-[275px] bg-[#0B1220]/82 backdrop-blur-md border border-white/10 rounded-2xl p-2.5 sm:p-3 space-y-1.5 shadow-lg">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-[#F87171] font-bold">HP {hud.hp}/{hud.maxHp}</span>
                <span className="text-[#F7D774] font-bold">LV.{hud.level}</span>
              </div>
              <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-[#EF4444] to-[#FB923C] transition-all duration-150" style={{ width: `${Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100))}%` }} />
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-[#FACC15] to-[#38BDF8] transition-all duration-150" style={{ width: `${Math.max(0, Math.min(100, (hud.xp / hud.xpNext) * 100))}%` }} />
              </div>
              <div className="flex flex-wrap gap-1 pt-0.5">
                {activeWeaponEntries.map((id) => {
                  const def = UPGRADE_DEFS[id];
                  return (
                    <span key={id} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-white/10 text-[10px] font-mono text-white">
                      <span>{def.icon}</span>
                      <span className="text-[#F7D774]">{hud.weapons[id]}</span>
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="hidden sm:flex flex-col items-center bg-[#0B1220]/82 backdrop-blur-md border border-white/10 rounded-2xl px-5 py-2 shadow-lg">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xl font-bold text-white tabular-nums leading-none">{formatTime(hud.elapsedSec)}</span>
                {hud.feverTimer > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#FACC15]/25 border border-[#FACC15] text-[10px] font-mono font-bold text-[#FEF08A] animate-pulse">
                    🔥 FEVER {hud.feverTimer.toFixed(1)}s
                  </span>
                )}
              </div>
              <span className="text-[11px] text-[#FFA066] font-medium mt-1">
                {hud.districtName} · WAVE {hud.waveIndex + 1}
              </span>
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <div className="bg-[#0B1220]/82 backdrop-blur-md border border-white/10 rounded-2xl px-3 py-2 flex items-center gap-3 text-xs font-mono shadow-lg">
                <span className="inline-flex items-center gap-1 text-[#E6E0D2]">
                  <Skull className="w-3.5 h-3.5 text-[#F87171]" />
                  {hud.kills}
                </span>
                <span className="inline-flex items-center gap-1 text-[#FACC15]">
                  <Coins className="w-3.5 h-3.5" />
                  {hud.runCoins}
                </span>
                {hud.combo >= 3 && (
                  <span className="inline-flex items-center gap-0.5 text-[#FB923C] font-bold">
                    <Flame className="w-3.5 h-3.5" />
                    {hud.combo}x
                  </span>
                )}
              </div>
              <button type="button" onClick={toggleMute} aria-label={muted ? '開啟音效' : '靜音'} className="p-2.5 rounded-xl bg-[#0B1220]/85 border border-white/15 text-white hover:bg-white/15 cursor-pointer">
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button type="button" onClick={() => setPhase((cur) => (cur === 'paused' ? 'playing' : 'paused'))} aria-label="暫停" className="p-2.5 rounded-xl bg-[#0B1220]/85 border border-white/15 text-white hover:bg-white/15 cursor-pointer">
                {phase === 'paused' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {hud.bossActive && (
            <div className="pointer-events-none absolute top-[92px] sm:top-[82px] left-1/2 -translate-x-1/2 w-[88%] max-w-[500px] bg-[#1A0B2E]/90 border border-[#A855F7]/60 rounded-2xl px-4 py-2.5 shadow-xl z-10">
              <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                <span className="text-[#E9D5FF]">👾 BOSS｜抽成黑洞魔王（35% 抽成掠奪者）</span>
                <span className="font-mono text-[#F87171]">{hud.bossHp}/{hud.bossMaxHp}</span>
              </div>
              <div className="h-2.5 rounded-full bg-black/60 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-[#9333EA] via-[#EC4899] to-[#EF4444] transition-all duration-100" style={{ width: `${Math.max(0, Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100))}%` }} />
              </div>
            </div>
          )}

          {hud.bannerText && (
            <div className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 px-6 py-3 rounded-2xl bg-[#0B1220]/90 border border-[#FF7A2F]/60 text-center shadow-2xl z-10">
              <p className="font-serif text-xl sm:text-2xl font-bold text-[#F7D774]">{hud.bannerText}</p>
              <p className="text-xs sm:text-sm text-[#E6E0D2] mt-1">{WAVES[hud.waveIndex]?.subtitle}</p>
            </div>
          )}

          <div className="pointer-events-none absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-3 right-3 sm:left-5 sm:right-5 flex items-end justify-between z-10">
            <div className="hidden sm:block bg-[#0B1220]/78 backdrop-blur-sm border border-white/10 rounded-xl px-3 py-1.5 text-[11px] font-mono text-[#9A9384]">
              WASD 奔跑 · SPACE 衝刺 · 躲攤車柱子可擋子彈 · 擊破 🎁 拿補血/磁鐵
            </div>
            <div className="sm:hidden bg-[#0B1220]/78 border border-white/10 rounded-xl px-2.5 py-1 text-[10px] text-[#C9C2B4]">
              {hud.districtName} · {formatTime(hud.elapsedSec)}
            </div>

            <button
              type="button"
              onClick={triggerDash}
              disabled={hud.dashRatio < 1}
              className={`pointer-events-auto relative inline-flex items-center gap-1.5 px-5 py-3 rounded-2xl font-mono text-xs sm:text-sm font-bold border transition-all cursor-pointer ${
                hud.dashRatio >= 1
                  ? 'bg-[#FF7A2F] text-[#1C1917] border-[#FDBA74] shadow-[0_0_24px_rgba(255,122,47,0.5)] active:scale-95'
                  : 'bg-[#0B1220]/85 text-[#9A9384] border-white/15'
              }`}
            >
              <Zap className="w-4 h-4" />
              <span>{hud.dashRatio >= 1 ? '衝刺 DASH' : `${Math.round(hud.dashRatio * 100)}%`}</span>
            </button>
          </div>
        </>
      )}

      {/* TITLE / LOBBY OVERLAY */}
      {phase === 'title' && (
        <div className="absolute inset-0 bg-[#0B1220]/84 backdrop-blur-xs overflow-y-auto flex flex-col justify-between p-4 sm:p-8 lg:p-10 z-20">
          <div className="w-full max-w-[1180px] mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {onBackToTravel && (
                <button type="button" onClick={onBackToTravel} className="game-chip inline-flex items-center gap-1.5 px-3 py-1.5 text-xs bg-white/5 hover:bg-white/10 text-[#C9C2B4] hover:text-white cursor-pointer">
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>回九州攻略</span>
                </button>
              )}
              <span className="px-2.5 py-1 rounded-full text-[11px] font-mono tracking-wider bg-[#FF7A2F]/20 text-[#FFA066] border border-[#FF7A2F]/40">
                OCARD ROGUELITE · 3840×2160 四大商圈大都會
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F59E0B]/15 border border-[#F59E0B]/35 text-[#FDE68A] text-xs font-mono">
                <Coins className="w-3.5 h-3.5 text-[#FACC15]" />
                <span>錢包 {meta.ocoins} Ocoin</span>
              </div>
              <button type="button" onClick={() => setShowCatalog(true)} className="game-chip inline-flex items-center gap-1.5 px-3 py-1.5 text-xs bg-white/10 hover:bg-white/15 text-[#E6E0D2] cursor-pointer">
                <Sparkles className="w-3.5 h-3.5 text-[#F7D774]" />
                <span>ASF 像素圖鑑</span>
              </button>
              <button type="button" onClick={toggleMute} aria-label={muted ? '開啟音效' : '靜音'} className="game-chip p-2 bg-white/10 hover:bg-white/15 text-[#E6E0D2] cursor-pointer">
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="w-full max-w-[1180px] mx-auto my-auto py-5 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1 rounded-full bg-[#FF7A2F]/15 border border-[#FF7A2F]/40 text-xs text-[#FFA066] font-mono">
                <span>4 倍大 2×2 無縫大都會</span>
                <span>·</span>
                <span>2.5D 攤車掩體＆拱門遮蔽</span>
                <span>·</span>
                <span>真實跑步＆陣亡動畫</span>
              </div>

              <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#F7D774] leading-[1.15]">
                OCARD RUSH
                <span className="block text-xl sm:text-2xl text-white/95 font-semibold mt-1.5">
                  點數生活圈倖存者 · 商圈大亂鬥
                </span>
              </h1>

              <p className="text-sm text-[#D6CFC2] leading-relaxed max-w-[58ch]">
                在橫跨夜市美食廣場、火鍋燒肉街、炭火串燒街與星級飯店 KTV 的 3840×2160 大地圖自由探索！
                躲在攤車與金柱後阻擋遠程湯彈、鑽過燈籠拱門風箏怪群、擊破補給木箱觸發全場磁鐵，
                搭配 9 大 Ocard 技能狀態擊潰<strong className="text-[#E9D5FF]">抽成黑洞魔王</strong>！
              </p>

              <div className="flex flex-wrap items-end gap-2.5 pt-1">
                {(['hero_run', 'wraith', 'slime', 'imp', 'delivery_bot', 'coupon_bat', 'queue_golem', 'boss'] as SpriteId[]).map((id) => (
                  <img
                    key={id}
                    src={SPRITE_CATALOG[id].idle}
                    alt={SPRITE_CATALOG[id].name}
                    title={SPRITE_CATALOG[id].name}
                    style={{ imageRendering: 'pixelated' }}
                    className={id === 'boss' ? 'h-16 sm:h-20 w-auto' : id === 'queue_golem' ? 'h-14 sm:h-16 w-auto' : 'h-12 sm:h-14 w-auto'}
                  />
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={!assetsReady}
                  onClick={startNewRun}
                  className="btn-gold inline-flex items-center gap-2.5 px-7 py-3.5 rounded-2xl text-base font-bold shadow-[0_0_32px_rgba(247,215,116,0.35)] active:scale-95 transition-transform cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>{assetsReady ? '開始營業防禦戰' : '載入像素精靈與場景中…'}</span>
                </button>

                {meta.runs > 0 && (
                  <div className="flex items-center gap-3 text-xs font-mono text-[#9A9384] bg-[#0B1220]/75 border border-white/10 rounded-xl px-4 py-3">
                    <span>最高分 <strong className="text-[#F7D774]">{meta.bestScore.toLocaleString()}</strong></span>
                    <span>·</span>
                    <span>討伐魔王 <strong className="text-[#E9D5FF]">{meta.bossKills}</strong> 次</span>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-3xl bg-[#111A2E]/92 backdrop-blur-md border border-white/12 p-5 space-y-3.5 shadow-2xl">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#F7D774] flex items-center gap-1.5">
                  <Shield className="w-4 h-4" />
                  <span>Ocard 點數永久強化商店</span>
                </h2>
                <span className="font-mono text-xs text-[#FACC15] font-bold">🪙 {meta.ocoins}</span>
              </div>

              <div className="space-y-2.5">
                {META_UPGRADE_CONFIG.map((cfg) => {
                  const lv = meta.upgrades[cfg.key];
                  const maxed = lv >= 5;
                  const cost = cfg.baseCost + lv * cfg.stepCost;
                  const canBuy = !maxed && meta.ocoins >= cost;
                  return (
                    <div key={cfg.key} className="rounded-xl bg-[#0B1220]/90 border border-white/10 px-3.5 py-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span>{cfg.icon}</span>
                          <span className="text-xs font-semibold text-white">{cfg.name}</span>
                          <span className="font-mono text-[10px] text-[#FFA066]">Lv.{lv}/5</span>
                        </div>
                        <p className="text-[11px] text-[#9A9384] mt-0.5">{cfg.desc}</p>
                      </div>
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => buyMetaUpgrade(cfg.key, cost)}
                        className={`shrink-0 px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition-all cursor-pointer ${
                          maxed
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : canBuy
                              ? 'bg-[#F59E0B] text-[#1C1917] hover:bg-[#FBBF24]'
                              : 'bg-white/5 text-[#64748B] border border-white/10'
                        }`}
                      >
                        {maxed ? 'MAX' : `🪙 ${cost}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="w-full max-w-[1180px] mx-auto flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#9A9384] border-t border-white/10 pt-3">
            <span>左下角附即時雷達小地圖（藍=你 · 紅=怪物 · 黃=菁英 · 綠=補給箱 · 紫=魔王）</span>
            <span>Sprite & Map Pipeline: 0x0funky/agent-sprite-forge</span>
          </div>
        </div>
      )}

      {/* ASF PIXEL CATALOG MODAL */}
      {showCatalog && (
        <div className="absolute inset-0 bg-[#0B1220]/90 backdrop-blur-md flex items-center justify-center p-4 z-40" onClick={() => setShowCatalog(false)}>
          <div className="w-full max-w-[960px] max-h-[88dvh] overflow-y-auto rounded-3xl bg-[#111A2E] border border-white/15 p-5 sm:p-6 shadow-2xl space-y-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-mono text-[#F7D774]">AGENT-SPRITE-FORGE · finish_frames.py hibit + hibit_plate.py</p>
                <h2 className="font-serif text-xl font-bold text-white mt-0.5">真像素角色動作＆四大商圈場景圖鑑</h2>
              </div>
              <button type="button" onClick={() => setShowCatalog(false)} className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs text-white cursor-pointer">關閉</button>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
              {catalogSprites.map((sp) => (
                <div key={sp.id} className="rounded-xl bg-[#0B1220] border border-white/10 p-2.5 flex flex-col items-center text-center">
                  <div className="h-20 flex items-end justify-center mb-1.5">
                    <img src={sp.idle} alt={sp.name} style={{ imageRendering: 'pixelated' }} className="max-h-20 w-auto object-contain" />
                  </div>
                  <p className="text-xs font-semibold text-white">{sp.name}</p>
                  <p className="text-[10px] text-[#9A9384] mt-0.5">{sp.role}</p>
                  <p className="text-[10px] font-mono text-[#FFA066] mt-1">{sp.frameWidth}×{sp.frameHeight} · {sp.colors}色</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-white/10">
              {(Object.values(STAGES) as (typeof STAGES)[ConcreteStageId][]).map((st) => (
                <div key={st.id} className="rounded-xl bg-[#0B1220] border border-white/10 overflow-hidden">
                  <img src={st.image} alt={st.name} style={{ imageRendering: 'pixelated' }} className="w-full aspect-video object-cover" />
                  <div className="p-2.5">
                    <p className="text-xs font-bold text-white">{st.name}</p>
                    <p className="text-[10px] font-mono text-[#9A9384] mt-0.5">{st.subtitle} · 36色 hibit_plate</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* LEVEL UP 3-CHOICE OVERLAY */}
      {phase === 'levelup' && (
        <div className="absolute inset-0 bg-[#0B1220]/84 backdrop-blur-md p-4 sm:p-6 flex flex-col items-center justify-center z-30">
          <p className="font-mono text-xs tracking-widest text-[#FACC15] mb-1">LEVEL UP · LV.{hud.level}</p>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-white mb-5">選擇一項 Ocard 經營神力</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-[880px]">
            {levelChoices.map((id, idx) => {
              const def = UPGRADE_DEFS[id];
              const curLv = hud.weapons[id] ?? 0;
              const nextLv = curLv + 1;
              return (
                <button key={id} type="button" onClick={() => pickUpgrade(id)} className="group text-left rounded-2xl bg-[#111A2E] hover:bg-[#192642] border border-white/15 hover:border-[#F7D774] p-5 flex flex-col justify-between gap-3 transition-all active:scale-[0.98] cursor-pointer shadow-xl">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-3xl">{def.icon}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold" style={{ backgroundColor: `${def.color}25`, color: def.color, border: `1px solid ${def.color}66` }}>
                        {curLv === 0 ? 'NEW!' : nextLv === 5 ? '覺醒 LV.5' : `LV.${curLv} → ${nextLv}`}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-white group-hover:text-[#F7D774]">{def.name}</h3>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className="text-[11px] font-mono text-[#9A9384]">{def.tag}</span>
                      {def.statusLabel && <span className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-mono text-[#FEF08A]">{def.statusLabel}</span>}
                    </div>
                    <p className="text-xs text-[#E6E0D2] leading-relaxed mt-2.5">{def.descByLevel[Math.min(curLv, def.descByLevel.length - 1)]}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-white/10 text-[11px] font-mono text-[#9A9384]">
                    <span>點擊裝備</span>
                    <span className="hidden sm:inline px-1.5 py-0.5 rounded bg-white/10 text-white">[{idx + 1}]</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* PAUSE OVERLAY */}
      {phase === 'paused' && (
        <div className="absolute inset-0 bg-[#0B1220]/82 backdrop-blur-sm flex flex-col items-center justify-center gap-4 p-6 z-30">
          <h2 className="font-serif text-3xl font-bold text-[#F7D774]">營業暫停中</h2>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={() => setPhase('playing')} className="btn-gold inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold cursor-pointer">
              <Play className="w-4 h-4 fill-current" />
              <span>繼續戰鬥</span>
            </button>
            <button type="button" onClick={() => setPhase('title')} className="game-chip px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-sm text-white cursor-pointer">回大廳商店</button>
            {onBackToTravel && (
              <button type="button" onClick={onBackToTravel} className="game-chip px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-sm text-[#C9C2B4] cursor-pointer">回九州攻略</button>
            )}
          </div>
        </div>
      )}

      {/* VICTORY / GAME OVER OVERLAY */}
      {(phase === 'victory' || phase === 'gameover') && (
        <div className="absolute inset-0 bg-[#0B1220]/88 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center z-30">
          <div className="max-w-[460px] w-full rounded-3xl bg-[#111A2E] border border-white/15 p-6 sm:p-7 shadow-2xl space-y-4">
            {phase === 'victory' ? (
              <>
                <Trophy className="w-12 h-12 text-[#FACC15] mx-auto" />
                <h2 className="font-serif text-3xl font-bold text-[#F7D774]">點數生活圈守護成功！</h2>
                <p className="text-xs text-[#C9C2B4] leading-relaxed">
                  你擊潰了 35% 抽成黑洞魔王，成功捍衛全台 6,600+ 合作店家的零抽成防線與 77% 熟客回流奇蹟！
                  <br />
                  <span className="text-[#FACC15] font-mono">通關額外獎勵：+40 Ocoin</span>
                </p>
              </>
            ) : (
              <>
                <Skull className="w-12 h-12 text-[#F87171] mx-auto" />
                <h2 className="font-serif text-3xl font-bold text-white">尖峰人潮淹沒了店面…</h2>
                <p className="text-xs text-[#C9C2B4]">本局收集的 Ocoin 已全部匯入永久錢包，快去點數商店強化裝備再戰！</p>
              </>
            )}

            <div className="grid grid-cols-3 gap-2.5 pt-1">
              <div className="rounded-xl bg-[#0B1220] border border-white/10 p-3">
                <p className="text-[10px] font-mono text-[#9A9384]">存活時間</p>
                <p className="font-mono text-base font-bold text-white mt-0.5">{formatTime(hud.elapsedSec)}</p>
              </div>
              <div className="rounded-xl bg-[#0B1220] border border-white/10 p-3">
                <p className="text-[10px] font-mono text-[#9A9384]">擊敗怪物</p>
                <p className="font-mono text-base font-bold text-[#F87171] mt-0.5">{hud.kills}</p>
              </div>
              <div className="rounded-xl bg-[#0B1220] border border-white/10 p-3">
                <p className="text-[10px] font-mono text-[#9A9384]">獲得 Ocoin</p>
                <p className="font-mono text-base font-bold text-[#FACC15] mt-0.5">+{hud.runCoins + (phase === 'victory' ? 40 : 0)}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              {phase === 'victory' && (
                <button
                  type="button"
                  onClick={() => {
                    setEndlessMode(true);
                    simRef.current.player.hp = simRef.current.player.maxHp;
                    simRef.current.bannerText = 'ENDLESS｜無盡尖峰模式開啟！';
                    simRef.current.timers.bannerTimer = 3.0;
                    setPhase('playing');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-purple-500/25 hover:bg-purple-500/35 border border-purple-400/50 text-purple-200 text-xs font-bold cursor-pointer"
                >
                  繼續無盡模式
                </button>
              )}
              <button type="button" onClick={startNewRun} className="btn-gold inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer">
                <RotateCcw className="w-4 h-4" />
                <span>再戰一局</span>
              </button>
              <button type="button" onClick={() => setPhase('title')} className="game-chip px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-sm text-white cursor-pointer">點數商店</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
