// 小倉賽馬攻略卡片數據：移植自 Muse 空間 xiao-cang-sai-ma-gong-lue-fen-xi
// （2026 海洋錦標與小倉冬季重賞）。BP = round(複勝率 × 1.2 + 勝率)。
import { h1,h2,h3,h4,h5,h6,h7,h8,h9,h10,h11,h12,h13,h14,h15,h16,h17,h18,h19,h20,h21,h22,h23 } from './racingCardImages';
import { h24,h25,h26,h27,h28,h29,h30,h31,h32,h33,h34,h35,h36,j1,j2 } from './racingCardImages2';
import { j3,j4,j5,j6,j7,j8,j9,j10,j11,j12,j13,j14,j15,j16,j17 } from './racingCardImages3';
import { j18,j19,j20,j21,j22,j23,j24,j25,j26,j27,j28,j29,j30 } from './racingCardImages4';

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
  { id: 'K-03', kind: 'horse', name: 'ママコチャ', rarity: 'SR', fx: 'light', img: h3, action: '先行', jockey: '川田将雅', win: 23.3, place: 56.7, skill: 'G1女王，索達西的親妹妹。' },
  { id: 'K-04', kind: 'horse', name: 'レイピア', rarity: 'SR', fx: 'steel', img: h4, action: '差し', jockey: '戶崎圭太', win: 25.0, place: 75.0, skill: '複勝率75%本組最高，連兩場重賞亞軍。' },
  { id: 'K-05', kind: 'horse', name: 'ファンダム', rarity: 'R', fx: 'flying', img: h5, action: '先行', jockey: 'C.ルメール', win: 30.0, place: 40.0, skill: '每日杯冠軍，縮短距離大敗。' },
  { id: 'K-06', kind: 'horse', name: 'ジョスラン', rarity: 'SSR', fx: 'psychic', img: h6, action: '差し', jockey: 'C.ルメール', win: 33.3, place: 55.6, skill: '良血覺醒，外側後追奪冠。' },
  { id: 'K-07', kind: 'horse', name: 'タガノデュード', rarity: 'SR', fx: 'rock', img: h7, action: '差し', jockey: '古川吉洋', win: 15.6, place: 46.9, skill: '大器晚成，第26戰首奪重賞。' },
  { id: 'J-01', kind: 'jockey', name: 'C.ルメール', rarity: 'SSR', fx: 'ice', img: j1, action: '騎手', win: 26.9, place: 61.0, skill: '連續3年騎手王，勝率頂級。' },
  { id: 'J-02', kind: 'jockey', name: '川田将雅', rarity: 'SSR', fx: 'fire', img: j2, action: '騎手', win: 20.7, place: 53.8, skill: '重賞獵手，出賽少勝率高。' },
  { id: 'J-03', kind: 'jockey', name: '戶崎圭太', rarity: 'SR', fx: 'grass', img: j3, action: '騎手', win: 16.4, place: 42.4, skill: '穩定坦克，複勝率42.4%。' },
  { id: 'J-04', kind: 'jockey', name: '岩田康誠', rarity: 'SR', fx: 'dark', img: j4, action: '騎手', win: 8.6, place: 25.5, skill: '內側刺客，一擊逆轉。' },
  { id: 'J-05', kind: 'jockey', name: '鮫島克駿', rarity: 'R', fx: 'water', img: j5, action: '騎手', win: 8.5, place: 26.6, skill: '擅長先行馬，與盧加爾相性佳。' },
  { id: 'J-06', kind: 'jockey', name: '古川吉洋', rarity: 'R', fx: 'poison', img: j6, action: '騎手', win: null, place: null, skill: '老將一擊，達成JRA累計600勝。' },
  { id: 'K-08', kind: 'horse', name: 'ピューロマジック', rarity: 'SSR', fx: 'fairy', img: h8, action: '逃げ', jockey: '岩田望来', win: 40.0, place: 60.0, skill: '2026短途馬錦標逃げ奪冠G1。' },
  { id: 'K-09', kind: 'horse', name: 'フリッカージャブ', rarity: 'SSR', fx: 'fighting', img: h9, action: '先行', jockey: '松山弘平', win: 53.8, place: 61.5, skill: '北九州記念＋人馬錦標連勝。' },
  { id: 'K-10', kind: 'horse', name: 'ケイアイセナ', rarity: 'SR', fx: 'ground', img: h10, action: '逃げ', jockey: '藤岡佑介', win: 21.7, place: 47.8, skill: '小倉大賞典第一熱門，逃げ第2名。' },
  { id: 'K-11', kind: 'horse', name: 'ヨシノイースター', rarity: 'SR', fx: 'ghost', img: h11, action: '差し', jockey: '田辺裕信', win: 15.0, place: 45.0, skill: '8歲老將，海洋錦標第5名。' },
  { id: 'K-12', kind: 'horse', name: 'ショウナンアデイブ', rarity: 'R', fx: 'normal', img: h12, action: '先行', jockey: '丸山元気', win: 10.8, place: 43.2, skill: '連兩年小倉大賞典進前三。' },
  { id: 'K-13', kind: 'horse', name: 'ナムラエイハブ', rarity: 'R', fx: 'bug', img: h13, action: '先行', jockey: '吉田隼人', win: 14.8, place: 40.7, skill: '小倉場地穩定好走。' },
{ id: 'K-14', kind: 'horse', name: 'ボンドガール', rarity: 'R', fx: 'bolt', img: h14, action: '差し', jockey: '武豊', win: 5.6, place: 50.0, skill: '重賞亞軍7回，最強1勝馬。' },
  { id: 'K-15', kind: 'horse', name: 'ココナッツブラウン', rarity: 'SSR', fx: 'dragon', img: h15, action: '差し', jockey: '北村友一', win: 29.4, place: 70.6, skill: '2026女王錦標G3冠軍。' },
  { id: 'K-16', kind: 'horse', name: 'サンデイビス', rarity: 'R', fx: 'fire', img: h16, action: '先行', jockey: '上野翔', win: 24.3, place: 35.1, skill: '障礙好手，京都跳欄G2冠軍。' },
  { id: 'K-17', kind: 'horse', name: 'ジューンベロシティ', rarity: 'SR', fx: 'water', img: h17, action: '逃げ', jockey: '高田潤', win: 23.9, place: 52.2, skill: '東京跳欄三連霸。' },
  { id: 'K-18', kind: 'horse', name: 'トゥラッタッタ', rarity: 'R', fx: 'grass', img: h18, action: '先行', jockey: '五十嵐雄祐', win: 3.4, place: 37.9, skill: '障礙公開賽亞軍2回。' },
  { id: 'K-19', kind: 'horse', name: 'ジェニファー', rarity: 'R', fx: 'ice', img: h19, action: '先行', jockey: '松山弘平', win: 12.5, place: 37.5, skill: '2026北九州記念亞軍。' },
  { id: 'K-20', kind: 'horse', name: 'ゼンダンハヤブサ', rarity: 'SR', fx: 'fighting', img: h20, action: '差し', jockey: '酒井学', win: 19.0, place: 47.6, skill: '2026小倉記念冠軍。' },
  { id: 'K-21', kind: 'horse', name: 'ジョバンニ', rarity: 'SR', fx: 'poison', img: h21, action: '先行', jockey: '松山弘平', win: 18.8, place: 56.3, skill: '2026挑戰盃G3冠軍。' },
  { id: 'K-22', kind: 'horse', name: 'レーゼドラマ', rarity: 'R', fx: 'ground', img: h22, action: '先行', jockey: '松若風馬', win: 21.4, place: 28.6, skill: '2025花盃G3冠軍。' },
  { id: 'K-23', kind: 'horse', name: 'コトホドサヨウニ', rarity: 'SR', fx: 'flying', img: h23, action: '先行', jockey: '佐々木大輔', win: 27.8, place: 50.0, skill: '2026門司錦標冠軍。' },
  { id: 'K-24', kind: 'horse', name: 'ハギノサステナブル', rarity: 'SR', fx: 'psychic', img: h24, action: '差し', jockey: '鮫島克駿', win: 15.4, place: 61.5, skill: '2025內房錦標冠軍。' },
  { id: 'K-25', kind: 'horse', name: 'クラウンシエンタ', rarity: 'SR', fx: 'bug', img: h25, action: '差し', jockey: '丹内祐次', win: 14.3, place: 53.6, skill: '2025市川錦標冠軍。' },
  { id: 'K-26', kind: 'horse', name: 'シルトホルン', rarity: 'R', fx: 'rock', img: h26, action: '先行', jockey: '大野拓彌', win: 10.5, place: 39.5, skill: '2026十二月錦標冠軍。' },
  { id: 'K-27', kind: 'horse', name: 'バトルボーン', rarity: 'SSR', fx: 'ghost', img: h27, action: '逃げ', jockey: '戶崎圭太', win: 41.7, place: 75.0, skill: '2024大都會錦標冠軍。' },
  { id: 'K-28', kind: 'horse', name: 'ジョーメッドヴィン', rarity: 'R', fx: 'dark', img: h28, action: '差し', jockey: '吉村誠之助', win: 16.7, place: 44.4, skill: '2026臨空錦標冠軍。' },
  { id: 'K-29', kind: 'horse', name: 'アスクワンタイム', rarity: 'R', fx: 'steel', img: h29, action: '追込', jockey: '丸田恭介', win: 9.5, place: 28.6, skill: '2023小倉2歲錦標G3冠軍。' },
  { id: 'K-30', kind: 'horse', name: 'プルパレイ', rarity: 'R', fx: 'fairy', img: h30, action: '先行', jockey: '田山旺佑', win: 10.3, place: 25.6, skill: '2022獵鷹錦標G3冠軍。' },
  { id: 'K-31', kind: 'horse', name: 'レイナデアルシーラ', rarity: 'SR', fx: 'normal', img: h31, action: '逃げ', jockey: '田口貫太', win: 31.3, place: 56.3, skill: '2026阿蘇錦標冠軍。' },
  { id: 'K-32', kind: 'horse', name: 'スナークラファエロ', rarity: 'SR', fx: 'light', img: h32, action: '先行', jockey: '団野大成', win: 25.0, place: 50.0, skill: '2026阿蘇錦標亞軍。' },
  { id: 'K-33', kind: 'horse', name: 'シュラザック', rarity: 'SR', fx: 'bolt', img: h33, action: '先行', jockey: '古川吉洋', win: 25.0, place: 37.5, skill: '2025堺錦標冠軍。' },
  { id: 'K-34', kind: 'horse', name: 'カエリールークス', rarity: 'SSR', fx: 'dragon', img: h34, action: '先行', jockey: '松山弘平', win: 66.7, place: 66.7, skill: '2026向日葵賞冠軍，2歲新星。' },
  { id: 'K-35', kind: 'horse', name: 'タカヨシ', rarity: 'SSR', fx: 'fire', img: h35, action: '先行', jockey: '飛田愛斗', win: 40.0, place: 80.0, skill: '2026向日葵賞亞軍。' },
  { id: 'K-36', kind: 'horse', name: 'タカモリ', rarity: 'R', fx: 'water', img: h36, action: '先行', jockey: '田山旺佑', win: 0.0, place: 33.3, skill: '2026向日葵賞季軍。' },
  { id: 'J-07', kind: 'jockey', name: '岩田望来', rarity: 'SSR', fx: 'fairy', img: j7, action: '騎手', win: 17.9, place: 42.5, skill: '2026騎手排名第2，岩田康誠之子。' },
  { id: 'J-08', kind: 'jockey', name: '松山弘平', rarity: 'SSR', fx: 'fighting', img: j8, action: '騎手', win: 16.2, place: 39.8, skill: '2026經典三冠制霸，累計1500勝。' },
  { id: 'J-09', kind: 'jockey', name: '坂井瑠星', rarity: 'SR', fx: 'ground', img: j9, action: '騎手', win: 15.2, place: 38.1, skill: '矢作馬房主戰，年輕世代代表。' },
  { id: 'J-10', kind: 'jockey', name: '武豊', rarity: 'SSR', fx: 'ghost', img: j10, action: '騎手', win: 13.6, place: 37.4, skill: '傳奇老將，2026年G1仍拿4勝。' },
  { id: 'J-11', kind: 'jockey', name: '丹内祐次', rarity: 'R', fx: 'poison', img: j11, action: '騎手', win: 8.2, place: 27.7, skill: '小倉巧者，2026年77勝。' },
  { id: 'J-12', kind: 'jockey', name: '北村友一', rarity: 'R', fx: 'ground', img: j12, action: '騎手', win: 9.6, place: 30.7, skill: '2026年60勝。' },
  { id: 'J-13', kind: 'jockey', name: '上野翔', rarity: 'R', fx: 'flying', img: j13, action: '騎手', win: 13.1, place: 29.9, skill: '障礙騎手，勝率13.1%。' },
  { id: 'J-14', kind: 'jockey', name: '高田潤', rarity: 'SR', fx: 'psychic', img: j14, action: '騎手', win: 16.7, place: 50.0, skill: '障礙名手，複勝率50%。' },
  { id: 'J-15', kind: 'jockey', name: '草野太郎', rarity: 'R', fx: 'bug', img: j15, action: '騎手', win: 10.6, place: 34.0, skill: '障礙騎手。' },
  { id: 'J-16', kind: 'jockey', name: '藤岡佑介', rarity: 'R', fx: 'rock', img: j16, action: '騎手', win: 12.5, place: 39.3, skill: 'ケイアイセナ的搭檔。' },
  { id: 'J-17', kind: 'jockey', name: '丸山元気', rarity: 'R', fx: 'ghost', img: j17, action: '騎手', win: 5.6, place: 22.9, skill: 'ショウナンアデイブ的搭檔。' },
  { id: 'J-18', kind: 'jockey', name: '田山旺佑', rarity: 'R', fx: 'dark', img: j18, action: '騎手', win: 6.6, place: 20.4, skill: '2026年出賽808場。' },
  { id: 'J-19', kind: 'jockey', name: '田口貫太', rarity: 'R', fx: 'steel', img: j19, action: '騎手', win: 6.7, place: 21.5, skill: '阿蘇錦標冠軍騎手。' },
  { id: 'J-20', kind: 'jockey', name: '幸英明', rarity: 'R', fx: 'fairy', img: j20, action: '騎手', win: 6.3, place: 20.6, skill: '老將，2026年48勝。' },
  { id: 'J-21', kind: 'jockey', name: '田辺裕信', rarity: 'R', fx: 'normal', img: j21, action: '騎手', win: 10.1, place: 30.0, skill: 'ヨシノイースター的搭檔。' },
  { id: 'J-22', kind: 'jockey', name: '酒井学', rarity: 'R', fx: 'light', img: j22, action: '騎手', win: 4.4, place: 13.8, skill: '小倉記念冠軍騎手。' },
  { id: 'J-23', kind: 'jockey', name: 'J.コレット', rarity: 'R', fx: 'bolt', img: j23, action: '騎手', win: 13.4, place: 30.9, skill: '法國騎手，勝率13.4%。' },
  { id: 'J-24', kind: 'jockey', name: '松若風馬', rarity: 'R', fx: 'dragon', img: j24, action: '騎手', win: 6.8, place: 22.1, skill: '2026小倉公開賽2勝。' },
  { id: 'J-25', kind: 'jockey', name: '吉田隼人', rarity: 'R', fx: 'fire', img: j25, action: '騎手', win: 6.8, place: 21.4, skill: 'ナムラエイハブ的搭檔。' },
  { id: 'J-26', kind: 'jockey', name: '斎藤新', rarity: 'R', fx: 'water', img: j26, action: '騎手', win: 9.2, place: 24.0, skill: '2026年63勝。' },
  { id: 'J-27', kind: 'jockey', name: '杉原誠人', rarity: 'R', fx: 'grass', img: j27, action: '騎手', win: 5.0, place: 13.7, skill: '小倉常客。' },
  { id: 'J-28', kind: 'jockey', name: '西塚洸二', rarity: 'R', fx: 'ice', img: j28, action: '騎手', win: 6.6, place: 19.3, skill: '2026年29勝。' },
  { id: 'J-29', kind: 'jockey', name: '団野大成', rarity: 'R', fx: 'fighting', img: j29, action: '騎手', win: 6.9, place: 26.0, skill: '2026年35勝。' },
  { id: 'J-30', kind: 'jockey', name: '飛田愛斗', rarity: 'R', fx: 'poison', img: j30, action: '騎手', win: 0.0, place: 16.7, skill: '新人騎手，向日葵賞亞軍。' },
];
