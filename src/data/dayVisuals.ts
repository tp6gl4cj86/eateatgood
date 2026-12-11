import day0Photo from '../assets/images/day0_pizza_party_1795496150447.jpg';
import day1Photo from '../assets/images/day1_hakata_yakiniku_1795496151234.jpg';
import day2Photo from '../assets/images/day2_mojiko_harbor_1795496149780.jpg';
import day3Photo from '../assets/images/day3_yufuin_kinrin_1795496148658.jpg';
import day4Photo from '../assets/images/day4_kumamoto_castle_1795496148433.jpg';
import day5Photo from '../assets/images/day5_kokura_racecourse_1795496149674.jpg';
import day6Photo from '../assets/images/day6_hakata_station_1795496148850.jpg';
import { ActivityCategory } from './itineraryData';

export interface ActivityBreakdownSlice {
  category: ActivityCategory;
  label: string;
  hours: number;
}

export interface TimelineVisualSlot {
  blockId: string;
  shortLabel: string;
  startHour: number;
  endHour: number;
  primaryCategory: ActivityCategory;
}

export interface TransitRouteNode {
  name: string;
  detail: string;
  modeToNext?: string;
  durationToNext?: string;
}

export interface DayCrewPlan {
  headline: string;
  fullCrew: string[];
  specialNote?: string;
  specialMembers?: string[];
}

export interface DayVisualProfile {
  dayNumber: number;
  photo: string;
  photoAlt: string;
  figureCaption: string;
  locationStamp: string;
  paceLabel: string;
  paceLevel: 1 | 2 | 3 | 4 | 5;
  estimatedSteps: number;
  walkingKm: number;
  localTransitMinutes: number;
  activityBreakdown: ActivityBreakdownSlice[];
  timelineSlots: TimelineVisualSlot[];
  cutoffHour?: number;
  cutoffLabel?: string;
  routeNodes: TransitRouteNode[];
  crewPlan: DayCrewPlan;
}

export const CATEGORY_COLORS: Record<
  ActivityCategory,
  { fill: string; soft: string; text: string; label: string }
> = {
  transport: {
    fill: '#1E3A5F',
    soft: '#EBF0F6',
    text: '#1E3A5F',
    label: '鐵道交通',
  },
  sightseeing: {
    fill: '#2F6B4F',
    soft: '#EBF4EE',
    text: '#22543D',
    label: '景點散策',
  },
  dining: {
    fill: '#B4692B',
    soft: '#FBF1E6',
    text: '#924D18',
    label: '九州美食',
  },
  sports_entertainment: {
    fill: '#B43E2B',
    soft: '#FDF1EE',
    text: '#991B1B',
    label: '賽事娛樂',
  },
};

export const DAY_VISUAL_PROFILES: Record<number, DayVisualProfile> = {
  0: {
    dayNumber: 0,
    photo: day0Photo,
    photoAlt: '樂house 行前披薩開趴夜',
    figureCaption: '樂HOUSE社區 · 行前披薩夜',
    locationStamp: '台灣',
    paceLabel: '輕鬆暖身',
    paceLevel: 1,
    estimatedSteps: 2800,
    walkingKm: 2.0,
    localTransitMinutes: 20,
    activityBreakdown: [
      { category: 'dining', label: '披薩開趴', hours: 2.0 },
      { category: 'sports_entertainment', label: '暖身交流', hours: 1.5 },
      { category: 'transport', label: '行前核對', hours: 0.5 },
    ],
    timelineSlots: [
      {
        blockId: 'd0-1',
        shortLabel: '樂house 披薩夜＆核對',
        startHour: 19.0,
        endHour: 22.5,
        primaryCategory: 'dining',
      },
    ],
    routeNodes: [
      { name: '各自出發', detail: '帶護照與日幣現鈔', modeToNext: '集合', durationToNext: '20 分' },
      { name: '樂HOUSE社區', detail: '披薩開趴與行前確認', modeToNext: '隔日', durationToNext: 'JX842' },
      { name: '桃園機場', detail: '10:00 抵福岡' },
    ],
    crewPlan: {
      headline: '4 人全員集合',
      fullCrew: ['假髮', '班表人', '尼哥', '跟隨俠'],
    },
  },
  1: {
    dayNumber: 1,
    photo: day1Photo,
    photoAlt: '博多炭火和牛燒肉',
    figureCaption: '大東園和牛・博多半日散策',
    locationStamp: '福岡・博多',
    paceLabel: '充實起跑',
    paceLevel: 3,
    estimatedSteps: 12200,
    walkingKm: 8.6,
    localTransitMinutes: 25,
    activityBreakdown: [
      { category: 'transport', label: '抵飯店＆換票', hours: 3.5 },
      { category: 'sightseeing', label: '運河城＆川端通', hours: 2.5 },
      { category: 'dining', label: 'ShinShin＆大東園', hours: 2.0 },
      { category: 'sports_entertainment', label: 'Plaza 博多', hours: 3.5 },
    ],
    timelineSlots: [
      {
        blockId: 'd1-1',
        shortLabel: '機場 ➔ 寄行李',
        startHour: 12.0,
        endHour: 13.17,
        primaryCategory: 'transport',
      },
      {
        blockId: 'd1-2',
        shortLabel: 'ShinShin ➔ 運河城 ➔ 櫛田神社 ➔ 川端通',
        startHour: 14.4,
        endHour: 18.8,
        primaryCategory: 'sightseeing',
      },
      {
        blockId: 'd1-3',
        shortLabel: '大東園燒肉 ➔ Plaza 博多',
        startHour: 18.9,
        endHour: 22.32,
        primaryCategory: 'dining',
      },
    ],
    cutoffHour: 18.75,
    cutoffLabel: '18:45 計程車返飯店（6 分）',
    routeNodes: [
      { name: '福岡機場 FUK', detail: '11:00 抵達・12:00 機場停留', modeToNext: '2 台計程車', durationToNext: '10 分' },
      { name: '博多站＆ShinShin', detail: '換 JR 券＋午餐', modeToNext: '步行', durationToNext: '15 分' },
      { name: '運河城＆櫛田神社＆川端通', detail: '15:37–18:48 逛街', modeToNext: '步行', durationToNext: '5 分' },
      { name: '大東園 / Plaza', detail: '18:54 燒肉 ➔ 柏青哥' },
    ],
    crewPlan: {
      headline: '18:45 餐後分流（1 人返飯店・3 人 Plaza）',
      fullCrew: ['假髮', '班表人', '尼哥', '跟隨俠'],
    },
  },
  2: {
    dayNumber: 2,
    photo: day2Photo,
    photoAlt: '門司港懷舊區與藍翼門司吊橋',
    figureCaption: '門司港開橋秀・小倉 B.LEAGUE',
    locationStamp: '門司港・小倉',
    paceLabel: '熱血滿載',
    paceLevel: 5,
    estimatedSteps: 15200,
    walkingKm: 10.9,
    localTransitMinutes: 165,
    activityBreakdown: [
      { category: 'sightseeing', label: '門司港＆小倉', hours: 5.0 },
      { category: 'sports_entertainment', label: 'B.LEAGUE', hours: 3.0 },
      { category: 'transport', label: 'Sonic＆接駁', hours: 3.5 },
      { category: 'dining', label: '燒咖哩＆賽前餐', hours: 2.75 },
    ],
    timelineSlots: [
      {
        blockId: 'd2-1',
        shortLabel: '浮棧橋・展望室・燒咖哩',
        startHour: 8.0,
        endHour: 13.48,
        primaryCategory: 'sightseeing',
      },
      {
        blockId: 'd2-2',
        shortLabel: '鐵道館・銀天街・Fujishima',
        startHour: 13.48,
        endHour: 18.32,
        primaryCategory: 'dining',
      },
      {
        blockId: 'd2-3',
        shortLabel: '19:00 B.LEAGUE ➔ 接駁返博多',
        startHour: 18.32,
        endHour: 21.52,
        primaryCategory: 'sports_entertainment',
      },
    ],
    cutoffHour: 17.03,
    cutoffLabel: '17:02 小倉搭 Sonic 返博多',
    routeNodes: [
      { name: '博多站', detail: '08:00 出發', modeToNext: 'Sonic＋普通', durationToNext: '70 分' },
      { name: '門司港', detail: '浮棧橋・展望室・燒咖哩', modeToNext: '普通車', durationToNext: '15 分' },
      { name: '小倉站＆商場', detail: '鐵道館・銀天街・Fujishima', modeToNext: '免費接駁', durationToNext: '20 分' },
      { name: '綜合體育館', detail: '19:00 B.LEAGUE', modeToNext: '接駁＋Sonic', durationToNext: '80 分' },
    ],
    crewPlan: {
      headline: '17:02 分流（1 人返博多・3 人看球）',
      fullCrew: ['假髮', '班表人', '尼哥', '跟隨俠'],
    },
  },
  3: {
    dayNumber: 3,
    photo: day3Photo,
    photoAlt: '冬日由布院金鱗湖與由布岳',
    figureCaption: '由布院金鱗湖・釜飯心・中洲屋台',
    locationStamp: '由布院・中洲',
    paceLabel: '豐富漫遊',
    paceLevel: 4,
    estimatedSteps: 14200,
    walkingKm: 10.1,
    localTransitMinutes: 290,
    activityBreakdown: [
      { category: 'transport', label: '由布院特急', hours: 5.5 },
      { category: 'sightseeing', label: '湯之坪＆金鱗湖', hours: 3.5 },
      { category: 'dining', label: '釜飯・屋台', hours: 2.0 },
    ],
    timelineSlots: [
      {
        blockId: 'd3-1',
        shortLabel: '特急 ➔ 貓頭鷹・金鱗湖・釜飯心',
        startHour: 8.0,
        endHour: 16.12,
        primaryCategory: 'sightseeing',
      },
      {
        blockId: 'd3-2',
        shortLabel: '中洲屋台街 ➔ 返飯店',
        startHour: 18.5,
        endHour: 20.8,
        primaryCategory: 'dining',
      },
    ],
    cutoffHour: 18.17,
    cutoffLabel: '18:10 抵博多買外帶返飯店',
    routeNodes: [
      { name: '博多站', detail: '08:00 出發', modeToNext: '由布院之森', durationToNext: '135 分' },
      { name: '由布院小鎮', detail: '湯之坪・貓頭鷹・金鱗湖', modeToNext: '步行', durationToNext: '回車站' },
      { name: '由布釜飯 心', detail: '15:07 離峰（純現金）', modeToNext: '特急由布', durationToNext: '130 分' },
      { name: '中洲屋台街', detail: '18:30 晚餐' },
    ],
    crewPlan: {
      headline: '18:10 博多站分流（1 人返飯店・3 人屋台）',
      fullCrew: ['假髮', '班表人', '尼哥', '跟隨俠'],
    },
  },
  4: {
    dayNumber: 4,
    photo: day4Photo,
    photoAlt: '冬日晴空下的熊本城天守閣',
    figureCaption: '熊本城・勝烈亭・Ichimujin',
    locationStamp: '熊本・博多天神',
    paceLabel: '經典充實',
    paceLevel: 4,
    estimatedSteps: 15200,
    walkingKm: 10.9,
    localTransitMinutes: 135,
    activityBreakdown: [
      { category: 'sightseeing', label: '熊本城＆天神', hours: 5.5 },
      { category: 'dining', label: '勝烈亭＆Ichimujin', hours: 2.0 },
      { category: 'transport', label: '新幹線＆市電', hours: 2.5 },
    ],
    timelineSlots: [
      {
        blockId: 'd4-1',
        shortLabel: '新幹線 ➔ 熊本城・城彩苑',
        startHour: 7.0,
        endHour: 13.7,
        primaryCategory: 'sightseeing',
      },
      {
        blockId: 'd4-2',
        shortLabel: '勝烈亭 ➔ 天神地下街 ➔ 唐吉訶德',
        startHour: 14.12,
        endHour: 18.07,
        primaryCategory: 'dining',
      },
      {
        blockId: 'd4-3',
        shortLabel: 'Ichimujin 拉麵 ➔ 返飯店',
        startHour: 18.32,
        endHour: 20.73,
        primaryCategory: 'dining',
      },
    ],
    cutoffHour: 19.0,
    cutoffLabel: '19:00 上線者提前返飯店',
    routeNodes: [
      { name: '博多站', detail: '08:00 出發', modeToNext: '九州新幹線', durationToNext: '35 分' },
      { name: '熊本城＆城彩苑', detail: '11:37–13:42', modeToNext: '步行', durationToNext: '7 分' },
      { name: '勝烈亭＆天神', detail: '14:07 勝烈亭 AMU PLAZA熊本店', modeToNext: '市電＋新幹線', durationToNext: '70 分' },
      { name: '天神＆Ichimujin', detail: '15:55 地下街 ➔ 18:19 拉麵' },
    ],
    crewPlan: {
      headline: '19:00 上線者提前返飯店（3 人 Ichimujin）',
      fullCrew: ['假髮', '班表人', '尼哥', '跟隨俠'],
    },
  },
  5: {
    dayNumber: 5,
    photo: day5Photo,
    photoAlt: '週六小倉競馬場草地賽馬',
    figureCaption: '旦過大學丼・JRA 小倉賽馬・吉塚鰻魚',
    locationStamp: '小倉・中洲',
    paceLabel: '全日熱戰',
    paceLevel: 4,
    estimatedSteps: 13600,
    walkingKm: 9.7,
    localTransitMinutes: 145,
    activityBreakdown: [
      { category: 'sports_entertainment', label: '小倉賽馬場', hours: 5.0 },
      { category: 'dining', label: '大學丼＆吉塚', hours: 2.75 },
      { category: 'transport', label: '特急＆單軌', hours: 2.6 },
    ],
    timelineSlots: [
      {
        blockId: 'd5-1',
        shortLabel: '旦過市場 ➔ 賽馬場 5 小時',
        startHour: 8.0,
        endHour: 17.07,
        primaryCategory: 'sports_entertainment',
      },
      {
        blockId: 'd5-2',
        shortLabel: '吉塚鰻魚屋 ➔ 返飯店',
        startHour: 18.9,
        endHour: 21.23,
        primaryCategory: 'dining',
      },
    ],
    cutoffHour: 19.0,
    cutoffLabel: '19:00 上線者提前返飯店',
    routeNodes: [
      { name: '博多站', detail: '08:00 出發', modeToNext: 'Sonic', durationToNext: '45 分' },
      { name: '旦過市場', detail: '10:41 大學丼（現金）', modeToNext: '單軌', durationToNext: '15 分' },
      { name: 'JRA 小倉賽馬場', detail: '12:04–17:04（5 小時）', modeToNext: '單軌＋Sonic', durationToNext: '85 分' },
      { name: '吉塚鰻魚屋', detail: '18:54 晚餐' },
    ],
    crewPlan: {
      headline: '19:00 上線者提前返飯店（3 人吉塚）',
      fullCrew: ['假髮', '班表人', '尼哥', '跟隨俠'],
    },
  },
  6: {
    dayNumber: 6,
    photo: day6Photo,
    photoAlt: '博多車站與九州伴手禮',
    figureCaption: '博多阪急採買・JX843 返台',
    locationStamp: '博多・福岡空港',
    paceLabel: '從容返程',
    paceLevel: 2,
    estimatedSteps: 7600,
    walkingKm: 5.4,
    localTransitMinutes: 15,
    activityBreakdown: [
      { category: 'sightseeing', label: '博多阪急採買', hours: 0.35 },
      { category: 'transport', label: '往機場＆登機', hours: 1.5 },
    ],
    timelineSlots: [
      {
        blockId: 'd6-1',
        shortLabel: '博多阪急採買 20 分鐘',
        startHour: 10.0,
        endHour: 10.68,
        primaryCategory: 'sightseeing',
      },
      {
        blockId: 'd6-2',
        shortLabel: '機場 ➔ JX843 返台',
        startHour: 10.68,
        endHour: 13.83,
        primaryCategory: 'transport',
      },
    ],
    routeNodes: [
      { name: 'Minn 博多', detail: '10:00 博多阪急', modeToNext: '步行', durationToNext: '8 分' },
      { name: '博多阪急', detail: '10:00–10:20 補貨', modeToNext: '計程車', durationToNext: '15 分' },
      { name: '福岡機場', detail: '10:41 抵達・起飛前 2.5h 報到', modeToNext: 'JX843', durationToNext: '前 2.5h' },
      { name: '桃園機場 TPE', detail: '平安返台' },
    ],
    crewPlan: {
      headline: '4 人全員返台',
      fullCrew: ['假髮', '班表人', '尼哥', '跟隨俠'],
    },
  },
};
