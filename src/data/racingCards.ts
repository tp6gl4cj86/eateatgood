// 小倉賽馬攻略卡片數據：移植自 Muse 空間 xiao-cang-sai-ma-gong-lue-fen-xi
// （2026 海洋錦標與小倉冬季重賞）。BP = round(複勝率 × 1.2 + 勝率)。
import { h1,h2,h3,h4,h5,h6,h7,h8,h9,h10,h11,h12,h13,j1,j2,j3,j4,j5,j6,j7,j8,j9,j10 } from './racingCardImages';

export type RacingFx =
  | 'bolt' | 'dragon' | 'light' | 'steel' | 'flying' | 'psychic' | 'rock'
  | 'ice' | 'fire' | 'grass' | 'dark' | 'water' | 'poison'
  | 'fairy' | 'fighting' | 'ground' | 'ghost' | 'normal' | 'bug';

export interface RacingCard {
  id: string;
  kind: 'horse' | 'jockey';
  name: string;
  rarity: 'SSR' | 'SR' | 'R';
  fx: RacingFx;
  img: string;
  action: string; // 腳質（馬）或「騎手」
  jockey?: string;
  win: number | null;
  place: number | null;
  skill: string;
}

export const FX_LABEL: Record<RacingFx, string> = {
  fire: '火', bolt: '電', ice: '冰', dragon: '龍', light: '光', steel: '銅',
  flying: '飛行', psychic: '超能力', rock: '岩石', grass: '草木', dark: '黑暗',
  water: '水', poison: '毒', fairy: '妖精', fighting: '格鬥',
  ground: '地面', ghost: '幽靈', normal: '一般', bug: '蟲',
};

// 屬性主色（粒子 / 閃膜色澤 / 標籤共用）
export const FX_COLOR: Record<RacingFx, string> = {
  fire: '#ff7a2f', bolt: '#ffd83d', ice: '#7fe7ff', dragon: '#8b5cff',
  light: '#ffe9a3', steel: '#d9a441', flying: '#7fd0ff', psychic: '#ff7ad9',
  rock: '#c9a15c', grass: '#2fbf4f', dark: '#9a6bff', water: '#4db8ff',
  poison: '#b6e34d', fairy: '#ff9ed2', fighting: '#ff5a3c',
  ground: '#d9b06c', ghost: '#b8a6ff', normal: '#e8dcc0', bug: '#a8d93a',
};

export function cardPower(c: RacingCard): number | null {
  return c.win == null || c.place == null ? null : Math.round(c.place * 1.2 + c.win);
}

export const RACING_CARDS: RacingCard[] = [
  { id: 'K-01', kind: 'horse', name: 'ペアポルックス', rarity: 'SSR', fx: 'bolt', img: h1, action: '差し', jockey: '岩田康誠', win: 19.0, place: 52.4, skill: '內側強襲，末腳33.4全場最速。' },
  { id: 'K-02', kind: 'horse', name: 'ルガル', rarity: 'SSR', fx: 'dragon', img: h2, action: '先行', jockey: '鮫島克駿', win: 22.7, place: 59.1, skill: '王者氣場，高速節奏硬撐進前三。' },
  { id: 'K-03', kind: 'horse', name: 'ママコチャ', rarity: 'SR', fx: 'light', img: h3, action: '先行', jockey: '川田将雅', win: 23.3, place: 56.7, skill: 'G1女王，ソダシ全妹。' },
  { id: 'K-04', kind: 'horse', name: 'レイピア', rarity: 'SR', fx: 'steel', img: h4, action: '差し', jockey: '戶崎圭太', win: 25.0, place: 75.0, skill: '複勝率75%本組最高，連兩場重賞亞軍。' },
  { id: 'K-05', kind: 'horse', name: 'ファンダム', rarity: 'R', fx: 'flying', img: h5, action: '先行', jockey: 'C.ルメール', win: 30.0, place: 40.0, skill: '毎日杯冠軍，縮短距離大敗。' },
  { id: 'K-06', kind: 'horse', name: 'ジョスラン', rarity: 'SSR', fx: 'psychic', img: h6, action: '差し', jockey: 'C.ルメール', win: 33.3, place: 55.6, skill: '良血覺醒，外側差し切り奪冠。' },
  { id: 'K-07', kind: 'horse', name: 'タガノデュード', rarity: 'SR', fx: 'rock', img: h7, action: '差し', jockey: '古川吉洋', win: 15.6, place: 46.9, skill: '大器晚成，26戰目重賞初制覇。' },
  { id: 'J-01', kind: 'jockey', name: 'C.ルメール', rarity: 'SSR', fx: 'ice', img: j1, action: '騎手', win: 26.9, place: 61.0, skill: '連續3年騎手王，勝率頂級。' },
  { id: 'J-02', kind: 'jockey', name: '川田将雅', rarity: 'SSR', fx: 'fire', img: j2, action: '騎手', win: 20.7, place: 53.8, skill: '重賞獵手，騎乗少勝率高。' },
  { id: 'J-03', kind: 'jockey', name: '戶崎圭太', rarity: 'SR', fx: 'grass', img: j3, action: '騎手', win: 16.4, place: 42.4, skill: '穩定坦克，複勝率42.4%。' },
  { id: 'J-04', kind: 'jockey', name: '岩田康誠', rarity: 'SR', fx: 'dark', img: j4, action: '騎手', win: 8.6, place: 25.5, skill: '內側刺客，一擊逆轉。' },
  { id: 'J-05', kind: 'jockey', name: '鮫島克駿', rarity: 'R', fx: 'water', img: j5, action: '騎手', win: 8.5, place: 26.6, skill: '先行馬駕馭型，與ルガル相性佳。' },
  { id: 'J-06', kind: 'jockey', name: '古川吉洋', rarity: 'R', fx: 'poison', img: j6, action: '騎手', win: null, place: null, skill: '老將一擊，達成JRA通算600勝。' },
  { id: 'K-08', kind: 'horse', name: 'ピューロマジック', rarity: 'SSR', fx: 'fairy', img: h8, action: '逃げ', jockey: '岩田望来', win: 40.0, place: 60.0, skill: '2026スプリンターズS逃げ切りG1制覇。' },
  { id: 'K-09', kind: 'horse', name: 'フリッカージャブ', rarity: 'SSR', fx: 'fighting', img: h9, action: '先行', jockey: '松山弘平', win: 53.8, place: 61.5, skill: '北九州記念＋セントウルS連勝。' },
  { id: 'K-10', kind: 'horse', name: 'ケイアイセナ', rarity: 'SR', fx: 'ground', img: h10, action: '逃げ', jockey: '藤岡佑介', win: 21.7, place: 47.8, skill: '小倉大賞典1番人気、逃げて2着。' },
  { id: 'K-11', kind: 'horse', name: 'ヨシノイースター', rarity: 'SR', fx: 'ghost', img: h11, action: '差し', jockey: '田辺裕信', win: 15.0, place: 45.0, skill: '8歳老將，オーシャンS5着。' },
  { id: 'K-12', kind: 'horse', name: 'ショウナンアデイブ', rarity: 'R', fx: 'normal', img: h12, action: '先行', jockey: '丸山元気', win: 10.8, place: 43.2, skill: '連兩年小倉大賞典進前三。' },
  { id: 'K-13', kind: 'horse', name: 'ナムラエイハブ', rarity: 'R', fx: 'bug', img: h13, action: '先行', jockey: '吉田隼人', win: 14.8, place: 40.7, skill: '小倉場地穩定好走。' },
  { id: 'J-07', kind: 'jockey', name: '岩田望来', rarity: 'SSR', fx: 'fairy', img: j7, action: '騎手', win: 17.9, place: 42.5, skill: '2026リーディング2位，岩田康誠之子。' },
  { id: 'J-08', kind: 'jockey', name: '松山弘平', rarity: 'SSR', fx: 'fighting', img: j8, action: '騎手', win: 16.2, place: 39.8, skill: '2026經典三冠制霸，通算1500勝。' },
  { id: 'J-09', kind: 'jockey', name: '坂井瑠星', rarity: 'SR', fx: 'ground', img: j9, action: '騎手', win: 15.2, place: 38.1, skill: '矢作厩舎主戰，年輕世代代表。' },
  { id: 'J-10', kind: 'jockey', name: '武豊', rarity: 'SSR', fx: 'ghost', img: j10, action: '騎手', win: 13.6, place: 37.4, skill: '傳奇老將，2026年G1仍拿4勝。' },
];
