export type SpriteId =
  | 'hero'
  | 'hero_run'
  | 'hero_attack'
  | 'wraith'
  | 'slime'
  | 'imp'
  | 'delivery_bot'
  | 'coupon_bat'
  | 'queue_golem'
  | 'boss'
  | 'fx_death_poof';

export type EnemyKind =
  | 'wraith'
  | 'slime'
  | 'imp'
  | 'delivery_bot'
  | 'coupon_bat'
  | 'queue_golem'
  | 'boss';

export interface SpriteMeta {
  id: SpriteId;
  name: string;
  role: string;
  sheet: string;
  idle: string;
  frameWidth: number;
  frameHeight: number;
  frameCount: number;
  colors: number;
  outline: string;
  showInCatalog?: boolean;
}

export const SPRITE_CATALOG: Record<SpriteId, SpriteMeta> = {
  hero: {
    id: 'hero',
    name: 'Ocard 店長騎士（待機）',
    role: '主角 · 商米 POS 法杖',
    sheet: './sprites/ocard/hero_sheet.png',
    idle: './sprites/ocard/hero_idle.png',
    frameWidth: 67,
    frameHeight: 70,
    frameCount: 4,
    colors: 24,
    outline: '#350800',
    showInCatalog: true,
  },
  hero_run: {
    id: 'hero_run',
    name: '店長騎士（真實奔跑）',
    role: '主角動作 · 4 幀跨步跑',
    sheet: './sprites/ocard/hero_run_sheet.png',
    idle: './sprites/ocard/hero_run_idle.png',
    frameWidth: 69,
    frameHeight: 67,
    frameCount: 4,
    colors: 25,
    outline: '#350800',
    showInCatalog: true,
  },
  hero_attack: {
    id: 'hero_attack',
    name: '店長騎士（施法攻擊）',
    role: '主角動作 · POS 掃描突刺',
    sheet: './sprites/ocard/hero_attack_sheet.png',
    idle: './sprites/ocard/hero_attack_idle.png',
    frameWidth: 85,
    frameHeight: 66,
    frameCount: 4,
    colors: 23,
    outline: '#350800',
    showInCatalog: true,
  },
  wraith: {
    id: 'wraith',
    name: '紙本集點卡怨靈',
    role: '漂浮追擊 · 舊時代怨念',
    sheet: './sprites/ocard/wraith_sheet.png',
    idle: './sprites/ocard/wraith_idle.png',
    frameWidth: 64,
    frameHeight: 59,
    frameCount: 4,
    colors: 17,
    outline: '#231806',
    showInCatalog: true,
  },
  slime: {
    id: 'slime',
    name: '手搖漏單史萊姆',
    role: '彈跳近戰 · 尖峰爆單怪',
    sheet: './sprites/ocard/slime_sheet.png',
    idle: './sprites/ocard/slime_idle.png',
    frameWidth: 52,
    frameHeight: 52,
    frameCount: 4,
    colors: 16,
    outline: '#271703',
    showInCatalog: true,
  },
  imp: {
    id: 'imp',
    name: '尖峰奧客小惡魔',
    role: '4 幀狂奔 · 暴躁催單怪',
    sheet: './sprites/ocard/imp_sheet.png',
    idle: './sprites/ocard/imp_idle.png',
    frameWidth: 55,
    frameHeight: 52,
    frameCount: 4,
    colors: 19,
    outline: '#390204',
    showInCatalog: true,
  },
  delivery_bot: {
    id: 'delivery_bot',
    name: '外送延遲機器人',
    role: '遠程射擊 · 熱湯砲台怪',
    sheet: './sprites/ocard/delivery_bot_sheet.png',
    idle: './sprites/ocard/delivery_bot_idle.png',
    frameWidth: 68,
    frameHeight: 63,
    frameCount: 4,
    colors: 23,
    outline: '#0d2e26',
    showInCatalog: true,
  },
  coupon_bat: {
    id: 'coupon_bat',
    name: '過期優惠券蝙蝠',
    role: '俯衝群體 · 50% OFF 翼魔',
    sheet: './sprites/ocard/coupon_bat_sheet.png',
    idle: './sprites/ocard/coupon_bat_idle.png',
    frameWidth: 74,
    frameHeight: 62,
    frameCount: 4,
    colors: 19,
    outline: '#380909',
    showInCatalog: true,
  },
  queue_golem: {
    id: 'queue_golem',
    name: '排隊人龍巨石像',
    role: '4 幀踏步 · 紅龍柱坦克',
    sheet: './sprites/ocard/queue_golem_sheet.png',
    idle: './sprites/ocard/queue_golem_idle.png',
    frameWidth: 73,
    frameHeight: 76,
    frameCount: 4,
    colors: 22,
    outline: '#1a1a1f',
    showInCatalog: true,
  },
  boss: {
    id: 'boss',
    name: '抽成黑洞魔王',
    role: 'BOSS · 35% 抽成掠奪者',
    sheet: './sprites/ocard/boss_sheet.png',
    idle: './sprites/ocard/boss_idle.png',
    frameWidth: 101,
    frameHeight: 101,
    frameCount: 4,
    colors: 29,
    outline: '#330912',
    showInCatalog: true,
  },
  fx_death_poof: {
    id: 'fx_death_poof',
    name: '擊破星爆特效',
    role: 'VFX · 4 幀像素陣亡煙霧',
    sheet: './sprites/ocard/fx_death_poof_sheet.png',
    idle: './sprites/ocard/fx_death_poof_idle.png',
    frameWidth: 64,
    frameHeight: 62,
    frameCount: 4,
    colors: 4,
    outline: 'none',
    showInCatalog: false,
  },
};

export type ConcreteStageId = 'nightmarket' | 'hotpot' | 'ktv';

export interface StageDef {
  id: ConcreteStageId;
  name: string;
  subtitle: string;
  image: string;
  accent: string;
}

export const STAGES: Record<ConcreteStageId, StageDef> = {
  nightmarket: {
    id: 'nightmarket',
    name: '夜市美食廣場',
    subtitle: '西北區 · 手搖飲與人氣攤販',
    image: './sprites/ocard/arena_nightmarket.png',
    accent: '#F59E0B',
  },
  hotpot: {
    id: 'hotpot',
    name: '火鍋燒肉繁華街',
    subtitle: '東北＆西南區 · 炭火與麻辣街廓',
    image: './sprites/ocard/arena_hotpot.png',
    accent: '#EF4444',
  },
  ktv: {
    id: 'ktv',
    name: '星級飯店＆霓虹 KTV 殿堂',
    subtitle: '東南區 · 魔王決戰 VIP 大廳',
    image: './sprites/ocard/arena_ktv.png',
    accent: '#A855F7',
  },
};

export type ObstacleKind = 'stall' | 'pillar' | 'barricade' | 'arch';

export interface MapObstacle {
  id: string;
  kind: ObstacleKind;
  x: number; // left of collision box
  y: number; // top of collision box
  w: number;
  h: number;
  canopyH: number; // visual height above collision box for 2.5D occlusion
  label: string;
  color: string;
  accent: string;
  blocksPlayer: boolean;
  blocksEnemy: boolean;
  blocksEnemyBullets: boolean;
}

// 4-District Ocard Metropolis (3840 x 2160) tactical obstacles & overhead cover
export const MAP_OBSTACLES: MapObstacle[] = [
  // District 1 (Top-Left: Night Market 0..1920, 0..1080)
  { id: 'nm-stall-1', kind: 'stall', x: 480, y: 340, w: 150, h: 74, canopyH: 52, label: '手搖飲吧台', color: '#9A3412', accent: '#FDBA74', blocksPlayer: true, blocksEnemy: true, blocksEnemyBullets: true },
  { id: 'nm-stall-2', kind: 'stall', x: 1260, y: 680, w: 150, h: 74, canopyH: 52, label: '鹽酥雞攤車', color: '#92400E', accent: '#FDE047', blocksPlayer: true, blocksEnemy: true, blocksEnemyBullets: true },
  { id: 'nm-arch-1', kind: 'arch', x: 860, y: 470, w: 210, h: 68, canopyH: 76, label: '夜市燈籠拱門', color: '#B91C1C', accent: '#FACC15', blocksPlayer: false, blocksEnemy: false, blocksEnemyBullets: false },
  { id: 'nm-bar-1', kind: 'barricade', x: 520, y: 740, w: 140, h: 32, canopyH: 22, label: '排隊紅龍', color: '#7F1D1D', accent: '#F59E0B', blocksPlayer: true, blocksEnemy: true, blocksEnemyBullets: false },

  // District 2 (Top-Right: Hotpot & Yakiniku 1920..3840, 0..1080)
  { id: 'hp-pillar-1', kind: 'pillar', x: 2420, y: 340, w: 68, h: 64, canopyH: 78, label: '紅木燈柱', color: '#7F1D1D', accent: '#FCA5A5', blocksPlayer: true, blocksEnemy: true, blocksEnemyBullets: true },
  { id: 'hp-pillar-2', kind: 'pillar', x: 3260, y: 340, w: 68, h: 64, canopyH: 78, label: '紅木燈柱', color: '#7F1D1D', accent: '#FCA5A5', blocksPlayer: true, blocksEnemy: true, blocksEnemyBullets: true },
  { id: 'hp-stall-1', kind: 'stall', x: 2780, y: 500, w: 170, h: 78, canopyH: 54, label: '鴛鴦鍋主灶', color: '#991B1B', accent: '#FB923C', blocksPlayer: true, blocksEnemy: true, blocksEnemyBullets: true },
  { id: 'hp-arch-1', kind: 'arch', x: 2770, y: 200, w: 200, h: 66, canopyH: 74, label: '燒肉巷牌樓', color: '#9A3412', accent: '#FACC15', blocksPlayer: false, blocksEnemy: false, blocksEnemyBullets: false },
  { id: 'hp-bar-1', kind: 'barricade', x: 2440, y: 760, w: 160, h: 32, canopyH: 22, label: '候位隔欄', color: '#78350F', accent: '#FBBF24', blocksPlayer: true, blocksEnemy: true, blocksEnemyBullets: false },

  // District 3 (Bottom-Left: South Grill Street 0..1920, 1080..2160)
  { id: 'sg-stall-1', kind: 'stall', x: 520, y: 1460, w: 160, h: 74, canopyH: 52, label: '炭火串燒攤', color: '#7C2D12', accent: '#FB923C', blocksPlayer: true, blocksEnemy: true, blocksEnemyBullets: true },
  { id: 'sg-pillar-1', kind: 'pillar', x: 1180, y: 1420, w: 68, h: 64, canopyH: 78, label: '商圈石柱', color: '#334155', accent: '#CBD5E1', blocksPlayer: true, blocksEnemy: true, blocksEnemyBullets: true },
  { id: 'sg-arch-1', kind: 'arch', x: 860, y: 1680, w: 220, h: 70, canopyH: 76, label: '美食街天棚', color: '#1E3A8A', accent: '#38BDF8', blocksPlayer: false, blocksEnemy: false, blocksEnemyBullets: false },
  { id: 'sg-bar-1', kind: 'barricade', x: 1320, y: 1780, w: 150, h: 32, canopyH: 22, label: '外送取餐架', color: '#0F766E', accent: '#5EEAD4', blocksPlayer: true, blocksEnemy: true, blocksEnemyBullets: false },

  // District 4 (Bottom-Right: 5-Star Hotel & Neon KTV 1920..3840, 1080..2160)
  { id: 'ktv-pillar-1', kind: 'pillar', x: 2440, y: 1400, w: 72, h: 68, canopyH: 88, label: '飯店金柱', color: '#581C87', accent: '#FACC15', blocksPlayer: true, blocksEnemy: true, blocksEnemyBullets: true },
  { id: 'ktv-pillar-2', kind: 'pillar', x: 3260, y: 1400, w: 72, h: 68, canopyH: 88, label: '飯店金柱', color: '#581C87', accent: '#FACC15', blocksPlayer: true, blocksEnemy: true, blocksEnemyBullets: true },
  { id: 'ktv-pillar-3', kind: 'pillar', x: 2440, y: 1800, w: 72, h: 68, canopyH: 88, label: '飯店金柱', color: '#581C87', accent: '#FACC15', blocksPlayer: true, blocksEnemy: true, blocksEnemyBullets: true },
  { id: 'ktv-pillar-4', kind: 'pillar', x: 3260, y: 1800, w: 72, h: 68, canopyH: 88, label: '飯店金柱', color: '#581C87', accent: '#FACC15', blocksPlayer: true, blocksEnemy: true, blocksEnemyBullets: true },
  { id: 'ktv-arch-1', kind: 'arch', x: 2770, y: 1300, w: 220, h: 70, canopyH: 80, label: 'VIP 霓虹拱門', color: '#6B21A8', accent: '#E879F9', blocksPlayer: false, blocksEnemy: false, blocksEnemyBullets: false },

  // Central Crossroads Landmarks (around 1920, 1080)
  { id: 'hub-arch-n', kind: 'arch', x: 1810, y: 820, w: 220, h: 66, canopyH: 76, label: 'OCARD 商圈北門', color: '#EA580C', accent: '#FEF08A', blocksPlayer: false, blocksEnemy: false, blocksEnemyBullets: false },
  { id: 'hub-arch-s', kind: 'arch', x: 1810, y: 1270, w: 220, h: 66, canopyH: 76, label: 'OCARD 商圈南門', color: '#EA580C', accent: '#FEF08A', blocksPlayer: false, blocksEnemy: false, blocksEnemyBullets: false },
];

export type UpgradeId =
  | 'oorder_beam'
  | 'oboss_orbit'
  | 'rewards_chain'
  | 'line_card'
  | 'remarketing_nova'
  | 'hotpot_zone'
  | 'boba_frost'
  | 'five_star_laser'
  | 'vip_magnet';

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  tag: string;
  statusLabel?: string;
  icon: string;
  color: string;
  maxLevel: number;
  descByLevel: string[];
}

export const UPGRADE_DEFS: Record<UpgradeId, UpgradeDef> = {
  oorder_beam: {
    id: 'oorder_beam',
    name: 'Ocard 線上點光束',
    tag: '零抽成連射',
    icon: '🍜',
    color: '#FF7A2F',
    maxLevel: 5,
    descByLevel: [
      '自動鎖定敵人發射零抽成點餐光彈。',
      '雙重接單：每次連發 2 發光彈，傷害 +25%。',
      '高速出餐：射速提升 22%，光彈可穿透 1 名敵人。',
      '三線併發：扇形齊射 3 發光彈，傷害 +30%。',
      '【覺醒】極速零抽成：4 發穿透暴擊光彈，壓制全場！',
    ],
  },
  oboss_orbit: {
    id: 'oboss_orbit',
    name: 'Oboss 平板護盾',
    tag: '一台平板搞定',
    icon: '📱',
    color: '#38BDF8',
    maxLevel: 5,
    descByLevel: [
      '召喚 2 台 Oboss 店家平板環繞防禦，擊退靠近的怪物。',
      '增配 1 台平板（共 3 台），旋轉速度與傷害提升。',
      '護盾半徑擴大，碰撞傷害 +35%。',
      '增配至 4 台 Oboss 平板，形成緊密防線。',
      '【覺醒】商米 V3 全套陣列：5 台超頻平板極速環繞！',
    ],
  },
  rewards_chain: {
    id: 'rewards_chain',
    name: 'Rewards 跨品牌閃電',
    tag: '點數跨店流通',
    statusLabel: '⚡ 麻痺',
    icon: '⚡',
    color: '#FACC15',
    maxLevel: 5,
    descByLevel: [
      '天降金色點數閃電，在 3 名敵人間導電並附加⚡麻痺。',
      '串聯更多品牌：彈跳數增至 5 名，傷害 +30%。',
      '冷卻縮短 20%，麻痺時間延長。',
      '彈跳數增至 7 名，觸發跨品牌高額暴擊。',
      '【覺醒】6,600 店點數風暴：9 連彈跳超高壓麻痺雷擊！',
    ],
  },
  line_card: {
    id: 'line_card',
    name: 'LINE 會員卡迴力鏢',
    tag: '免下載 App',
    icon: '💳',
    color: '#22C55E',
    maxLevel: 5,
    descByLevel: [
      '擲出 LINE 會員卡迴力鏢，飛出與折返皆穿透敵人。',
      '同時擲出 2 張會員卡，傷害 +25%。',
      '飛行距離與判定範圍擴大，冷卻縮短。',
      '同時擲出 3 張會員卡，暴擊率大幅提升。',
      '【覺醒】全通路數位會員：4 張巨大回彈神卡橫掃戰場！',
    ],
  },
  remarketing_nova: {
    id: 'remarketing_nova',
    name: '智慧再行銷發券波',
    tag: '77% 熟客回流',
    statusLabel: '🎟️ 緩速＋暴擊',
    icon: '🎟️',
    color: '#F43F5E',
    maxLevel: 5,
    descByLevel: [
      '定時引爆全場優惠券衝擊波，範圍傷害並緩速敵人。',
      '發券半徑擴大 25%，傷害 +35%。',
      '觸發頻率加快，命中時 45% 機率雙倍暴擊。',
      '超廣域精準推播，附帶強擊退與高額傷害。',
      '【覺醒】77% 回流奇蹟：超大範圍雙重震波清場！',
    ],
  },
  hotpot_zone: {
    id: 'hotpot_zone',
    name: '麻辣火鍋滾湯領域',
    tag: '持續範圍燃燒',
    statusLabel: '🔥 灼燒',
    icon: '🍲',
    color: '#FB923C',
    maxLevel: 5,
    descByLevel: [
      '在敵群腳下召喚沸騰麻辣鍋底池，踏入即附加🔥灼燒持續扣血。',
      '鍋底池半徑擴大，灼燒傷害 +35%。',
      '同時召喚 2 座滾燙鍋底池，持續時間延長。',
      '灼燒疊加爆發，對重裝坦克造成額外傷害。',
      '【覺醒】築間極致鴛鴦鍋：3 座巨型烈焰鍋底池焚燒全場！',
    ],
  },
  boba_frost: {
    id: 'boba_frost',
    name: '手搖去冰微糖暴風',
    tag: '環狀冰晶控場',
    statusLabel: '❄️ 冰凍',
    icon: '🧊',
    color: '#67E8F9',
    maxLevel: 5,
    descByLevel: [
      '向四周射出 4 顆冰晶珍珠彈，命中附加❄️冰凍（大幅緩速 65%）。',
      '冰晶增至 6 顆，冰凍時間延長並提升傷害。',
      '冷卻縮短，命中已冰凍的敵人觸發碎冰暴擊！',
      '冰晶增至 8 顆並可穿透敵人。',
      '【覺醒】極凍熟成紅茶暴風：12 向穿透冰晶鎖死全場敵群！',
    ],
  },
  five_star_laser: {
    id: 'five_star_laser',
    name: '五星好評聖光砲',
    tag: '直線穿透光束',
    statusLabel: '💫 眩暈＋易傷',
    icon: '⭐',
    color: '#FDE047',
    maxLevel: 5,
    descByLevel: [
      '朝敵人聚集方向發射金色五星雷射，附加💫眩暈與🔻易傷(+35%)。',
      '光束寬度加粗，傷害 +35%，易傷持續延長。',
      '冷卻縮短，連發 2 道交叉五星聖光。',
      '穿透傷害大幅提升，對菁英與 Boss 特效。',
      '【覺醒】全網 5.0 滿分神光：3 道超粗貫穿聖光轟炸全場！',
    ],
  },
  vip_magnet: {
    id: 'vip_magnet',
    name: '熟客磁鐵＆全糖加速',
    tag: '被動增益＋回血',
    icon: '🧋',
    color: '#C084FC',
    maxLevel: 5,
    descByLevel: [
      'Ocoin 吸附半徑 +45%、移速 +10%，並立刻回復 25 HP。',
      'Ocoin 吸附半徑 +35%、移速 +8%，並立刻回復 30 HP。',
      '暴擊率 +10%、經驗獲取 +15%，並立刻回復 35 HP。',
      '最大生命 +25、全武器冷卻 -10%，並回復 40 HP。',
      '【覺醒】VIP 黑卡體質：全屬性大幅強化並回復 60 HP！',
    ],
  },
};

export interface MetaSave {
  ocoins: number;
  bestScore: number;
  bestTimeSec: number;
  bossKills: number;
  runs: number;
  upgrades: {
    atk: number;
    hp: number;
    spd: number;
    greed: number;
  };
}

export const DEFAULT_META_SAVE: MetaSave = {
  ocoins: 0,
  bestScore: 0,
  bestTimeSec: 0,
  bossKills: 0,
  runs: 0,
  upgrades: {
    atk: 0,
    hp: 0,
    spd: 0,
    greed: 0,
  },
};

export const META_STORAGE_KEY = 'ocard-rush-roguelite-meta-v1';

export function loadMetaSave(): MetaSave {
  try {
    const raw = window.localStorage.getItem(META_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_META_SAVE, upgrades: { ...DEFAULT_META_SAVE.upgrades } };
    const parsed = JSON.parse(raw) as Partial<MetaSave>;
    return {
      ocoins: typeof parsed.ocoins === 'number' ? parsed.ocoins : 0,
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      bestTimeSec: typeof parsed.bestTimeSec === 'number' ? parsed.bestTimeSec : 0,
      bossKills: typeof parsed.bossKills === 'number' ? parsed.bossKills : 0,
      runs: typeof parsed.runs === 'number' ? parsed.runs : 0,
      upgrades: {
        atk: parsed.upgrades?.atk ?? 0,
        hp: parsed.upgrades?.hp ?? 0,
        spd: parsed.upgrades?.spd ?? 0,
        greed: parsed.upgrades?.greed ?? 0,
      },
    };
  } catch {
    return { ...DEFAULT_META_SAVE, upgrades: { ...DEFAULT_META_SAVE.upgrades } };
  }
}

export function saveMetaSave(meta: MetaSave): void {
  try {
    window.localStorage.setItem(META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage errors
  }
}

export interface WaveDef {
  id: number;
  startSec: number;
  title: string;
  subtitle: string;
  accent: string;
}

export const WAVES: WaveDef[] = [
  {
    id: 1,
    startSec: 0,
    title: 'WAVE 1｜四大商圈連線啟動',
    subtitle: '善用攤車與柱子掩體！擊破補給木箱可拿補血便當與磁鐵爆發！',
    accent: '#F59E0B',
  },
  {
    id: 2,
    startSec: 35,
    title: 'WAVE 2｜外送爆單＆奧客衝鋒潮',
    subtitle: '外送機器人會遠程射湯！可躲在攤車與紅木柱後方擋子彈！',
    accent: '#EF4444',
  },
  {
    id: 3,
    startSec: 75,
    title: 'WAVE 3｜排隊巨石像＆菁英圍攻',
    subtitle: '重裝巨石像踏步逼近！切換商圈繞柱風箏並集滿 25 連擊 FEVER！',
    accent: '#F97316',
  },
  {
    id: 4,
    startSec: 115,
    title: 'FINAL WAVE｜抽成黑洞魔王降臨',
    subtitle: '擊潰 35% 抽成黑洞魔王，守護 Ocard 6,600 店點數大都會！',
    accent: '#A855F7',
  },
];
