export type ActivityCategory = 'transport' | 'sightseeing' | 'dining' | 'sports_entertainment';

export interface SpotTag {
  name: string;
  jpName?: string;
  note?: string;
  category: ActivityCategory;
  mapUrl?: string;
}

export interface TimelineBlock {
  id: string;
  timeRange: string;
  title: string;
  description: string;
  categories: ActivityCategory[];
  transportSummary?: string;
  teammate1900Note?: string;
  spots: SpotTag[];
}

export interface DayItinerary {
  dayNumber: number;
  date: string;
  weekday: string;
  shortTitle: string;
  routeSummary: string;
  regionId: 'taiwan' | 'kitakyushu' | 'yufuin' | 'kumamoto' | 'hakata';
  regionLabel: string;
  stay: string;
  jrPassDay?: number;
  jrTicketAdvice: string;
  teammate1900Cutoff?: string;
  highlights: string[];
  blocks: TimelineBlock[];
}

export interface RailDestination {
  id: 'hakata' | 'kitakyushu' | 'yufuin' | 'kumamoto';
  name: string;
  jpName: string;
  subtitle: string;
  days: number[];
  trainName: string;
  duration: string;
  seatRecommendation: string;
  keyStops: string[];
  x: number;
  y: number;
}

export interface JrSeatSlot {
  id: string;
  slotNumber: number;
  dayNumber: number;
  route: string;
  train: string;
  priority: '必搶指定席' | '建議預劃' | '彈性保留';
  bookingNote: string;
  defaultBooked: boolean;
}

export interface ChecklistItem {
  id: string;
  group: '行前票券' | '交通與搶票' | '住宿與賽事';
  title: string;
  detail: string;
  deadline?: string;
}

export type PackingCategory = '證件票券' | '保暖穿搭' | '3C與日用';

export interface PackingItem {
  id: string;
  category: PackingCategory;
  title: string;
  note: string;
  essential?: boolean;
}

export const ORIGINAL_PDF_PATH = `${import.meta.env.BASE_URL}assets/aistudio/__________6_5_______82bea904.pdf`;

export const TRIP_OVERVIEW = {
  brand: 'FAKER TRAVEL',
  version: 'v2.3',
  edition: '2027 九州自由行定稿版',
  title: '日本九州 6 天 5 夜自由行',
  dateRange: '2027/02/22（一）行前派對 · 02/23（二）– 02/28（日）',
  durationText: 'Day 0 開趴 + 6 天 5 夜 · 4 人同行',
  members: ['假髮', '班表人', '尼哥', '跟隨俠'] as const,
  passName: 'JR 北九州鐵路周遊券（5 日版）',
  passDetail: '02/23–02/27 連續 5 日使用，含 6 次免費指定席',
  flights: {
    outbound: {
      code: 'JX842',
      airline: '星宇航空 STARLUX',
      date: '2027/02/23（二）',
      from: '桃園 TPE',
      to: '福岡 FUK',
      departTime: '07:45',
      arriveTime: '11:00',
      duration: '約 2 小時 15 分',
      note: '國際線 1F 搭 2 台計程車（約 ¥1,600/台）或 2 號站牌 ¥310 巴士',
    },
    inbound: {
      code: 'JX843',
      airline: '星宇航空 STARLUX',
      date: '2027/02/28（日）',
      from: '福岡 FUK',
      to: '桃園 TPE',
      departTime: '12:10',
      arriveTime: '13:50',
      duration: '約 2 小時 40 分',
      note: '11:45 分搭 2 台計程車（約 ¥1,600/台，10–15 分），起飛前 2.5 小時報到',
    },
  },
  hotel: {
    name: 'Minn 博多 Station East',
    jpName: 'Minn 博多 Station East（ミン 博多 ステーションイースト）',
    addressJp: '福岡市博多区博多駅東2-17-12',
    postal: '〒812-0013',
    access: '博多站筑紫口步行 8 分',
    nights: '5 晚連住（02/23–02/28）',
    taxiEstimate: '機場計程車直達約 10 分（約 ¥1,600/台）',
  },
};

export const RAIL_DESTINATIONS: RailDestination[] = [
  {
    id: 'hakata',
    name: '博多・福岡市區',
    jpName: '博多 / 福岡空港',
    subtitle: '5 晚住宿與鐵道樞紐',
    days: [1, 3, 4, 5, 6],
    trainName: '機場計程車 / 巴士 / 市區地鐵',
    duration: '機場至飯店 10–15 分',
    seatRecommendation: '4 人含大行李分搭 2 台計程車（約 ¥1,600/台）',
    keyStops: [
      'Minn 博多 Station East',
      'ShinShin 拉麵・運河城・川端通',
      '大東園本店・Plaza 博多',
      'Ichimujin・中洲屋台・櫛田神社',
      '吉塚鰻魚屋・唐吉訶德天神本店・博多阪急',
    ],
    x: 248,
    y: 182,
  },
  {
    id: 'kitakyushu',
    name: '小倉・門司港',
    jpName: '小倉 / 門司港',
    subtitle: '門司港開橋、B.LEAGUE 籃球、旦過市場與賽馬場',
    days: [2, 5],
    trainName: 'JR 特急 Sonic + 鹿兒島本線 / 單軌',
    duration: '博多至小倉 45–50 分',
    seatRecommendation: '自由席即可（北九州券不含山陽新幹線）',
    keyStops: [
      '九州鐵道紀念館・11:00 藍翼吊橋',
      '燒咖哩 Koganemushi',
      '魚町銀天街・天婦羅定食 Fujishima',
      '北九州市立綜合體育館',
      '旦過市場・JRA 小倉賽馬場',
    ],
    x: 378,
    y: 92,
  },
  {
    id: 'yufuin',
    name: '由布院',
    jpName: '由布院駅',
    subtitle: '湯之坪、貓頭鷹之森林、金鱗湖與站前釜飯心',
    days: [3],
    trainName: 'JR 特急「由布院之森」/「由布」',
    duration: '單程約 2 小時 10–15 分',
    seatRecommendation: '由布院之森全車指定席，1 個月前 09:00 必搶',
    keyStops: [
      '湯之坪街道（B-speak / 可樂餅）',
      '湯布院貓頭鷹之森林',
      '金鱗湖',
      '由布釜飯 心 站前店（純現金）',
    ],
    x: 416,
    y: 242,
  },
  {
    id: 'kumamoto',
    name: '熊本',
    jpName: '熊本駅',
    subtitle: '熊本城、上下通商店街與勝烈亭炸豬排',
    days: [4],
    trainName: '九州新幹線',
    duration: '博多直達 35–40 分',
    seatRecommendation: '用 5 日券預劃來回指定席（午後返博多）',
    keyStops: [
      '熊本城・加藤神社',
      '櫻之馬場 城彩苑',
      '上下通・熊本熊廣場',
      '勝烈亭 AMU PLAZA熊本店',
    ],
    x: 242,
    y: 356,
  },
];

export const DAYS_ITINERARY: DayItinerary[] = [
  {
    dayNumber: 0,
    date: '2027/02/22',
    weekday: '一',
    shortTitle: '波奇家皮炎派對',
    routeSummary: '全員集結 ➔ 波奇家 ➔ 皮炎派對＆行前確認',
    regionId: 'taiwan',
    regionLabel: '行前派對',
    stay: '台灣・出發前夕',
    jrTicketAdvice: '核對護照正本、eSIM、日幣現鈔零錢與隔日 JX842 機場集合時間。',
    highlights: ['波奇家皮炎派對', '4 人全員集結', '核對護照與現鈔'],
    blocks: [
      {
        id: 'd0-1',
        timeRange: '出發前夜',
        title: '波奇家皮炎派對＆行前確認',
        description:
          '19:00 假髮、班表人、尼哥、跟隨俠於「波奇家」集合開趴\n21:00 核對護照正本、eSIM、純現金店家日幣現鈔與隔日機場集合時間',
        categories: ['dining', 'sports_entertainment'],
        spots: [
          {
            name: '波奇家',
            jpName: '248新北市五股區成德里成泰路三段577巷52號',
            note: '4 人行前集結',
            category: 'dining',
            mapUrl:
              'https://www.google.com/maps/search/?api=1&query=248%E6%96%B0%E5%8C%97%E5%B8%82%E4%BA%94%E8%82%A1%E5%8D%80%E6%88%90%E5%BE%B7%E9%87%8C%E6%88%90%E6%B3%B0%E8%B7%AF%E4%B8%89%E6%AE%B5577%E5%B7%B752%E8%99%9F',
          },
        ],
      },
    ],
  },
  {
    dayNumber: 1,
    date: '2027/02/23',
    weekday: '二',
    shortTitle: '抵達福岡・櫛田神社・大東園・Plaza 博多',
    routeSummary: '福岡機場 ➔ Minn 寄行李 ➔ ShinShin ➔ 運河城 ➔ 櫛田神社 ➔ 川端通 ➔ 大東園 ➔ Plaza 博多',
    regionId: 'hakata',
    regionLabel: '福岡・博多',
    stay: 'Minn 博多 Station East',
    jrPassDay: 1,
    jrTicketAdvice: '抵達後先至博多站兌換 JR 北九州 5 日券與預劃指定席票，再去吃 ShinShin。',
    teammate1900Cutoff: '18:45 中洲川端路口搭計程車（6 分）回飯店，19:00 上線。',
    highlights: ['12:00 抵福岡機場', 'ShinShin 拉麵', '櫛田神社', '大東園燒肉', 'Plaza 博多'],
    blocks: [
      {
        id: 'd1-1',
        timeRange: '12:00–13:10',
        title: '抵福岡機場・Minn 博多寄行李',
        description:
          '11:00 星宇 JX842 落地，出關取行李約 1 小時\n12:00 福岡機場國際線航廈（停留 1 小時）\n13:10 Minn 博多 Station East（停留 1 小時）',
        categories: ['transport'],
        transportSummary: '機場分搭 2 台計程車（¥1,600/台，約 10 分）或 2 號站牌 ¥310 巴士至博多站。',
        spots: [
          {
            name: '福岡機場國際線',
            jpName: '福岡空港 国際線ターミナル',
            note: '12:00・停留 1 小時',
            category: 'transport',
          },
          {
            name: 'Minn 博多 Station East',
            jpName: '福岡市博多区博多駅東2-17-12',
            note: '13:10・停留 1 小時・寄放行李',
            category: 'transport',
          },
        ],
      },
      {
        id: 'd1-2',
        timeRange: '14:24–18:48',
        title: 'ShinShin 拉麵・運河城・櫛田神社・川端通',
        description:
          '14:24 博多拉麵 ShinShin 博多DEITOS店（停留 1 小時）\n15:37 博多運河城（停留 1 小時）\n16:44 櫛田神社（停留 1 小時）\n17:48 川端通商店街（停留 1 小時）',
        categories: ['dining', 'sightseeing'],
        spots: [
          {
            name: 'ShinShin 博多DEITOS店',
            jpName: '博多らーめん ShinShin 博多デイトス店',
            note: '14:24・停留 1 小時',
            category: 'dining',
          },
          {
            name: '博多運河城',
            jpName: 'キャナルシティ博多',
            note: '15:37・停留 1 小時',
            category: 'sightseeing',
          },
          {
            name: '櫛田神社',
            jpName: '櫛田神社',
            note: '16:44・停留 1 小時',
            category: 'sightseeing',
          },
          {
            name: '川端通商店街',
            jpName: '川端通商店街',
            note: '17:48・停留 1 小時',
            category: 'sightseeing',
          },
        ],
      },
      {
        id: 'd1-3',
        timeRange: '18:54–22:19',
        title: '大東園燒肉晚餐 & Plaza 博多',
        description:
          '18:54 燒肉・冷麵 大東園 本店（停留 1 小時）\n20:08 Plaza 博多（停留 1 小時）\n21:19 Minn 博多 Station East（停留 1 小時）',
        categories: ['dining', 'sports_entertainment'],
        teammate1900Note: '18:45 中洲川端路口搭計程車（約 6 分）返飯店，19:00 上線。',
        spots: [
          {
            name: '燒肉・冷麵 大東園 本店',
            jpName: '焼肉の大東園 本店',
            note: '18:54・停留 1 小時・建議預約',
            category: 'dining',
          },
          {
            name: 'Plaza 博多',
            jpName: 'プラザ博多（筑紫口正對面）',
            note: '20:08・停留 1 小時・柏青哥／Slot',
            category: 'sports_entertainment',
          },
          {
            name: 'Minn 博多 Station East',
            jpName: '福岡市博多区博多駅東2-17-12',
            note: '21:19・停留 1 小時・回飯店',
            category: 'transport',
          },
        ],
      },
    ],
  },
  {
    dayNumber: 2,
    date: '2027/02/24',
    weekday: '三',
    shortTitle: '門司港浮棧橋・展望室・燒咖哩・鐵道館・小倉・籃球賽',
    routeSummary: '門司港浮棧橋 ➔ 懷舊展望室 ➔ 燒咖哩 ➔ 鐵道紀念館 ➔ 魚町銀天街 ➔ 天婦羅定食 ➔ 小倉站 ➔ B.LEAGUE',
    regionId: 'kitakyushu',
    regionLabel: '門司港・小倉',
    stay: 'Minn 博多 Station East',
    jrPassDay: 2,
    jrTicketAdvice: '博多搭特急 Sonic 至小倉轉普通車往門司港；晚間往返體育館搭球團免費接駁車。',
    teammate1900Cutoff: '17:02 小倉站搭特急 Sonic 返博多，19:00 上線。',
    highlights: ['10:55 門司浮棧橋', '11:12 懷舊展望室', '燒咖哩 Koganemushi', '鐵道紀念館', '19:00 B.LEAGUE'],
    blocks: [
      {
        id: 'd2-1',
        timeRange: '08:00–13:29',
        title: '門司港浮棧橋・懷舊展望室・燒咖哩',
        description:
          '08:00 Minn 博多 Station East（停留 1 小時）\n10:55 門司稅關浮棧橋跡（停留 15 分鐘）\n11:12 門司港懷舊展望室（停留 1 小時）\n12:18 燒咖哩 Koganemushi（停留 1 小時）',
        categories: ['transport', 'sightseeing', 'dining'],
        transportSummary: '博多站搭特急 Sonic 至小倉，轉普通車抵門司港；11:00 藍翼吊橋開橋秀。',
        spots: [
          {
            name: 'Minn 博多 Station East',
            jpName: '福岡市博多区博多駅東2-17-12',
            note: '08:00・停留 1 小時・出發',
            category: 'transport',
          },
          {
            name: '門司稅關浮棧橋跡',
            jpName: '門司税関浮桟橋跡',
            note: '10:55・停留 15 分鐘',
            category: 'sightseeing',
          },
          {
            name: '門司港懷舊展望室',
            jpName: '門司港レトロ展望室',
            note: '11:12・停留 1 小時・俯瞰關門大橋',
            category: 'sightseeing',
          },
          {
            name: '燒咖哩 Koganemushi',
            jpName: 'こがねむし',
            note: '12:18・停留 1 小時・午餐',
            category: 'dining',
          },
        ],
      },
      {
        id: 'd2-2',
        timeRange: '13:29–18:19',
        title: '鐵道紀念館・魚町銀天街・天婦羅定食 Fujishima',
        description:
          '13:29 九州鐵道紀念館（停留 1 小時）\n14:55 魚町銀天街（停留 1 小時）\n15:58 天婦羅定食 Fujishima（停留 1 小時）\n17:02 小倉站（停留 1 小時）',
        categories: ['sightseeing', 'dining', 'transport'],
        teammate1900Note: '17:02（1 人）於小倉站搭特急 Sonic 返博多，回飯店 19:00 上線。',
        spots: [
          {
            name: '九州鐵道紀念館',
            jpName: '九州鉄道記念館',
            note: '13:29・停留 1 小時・門票 ¥310',
            category: 'sightseeing',
          },
          {
            name: '魚町銀天街',
            jpName: '魚町銀天街',
            note: '14:55・停留 1 小時',
            category: 'sightseeing',
          },
          {
            name: '天婦羅定食 Fujishima',
            jpName: '天ぷら定食 藤島',
            note: '15:58・停留 1 小時',
            category: 'dining',
          },
          {
            name: '小倉站',
            jpName: '小倉駅',
            note: '17:02・停留 1 小時',
            category: 'transport',
          },
        ],
      },
      {
        id: 'd2-3',
        timeRange: '18:19–21:31',
        title: 'B.LEAGUE 籃球賽（福岡新銳 vs 埼玉野馬）',
        description:
          '18:19 北九州市立綜合體育館（停留 1 小時）\n19:00 B.LEAGUE 開打，賽後搭免費接駁車回小倉站，轉特急 Sonic 返博多\n20:31 Minn 博多 Station East（停留 1 小時）',
        categories: ['sports_entertainment', 'transport'],
        spots: [
          {
            name: '北九州市立綜合體育館',
            jpName: '北九州市立総合体育館',
            note: '18:19・19:00 開打・福岡新銳 vs 埼玉野馬',
            category: 'sports_entertainment',
          },
          {
            name: 'JR 特急 Sonic',
            jpName: '特急ソニック（小倉 ➔ 博多）',
            note: '賽後轉乘返博多',
            category: 'transport',
          },
          {
            name: 'Minn 博多 Station East',
            jpName: '福岡市博多区博多駅東2-17-12',
            note: '20:31・停留 1 小時・回飯店',
            category: 'transport',
          },
        ],
      },
    ],
  },
  {
    dayNumber: 3,
    date: '2027/02/25',
    weekday: '四',
    shortTitle: '由布院・貓頭鷹之森林・金鱗湖・釜飯心・中洲屋台',
    routeSummary: '由布院之森 ➔ 由布院站 ➔ 貓頭鷹之森林 ➔ 金鱗湖 ➔ 釜飯心 ➔ 中洲屋台',
    regionId: 'yufuin',
    regionLabel: '大分・由布院',
    stay: 'Minn 博多 Station East',
    jrPassDay: 3,
    jrTicketAdvice: '去程搭「由布院之森」（全車指定席必搶）或「由布」；回程搭 16:00 特急「由布」。',
    teammate1900Cutoff: '18:10 抵博多站後外帶晚餐步行回飯店，19:00 上線。',
    highlights: ['由布院之森', '貓頭鷹之森林＆金鱗湖', '釜飯心（純現金）', '中洲屋台街'],
    blocks: [
      {
        id: 'd3-1',
        timeRange: '08:00–16:07',
        title: '由布院特急・貓頭鷹之森林・金鱗湖・釜飯心',
        description:
          '08:00 Minn 博多 Station East（停留 1 小時）\n11:25 由布院站（停留 1 小時）\n12:42 湯布院貓頭鷹之森林（停留 1 小時）\n13:48 金鱗湖（停留 1 小時）\n15:07 由布釜飯 心 湯布院站前店（停留 1 小時）',
        categories: ['transport', 'sightseeing', 'dining'],
        transportSummary: '去程搭「由布院之森」（全車指定席必搶）或「由布」；回程搭 16:00 特急「由布」，約 18:10 抵博多。',
        spots: [
          {
            name: 'Minn 博多 Station East',
            jpName: '福岡市博多区博多駅東2-17-12',
            note: '08:00・停留 1 小時・出發',
            category: 'transport',
          },
          {
            name: '由布院站',
            jpName: '由布院駅',
            note: '11:25・停留 1 小時',
            category: 'transport',
          },
          {
            name: '湯布院貓頭鷹之森林',
            jpName: '湯布院フローラルヴィレッジ',
            note: '12:42・停留 1 小時',
            category: 'sightseeing',
          },
          {
            name: '金鱗湖',
            jpName: '金鱗湖',
            note: '13:48・停留 1 小時',
            category: 'sightseeing',
          },
          {
            name: '由布釜飯 心 湯布院站前店',
            jpName: '由布まぶし 心 由布院駅前支店',
            note: '15:07・停留 1 小時・僅收現金',
            category: 'dining',
          },
        ],
      },
      {
        id: 'd3-2',
        timeRange: '18:30–20:48',
        title: '中洲屋台街晚餐 & 返飯店',
        description:
          '18:30 中洲屋台街（停留 1 小時）\n19:48 Minn 博多 Station East（停留 1 小時）',
        categories: ['dining'],
        teammate1900Note: '18:10 抵博多站買外帶直接步行回飯店，19:00 上線。',
        spots: [
          {
            name: '中洲屋台街',
            jpName: '中洲屋台横丁',
            note: '18:30・停留 1 小時・多數純現金',
            category: 'dining',
          },
          {
            name: 'Minn 博多 Station East',
            jpName: '福岡市博多区博多駅東2-17-12',
            note: '19:48・停留 1 小時・回飯店',
            category: 'transport',
          },
        ],
      },
    ],
  },
  {
    dayNumber: 4,
    date: '2027/02/26',
    weekday: '五',
    shortTitle: '熊本城・勝烈亭・天神地下街・唐吉訶德・Ichimujin',
    routeSummary: '九州新幹線 ➔ 熊本城＆城彩苑 ➔ 勝烈亭 AMU PLAZA熊本店 ➔ 天神地下街 ➔ 唐吉訶德天神本店 ➔ Ichimujin',
    regionId: 'kumamoto',
    regionLabel: '熊本・博多',
    stay: 'Minn 博多 Station East',
    jrPassDay: 4,
    jrTicketAdvice: '預劃九州新幹線來回指定席（單程約 35 分）；熊本市內搭市電，返博多後逛天神。',
    teammate1900Cutoff: '19:00 上線者請提前自天神返飯店。',
    highlights: ['熊本城＆城彩苑', '勝烈亭 AMU PLAZA熊本店', '天神地下街', '唐吉訶德天神本店', 'Ichimujin 拉麵'],
    blocks: [
      {
        id: 'd4-1',
        timeRange: '07:00–13:42',
        title: '九州新幹線・熊本城・櫻之馬場 城彩苑',
        description:
          '07:00 Minn 博多 Station East（停留 1 小時）\n10:08 JR九州 熊本站（停留 1 小時）\n11:37 熊本城（停留 1 小時）\n12:42 櫻之馬場 城彩苑（停留 1 小時）',
        categories: ['transport', 'sightseeing'],
        transportSummary: '博多站搭九州新幹線直達熊本站（約 35 分），市內轉市電。',
        spots: [
          {
            name: 'Minn 博多 Station East',
            jpName: '福岡市博多区博多駅東2-17-12',
            note: '07:00・停留 1 小時・出發',
            category: 'transport',
          },
          {
            name: 'JR九州 熊本站',
            jpName: 'JR 熊本駅',
            note: '10:08・停留 1 小時',
            category: 'transport',
          },
          {
            name: '熊本城',
            jpName: '熊本城 天守閣',
            note: '11:37・停留 1 小時',
            category: 'sightseeing',
          },
          {
            name: '櫻之馬場 城彩苑',
            jpName: '桜の馬場 城彩苑',
            note: '12:42・停留 1 小時',
            category: 'sightseeing',
          },
        ],
      },
      {
        id: 'd4-2',
        timeRange: '14:07–18:04',
        title: '勝烈亭・天神地下街・唐吉訶德',
        description:
          '14:07 勝烈亭 AMU PLAZA熊本店（停留 1 小時）\n15:55 天神地下街（停留 1 小時）\n17:04 唐吉訶德 福岡天神本店（停留 1 小時）',
        categories: ['dining', 'sightseeing'],
        spots: [
          {
            name: '勝烈亭 AMU PLAZA熊本店',
            jpName: '勝烈亭 アミュプラザくまもと店',
            note: '14:07・停留 1 小時・六白黑豚炸豬排',
            category: 'dining',
          },
          {
            name: '天神地下街',
            jpName: '天神地下街',
            note: '15:55・停留 1 小時',
            category: 'sightseeing',
          },
          {
            name: '唐吉訶德 福岡天神本店',
            jpName: 'ドン・キホーテ 福岡天神本店',
            note: '17:04・停留 1 小時・帶護照正本退稅',
            category: 'sightseeing',
          },
        ],
      },
      {
        id: 'd4-3',
        timeRange: '18:19–20:44',
        title: 'Ichimujin 渡邊通拉麵 & 返飯店',
        description:
          '18:19 Ichimujin 渡邊通店（停留 1 小時）\n19:44 Minn 博多 Station East（停留 1 小時）',
        categories: ['dining'],
        teammate1900Note: '19:00 上線者請提前自天神返飯店。',
        spots: [
          {
            name: 'Ichimujin 渡邊通店',
            jpName: '博多豚骨ラーメン いちむじん 渡辺通店',
            note: '18:19・停留 1 小時・豚骨拉麵',
            category: 'dining',
          },
          {
            name: 'Minn 博多 Station East',
            jpName: '福岡市博多区博多駅東2-17-12',
            note: '19:44・停留 1 小時・回飯店',
            category: 'transport',
          },
        ],
      },
    ],
  },
  {
    dayNumber: 5,
    date: '2027/02/27',
    weekday: '六',
    shortTitle: '旦過市場・小倉賽馬場・吉塚鰻魚屋',
    routeSummary: '旦過市場 ➔ 小倉賽馬場（5 小時）➔ 吉塚鰻魚屋',
    regionId: 'kitakyushu',
    regionLabel: '小倉・中洲',
    stay: 'Minn 博多 Station East',
    jrPassDay: 5,
    jrTicketAdvice: 'JR 5 日券最終日：去程特急 Sonic；小倉單軌刷 IC 卡／現金。',
    teammate1900Cutoff: '19:00 上線者請提前返飯店。',
    highlights: ['旦過市場', '小倉賽馬場 5 小時', '吉塚鰻魚屋'],
    blocks: [
      {
        id: 'd5-1',
        timeRange: '08:00–17:04',
        title: '旦過市場 & JRA 小倉賽馬場',
        description:
          '08:00 Minn 博多 Station East（停留 1 小時）\n10:41 旦過市場（停留 1 小時）\n12:04 小倉賽馬場（停留 5 小時）',
        categories: ['transport', 'dining', 'sports_entertainment'],
        transportSummary: '博多搭特急 Sonic 至小倉，轉單軌至競馬場前站。',
        spots: [
          {
            name: 'Minn 博多 Station East',
            jpName: '福岡市博多区博多駅東2-17-12',
            note: '08:00・停留 1 小時・出發',
            category: 'transport',
          },
          {
            name: '旦過市場',
            jpName: '旦過市場',
            note: '10:41・停留 1 小時・大學堂內用大學丼・純現金',
            category: 'dining',
          },
          {
            name: '小倉賽馬場',
            jpName: 'JRA 小倉競馬場',
            note: '12:04・停留 5 小時',
            category: 'sports_entertainment',
          },
        ],
      },
      {
        id: 'd5-2',
        timeRange: '18:54–21:14',
        title: '博多名代 吉塚鰻魚屋晚餐 & 返飯店',
        description:
          '18:54 博多名代 吉塚鰻魚屋（停留 1 小時）\n20:14 Minn 博多 Station East（停留 1 小時）',
        categories: ['dining'],
        teammate1900Note: '19:00 上線者請提前返飯店。',
        spots: [
          {
            name: '博多名代 吉塚鰻魚屋',
            jpName: '博多名代 吉塚うなぎ屋',
            note: '18:54・停留 1 小時',
            category: 'dining',
          },
          {
            name: 'Minn 博多 Station East',
            jpName: '福岡市博多区博多駅東2-17-12',
            note: '20:14・停留 1 小時・回飯店',
            category: 'transport',
          },
        ],
      },
    ],
  },
  {
    dayNumber: 6,
    date: '2027/02/28',
    weekday: '日',
    shortTitle: '博多阪急採買・星宇 JX843 返台',
    routeSummary: '博多阪急補貨 ➔ 計程車往機場 ➔ JX843 返台',
    regionId: 'hakata',
    regionLabel: '博多・返程',
    stay: 'JX843 返台',
    jrTicketAdvice: 'JR 5 日券已屆滿；搭計程車直達機場。',
    highlights: ['10:00 博多阪急', 'JX843 返台'],
    blocks: [
      {
        id: 'd6-1',
        timeRange: '10:00–10:41',
        title: '博多阪急最後採買',
        description:
          '10:00 博多阪急（停留 20 分鐘）\n10:41 福岡機場國際線航廈（停留 1 小時）',
        categories: ['sightseeing', 'transport'],
        spots: [
          {
            name: '博多阪急百貨',
            jpName: '博多阪急',
            note: '10:00・停留 20 分鐘・最後採買',
            category: 'sightseeing',
          },
        ],
      },
      {
        id: 'd6-2',
        timeRange: '10:41–返台',
        title: '搭計程車往機場 & 星宇 JX843 返台',
        description:
          '10:41 福岡機場國際線航廈（停留 1 小時）\n12:10 星宇航空 JX843 福岡 ➔ 桃園（約 2 小時 40 分）',
        categories: ['transport'],
        transportSummary: '分搭 2 台計程車（¥1,600/台，10–15 分）直達國際線航廈，起飛前 2.5 小時報到。',
        spots: [
          {
            name: '福岡機場國際線',
            jpName: '福岡空港 国際線ターミナル',
            note: '10:41・停留 1 小時・起飛前 2.5 小時報到',
            category: 'transport',
          },
          {
            name: '星宇航空 JX843',
            jpName: '福岡 FUK ➔ 桃園 TPE',
            note: '12:10 起飛・返台航班',
            category: 'transport',
          },
        ],
      },
    ],
  },
];

export const JR_SEAT_SLOTS: JrSeatSlot[] = [
  {
    id: 'seat-1',
    slotNumber: 1,
    dayNumber: 3,
    route: '博多 ➔ 由布院（早班）',
    train: 'JR 特急「由布院之森」（全車指定席）',
    priority: '必搶指定席',
    bookingNote: '2027/01/25 台灣時間 09:00 準時搶劃。',
    defaultBooked: false,
  },
  {
    id: 'seat-2',
    slotNumber: 2,
    dayNumber: 3,
    route: '由布院 ➔ 博多（16:00）',
    train: 'JR 特急「由布」',
    priority: '必搶指定席',
    bookingNote: '16:00 發車、18:10 抵博多，銜接分流與晚餐。',
    defaultBooked: false,
  },
  {
    id: 'seat-3',
    slotNumber: 3,
    dayNumber: 4,
    route: '博多 ➔ 熊本（上午）',
    train: '九州新幹線（約 35 分）',
    priority: '建議預劃',
    bookingNote: '4 人相鄰座位直達 JR 熊本站，10:08 抵站。',
    defaultBooked: false,
  },
  {
    id: 'seat-4',
    slotNumber: 4,
    dayNumber: 4,
    route: '熊本 ➔ 博多（午後）',
    train: '九州新幹線',
    priority: '建議預劃',
    bookingNote: '午後返博多，銜接 15:55 天神地下街。',
    defaultBooked: false,
  },
  {
    id: 'seat-5',
    slotNumber: 5,
    dayNumber: 2,
    route: '博多 ↔ 小倉（選用）',
    train: 'JR 特急 Sonic',
    priority: '彈性保留',
    bookingNote: '可搭自由席，此額度視人潮保留。',
    defaultBooked: false,
  },
  {
    id: 'seat-6',
    slotNumber: 6,
    dayNumber: 5,
    route: '小倉 ➔ 博多（16:50）',
    train: 'JR 特急 Sonic',
    priority: '彈性保留',
    bookingNote: '賽馬場 17:04 結束後返博多，先劃位保底有座。',
    defaultBooked: false,
  },
];

export const INITIAL_CHECKLIST: ChecklistItem[] = [
  {
    id: 'chk-1',
    group: '交通與搶票',
    title: '搶劃 Day 3「由布院之森」與指定席',
    detail: '1 個月前台灣時間 09:00 準時開搶。',
    deadline: '2027/01/25 09:00',
  },
  {
    id: 'chk-2',
    group: '交通與搶票',
    title: '預購 JR 北九州 5 日券（02/23–02/27）',
    detail: 'Day 1 抵達後至博多站兌換並領取指定席票。',
    deadline: '出發前完成',
  },
  {
    id: 'chk-3',
    group: '住宿與賽事',
    title: '訂位大東園 & 買 B.LEAGUE 球票',
    detail: 'Day 1 18:54 大東園訂位；預購 Day 2 籃球票。',
    deadline: '出發前完成',
  },
  {
    id: 'chk-4',
    group: '行前票券',
    title: '備妥純現金店家日幣現鈔＆零錢',
    detail: 'Day 3 由布釜飯 心、Day 5 旦過市場、中洲屋台多數僅收現金。',
    deadline: '出發前換匯',
  },
  {
    id: 'chk-5',
    group: '行前票券',
    title: 'Day 4 唐吉訶德天神本店退稅：護照正本＆電子券',
    detail: '免稅必帶護照正本（影本／照片無效），先存優惠券。',
    deadline: 'Day 4 必帶',
  },
  {
    id: 'chk-6',
    group: '住宿與賽事',
    title: '核對 JX842/843 機票＆Minn 博多訂房單',
    detail: '飯店地址：福岡市博多区博多駅東2-17-12。',
    deadline: '出發前 48 小時',
  },
];

export const INITIAL_PACKING_ITEMS: PackingItem[] = [
  {
    id: 'pack-1',
    category: '證件票券',
    title: '護照正本（效期 6 個月以上）',
    note: '換 JR Pass 與 Day 5 唐吉訶德退稅必帶正本。',
    essential: true,
  },
  {
    id: 'pack-2',
    category: '證件票券',
    title: '日幣現鈔零錢、信用卡、交通 IC 卡',
    note: '釜飯心／旦過／屋台／賽馬用現金；Suica/ICOCA 搭市電與單軌。',
    essential: true,
  },
  {
    id: 'pack-3',
    category: '證件票券',
    title: 'eSIM、數位憑證與唐吉訶德優惠券',
    note: '機票、飯店、JR Pass、B.LEAGUE 球票與免稅券。',
    essential: true,
  },
  {
    id: 'pack-4',
    category: '保暖穿搭',
    title: '防風羽絨外套或厚大衣',
    note: '由布院近 0°C、門司港海風、屋台與賽馬場看台必備。',
    essential: true,
  },
  {
    id: 'pack-5',
    category: '保暖穿搭',
    title: '發熱衣與洋蔥式上衣（6 天份）',
    note: '室外冷、室內暖氣強，好穿脫為佳。',
  },
  {
    id: 'pack-6',
    category: '保暖穿搭',
    title: '圍巾、毛帽、暖暖包',
    note: '門司港開橋與金鱗湖畔防風。',
  },
  {
    id: 'pack-7',
    category: '保暖穿搭',
    title: '好走防滑鞋與厚襪',
    note: '每日預估步行 1.2–1.5 萬步。',
  },
  {
    id: 'pack-8',
    category: '3C與日用',
    title: '行動電源（限手提登機）',
    note: '建議 10,000mAh 以上，供導航、查車班與拍照。',
    essential: true,
  },
  {
    id: 'pack-9',
    category: '3C與日用',
    title: '充電線與多孔插頭（100V 雙扁頭）',
    note: '與台灣雙扁頭相容（三孔才需轉接）。',
  },
  {
    id: 'pack-10',
    category: '3C與日用',
    title: '輕便摺疊傘',
    note: '2 月底偶有短暫陣雨。',
  },
  {
    id: 'pack-11',
    category: '3C與日用',
    title: '常備藥品、護唇膏、保濕乳液',
    note: '冬季暖氣乾燥，備感冒／腸胃藥。',
  },
  {
    id: 'pack-12',
    category: '3C與日用',
    title: '輕便摺疊購物袋',
    note: 'AMU PLAZA、唐吉訶德與博多阪急採買用。',
  },
];
