import {
  ArrowDownRight,
  Building2,
  CarTaxiFront,
  Check,
  Copy,
  ExternalLink,
  BedDouble,
  Gamepad2,
  Luggage,
  MapPin,
  Plane,
  Trophy,
} from 'lucide-react';
import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  ItineraryTabIcon,
  OverviewTabIcon,
  RailMapTabIcon,
} from './components/TabNavIcons';
import { CurrencyConverterSection } from './components/CurrencyConverterSection';
import { HeroWeatherWidget } from './components/HeroWeatherWidget';
import { ItinerarySection } from './components/ItinerarySection';
import { StaySection } from './components/StaySection';

const RacingCardsSection = lazy(() =>
  import('./components/RacingCardsSection').then((m) => ({ default: m.RacingCardsSection }))
);
const OcardRushGame = lazy(() =>
  import('./games/ocard-rush/OcardRushGame').then((m) => ({ default: m.OcardRushGame }))
);
import { KyushuRailMap } from './components/KyushuRailMap';
import { LogisticsSection } from './components/LogisticsSection';
import {
  DEFAULT_DAILY_BUDGETS,
  DailyBudgetEntry,
  OverviewBudgetWidget,
} from './components/OverviewBudgetWidget';
import { OverviewFoodMapWidget } from './components/OverviewFoodMapWidget';
import { SouvenirSection } from './components/SouvenirSection';
import { TripCountdownBar } from './components/TripCountdownBar';
import { TripOverviewVisualStrip } from './components/TripOverviewVisualStrip';
import { TaxiCardModal } from './components/UtilityModals';
import {
  ChecklistItem,
  DAYS_ITINERARY,
  INITIAL_CHECKLIST,
  INITIAL_PACKING_ITEMS,
  PackingCategory,
  PackingItem,
  RailDestination,
  TRIP_OVERVIEW,
} from './data/itineraryData';
import { TemperatureUnit, useKyushuWeather } from './hooks/useKyushuWeather';
import { useReveal } from './hooks/useReveal';
import { useSeenOnce } from './hooks/useReveal';

const STORAGE_KEY = 'faker-travel-kyushu-2027-state-v1';

type ActiveTab =
  | { type: 'overview' }
  | { type: 'rail-map' }
  | { type: 'logistics' }
  | { type: 'currency' }
  | { type: 'racing' }
  | { type: 'stay' }
  | { type: 'ocard-rush' }
  | { type: 'day'; day: number | 'all' };

interface PersistedState {
  completedBlocks: Record<string, boolean>;
  bookedSeats: Record<string, boolean>;
  checkedItems: Record<string, boolean>;
  customItems: ChecklistItem[];
  checkedPacking: Record<string, boolean>;
  customPacking: PackingItem[];
  budgetEntries: DailyBudgetEntry[];
}

function loadPersistedState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        completedBlocks: {},
        bookedSeats: {},
        checkedItems: {},
        customItems: [],
        checkedPacking: {},
        customPacking: [],
        budgetEntries: DEFAULT_DAILY_BUDGETS,
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      completedBlocks: parsed.completedBlocks ?? {},
      bookedSeats: parsed.bookedSeats ?? {},
      checkedItems: parsed.checkedItems ?? {},
      customItems: Array.isArray(parsed.customItems) ? parsed.customItems : [],
      checkedPacking: parsed.checkedPacking ?? {},
      customPacking: Array.isArray(parsed.customPacking) ? parsed.customPacking : [],
      budgetEntries:
        Array.isArray(parsed.budgetEntries) && parsed.budgetEntries.length > 0
          ? parsed.budgetEntries
          : DEFAULT_DAILY_BUDGETS,
    };
  } catch {
    return {
      completedBlocks: {},
      bookedSeats: {},
      checkedItems: {},
      customItems: [],
      checkedPacking: {},
      customPacking: [],
      budgetEntries: DEFAULT_DAILY_BUDGETS,
    };
  }
}

/* 分頁寫進網址 hash（#/racing、#/day/3…），重新整理留在原分頁 */
function tabFromHash(): ActiveTab {
  const m = window.location.hash.replace(/^#\/?/, '').split('/');
  switch (m[0]) {
    case 'rail-map': return { type: 'rail-map' };
    case 'logistics': return { type: 'logistics' };
    case 'currency': return { type: 'currency' };
    case 'racing': return { type: 'racing' };
    case 'stay': return { type: 'stay' };
    case 'ocard-rush': return { type: 'ocard-rush' };
    case 'day': {
      const d = m[1] === 'all' ? 'all' : Number(m[1]);
      return { type: 'day', day: d === 'all' || (d >= 0 && d <= 6) ? d : 1 };
    }
    default: return { type: 'overview' };
  }
}
function hashFromTab(tab: ActiveTab): string {
  return tab.type === 'day' ? `#/day/${tab.day}` : `#/${tab.type}`;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => tabFromHash());
  // Mobile tabbar gold indicator: enable its slide transition only after
  // first paint so the initial position is placed without animation.
  const [tabbarReady, setTabbarReady] = useState(false);
  useEffect(() => {
    const raf = requestAnimationFrame(() => setTabbarReady(true));
    return () => cancelAnimationFrame(raf);
  }, []);
  useEffect(() => {
    const h = hashFromTab(activeTab);
    if (window.location.hash !== h) {
      window.history.replaceState(null, '', h);
    }
  }, [activeTab]);
  useEffect(() => {
    const onHash = () => setActiveTab(tabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const dayRailRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (activeTab.type !== 'day') return;
    const rail = dayRailRef.current;
    const btn = rail?.querySelector<HTMLElement>(`[data-day="${activeTab.day}"]`);
    if (rail && btn) {
      const delta = btn.getBoundingClientRect().left - rail.getBoundingClientRect().left;
      rail.scrollTo({ left: Math.max(0, rail.scrollLeft + delta - 12), behavior: 'smooth' });
    }
  }, [activeTab]);

  const mobileTabIndex = (
    ['overview', 'day', 'rail-map', 'racing', 'stay'] as const
  ).indexOf(activeTab.type as 'overview' | 'day' | 'rail-map' | 'racing' | 'stay');
  const [lastViewedDay, setLastViewedDay] = useState<number | 'all'>(1);
  const [selectedRegion, setSelectedRegion] = useState<RailDestination['id']>('hakata');
  const [taxiCardOpen, setTaxiCardOpen] = useState(false);
  const [addressCopied, setAddressCopied] = useState(false);
  const [tempUnit, setTempUnit] = useState<TemperatureUnit>('C');
  const [jpyToTwdRate, setJpyToTwdRate] = useState<number>(0.21);

  const { forecast, dataSource } = useKyushuWeather();

  // Scroll-reveal for `.reveal` elements; re-runs when the tab changes.
  useReveal(activeTab);
  const [state, setState] = useState<PersistedState>(() => loadPersistedState());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }, [state]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Overview entrance animation runs only on the first visit; coming
  // back later renders the cards already in place instead of replaying
  // every card animation.
  const overviewSeen = useSeenOnce('overview');

  const handleOpenTab = (tab: ActiveTab) => {
    const sameTab =
      activeTab.type === tab.type &&
      (tab.type !== 'day' ||
        (activeTab.type === 'day' && activeTab.day === tab.day));
    if (tab.type === 'day') {
      setLastViewedDay(tab.day);
    }
    setActiveTab(tab);
    // Tapping the tab you are already on must not scroll anywhere.
    if (!sameTab) {
      scrollToTop();
    }
  };

  const handleJumpToDay = (day: number | 'all') => {
    const alreadyOnDay = activeTab.type === 'day';
    setLastViewedDay(day);
    setActiveTab({ type: 'day', day });
    if (alreadyOnDay) {
      // Already viewing the itinerary: slide to the itinerary header only,
      // not to the very top of the page.
      window.requestAnimationFrame(() => {
        document
          .getElementById('itinerary')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    } else {
      scrollToTop();
    }
  };

  const handleCopyHotelAddress = () => {
    navigator.clipboard?.writeText(TRIP_OVERVIEW.hotel.addressJp).catch(() => {});
    setAddressCopied(true);
    window.setTimeout(() => setAddressCopied(false), 1800);
  };

  const handleToggleBlock = (blockId: string) => {
    setState((prev) => ({
      ...prev,
      completedBlocks: {
        ...prev.completedBlocks,
        [blockId]: !prev.completedBlocks[blockId],
      },
    }));
  };

  const handleToggleSeat = (seatId: string) => {
    setState((prev) => ({
      ...prev,
      bookedSeats: {
        ...prev.bookedSeats,
        [seatId]: !prev.bookedSeats[seatId],
      },
    }));
  };

  const handleToggleChecklist = (itemId: string) => {
    setState((prev) => ({
      ...prev,
      checkedItems: {
        ...prev.checkedItems,
        [itemId]: !prev.checkedItems[itemId],
      },
    }));
  };

  const handleAddCustomItem = (title: string, detail: string) => {
    const newItem: ChecklistItem = {
      id: `custom-${Date.now()}`,
      group: '行前票券',
      title,
      detail,
    };
    setState((prev) => ({
      ...prev,
      customItems: [...prev.customItems, newItem],
    }));
  };

  const handleRemoveCustomItem = (itemId: string) => {
    setState((prev) => {
      const nextChecked = { ...prev.checkedItems };
      delete nextChecked[itemId];
      return {
        ...prev,
        checkedItems: nextChecked,
        customItems: prev.customItems.filter((item) => item.id !== itemId),
      };
    });
  };

  const handleTogglePacking = (packingId: string) => {
    setState((prev) => ({
      ...prev,
      checkedPacking: {
        ...prev.checkedPacking,
        [packingId]: !prev.checkedPacking[packingId],
      },
    }));
  };

  const handleAddCustomPacking = (
    category: PackingCategory,
    title: string,
    note: string
  ) => {
    const newItem: PackingItem = {
      id: `custom-pack-${Date.now()}`,
      category,
      title,
      note,
    };
    setState((prev) => ({
      ...prev,
      customPacking: [...prev.customPacking, newItem],
    }));
  };

  const handleRemoveCustomPacking = (packingId: string) => {
    setState((prev) => {
      const nextChecked = { ...prev.checkedPacking };
      delete nextChecked[packingId];
      return {
        ...prev,
        checkedPacking: nextChecked,
        customPacking: prev.customPacking.filter((item) => item.id !== packingId),
      };
    });
  };

  const handleUpdateBudgetEntry = (
    dayNumber: number,
    field: 'budget' | 'actual',
    value: number
  ) => {
    setState((prev) => {
      const exists = prev.budgetEntries.some((entry) => entry.dayNumber === dayNumber);
      const nextEntries = exists
        ? prev.budgetEntries.map((entry) =>
            entry.dayNumber === dayNumber ? { ...entry, [field]: value } : entry
          )
        : [
            ...prev.budgetEntries,
            {
              dayNumber,
              budget: field === 'budget' ? value : 0,
              actual: field === 'actual' ? value : 0,
            },
          ];
      return {
        ...prev,
        budgetEntries: nextEntries,
      };
    });
  };

  const handleResetBudgets = () => {
    setState((prev) => ({
      ...prev,
      budgetEntries: DEFAULT_DAILY_BUDGETS,
    }));
  };

  const handleResetProgress = () => {
    setState((prev) => ({
      completedBlocks: {},
      bookedSeats: {},
      checkedItems: {},
      customItems: [],
      checkedPacking: {},
      customPacking: [],
      budgetEntries: prev.budgetEntries,
    }));
  };

  const currentDayValue = activeTab.type === 'day' ? activeTab.day : null;
  const hotelMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${TRIP_OVERVIEW.hotel.name} ${TRIP_OVERVIEW.hotel.addressJp}`
  )}`;

  const totalBlocks = DAYS_ITINERARY.reduce((n, d) => n + d.blocks.length, 0);
  const doneBlocks = DAYS_ITINERARY.reduce(
    (n, d) => n + d.blocks.filter((b) => state.completedBlocks[b.id]).length,
    0
  );
  const questPct = totalBlocks ? Math.round((doneBlocks / totalBlocks) * 100) : 0;

  const totalPackingCount = INITIAL_PACKING_ITEMS.length + state.customPacking.length;
  const packedCount = [...INITIAL_PACKING_ITEMS, ...state.customPacking].filter(
    (item) => state.checkedPacking[item.id]
  ).length;

  if (activeTab.type === 'ocard-rush') {
    return (
      <Suspense
        fallback={
          <div className="fixed inset-0 bg-[#0B1220] text-[#9A9384] flex items-center justify-center font-mono text-sm">
            載入 Ocard Rush 像素遊戲中…
          </div>
        }
      >
        <OcardRushGame onBackToTravel={() => handleOpenTab({ type: 'overview' })} />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#EDE8DD] flex flex-col overflow-x-clip">
      {/* Strict 3-Zone Top Navigation Bar (scrolls naturally on mobile to preserve 15% sticky budget) */}
      <header className="md:sticky md:top-0 z-40 bg-[#0B1220]/95 backdrop-blur-xs border-b border-white/10">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6 md:px-10 h-14 md:h-16 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <span className="inline-flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenTab({ type: 'overview' })}
              className="font-serif text-xl font-bold tracking-[0.12em] gold-text whitespace-nowrap shrink-0 cursor-pointer"
            >
              {TRIP_OVERVIEW.brand}
            </button>
            <span className="version-badge" aria-label={`版本 ${TRIP_OVERVIEW.version}`}>
              {TRIP_OVERVIEW.version}
            </span>
          </span>

          {/* Zone 2: 3 core section tabs: overview / rail map / daily itinerary (Desktop) */}
          <nav
            aria-label="主分頁導覽"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#C9C2B4]"
          >
            <button
              type="button"
              onClick={() => handleOpenTab({ type: 'overview' })}
              aria-current={activeTab.type === 'overview' ? 'page' : undefined}
              className={`game-chip inline-flex items-center gap-1.5 px-3 py-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab.type === 'overview'
                  ? 'bg-[#F7D774] text-[#1C1917] font-semibold'
                  : 'bg-white/5 hover:bg-white/10 hover:text-white'
              }`}
            >
              <OverviewTabIcon
                filled={activeTab.type === 'overview'}
                className="w-[17px] h-[17px] shrink-0"
              />
              <span>行程總覽</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenTab({ type: 'rail-map' })}
              aria-current={activeTab.type === 'rail-map' ? 'page' : undefined}
              className={`game-chip inline-flex items-center gap-1.5 px-3 py-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab.type === 'rail-map'
                  ? 'bg-[#F7D774] text-[#1C1917] font-semibold'
                  : 'bg-white/5 hover:bg-white/10 hover:text-white'
              }`}
            >
              <RailMapTabIcon
                filled={activeTab.type === 'rail-map'}
                className="w-[17px] h-[17px] shrink-0"
              />
              <span>鐵道路線</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenTab({ type: 'day', day: lastViewedDay })}
              aria-current={activeTab.type === 'day' ? 'page' : undefined}
              className={`game-chip inline-flex items-center gap-1.5 px-3 py-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab.type === 'day'
                  ? 'bg-[#F7D774] text-[#1C1917] font-semibold'
                  : 'bg-white/5 hover:bg-white/10 hover:text-white'
              }`}
            >
              <ItineraryTabIcon
                filled={activeTab.type === 'day'}
                className="w-[17px] h-[17px] shrink-0"
              />
              <span>每日行程</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenTab({ type: 'racing' })}
              aria-current={activeTab.type === 'racing' ? 'page' : undefined}
              className={`game-chip inline-flex items-center gap-1.5 px-3 py-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab.type === 'racing'
                  ? 'bg-[#F7D774] text-[#1C1917] font-semibold'
                  : 'bg-white/5 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Trophy className="w-[17px] h-[17px] shrink-0" aria-hidden="true" />
              <span>賽馬專區</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenTab({ type: 'stay' })}
              aria-current={activeTab.type === 'stay' ? 'page' : undefined}
              className={`game-chip inline-flex items-center gap-1.5 px-3 py-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab.type === 'stay'
                  ? 'bg-[#F7D774] text-[#1C1917] font-semibold'
                  : 'bg-white/5 hover:bg-white/10 hover:text-white'
              }`}
            >
              <BedDouble className="w-[17px] h-[17px] shrink-0" aria-hidden="true" />
              <span>住宿紀錄點</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenTab({ type: 'ocard-rush' })}
              aria-current={activeTab.type === 'ocard-rush' ? 'page' : undefined}
              className={`game-chip inline-flex items-center gap-1.5 px-3 py-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab.type === 'ocard-rush'
                  ? 'bg-[#FF7A2F] text-[#1C1917] font-semibold'
                  : 'bg-[#FF7A2F]/15 text-[#FFA066] hover:bg-[#FF7A2F]/25 hover:text-white'
              }`}
            >
              <Gamepad2 className="w-[17px] h-[17px] shrink-0" aria-hidden="true" />
              <span>Ocard 遊戲</span>
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action (Taxi Show Card) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setTaxiCardOpen(true)}
              className="btn-gold game-chip inline-flex items-center gap-2 px-4 min-h-[42px] md:min-h-0 md:py-2 text-sm md:text-xs font-medium rounded-xl active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CarTaxiFront className="w-4 h-4 md:w-3.5 md:h-3.5" />
              <span>司機溝通卡</span>
            </button>
          </div>
        </div>
      </header>

      {/* Concise Departure Countdown Strip */}
      <TripCountdownBar />

      {/* Day rail: itinerary page only */}
      {activeTab.type === 'day' && (
      <div
        role="tablist"
        aria-label="每日行程置頂快速切換"
        className="sticky top-0 md:top-16 z-30 w-full min-w-0 bg-[#0E1626]/95 backdrop-blur-md border-b border-white/10"
      >
        <div ref={dayRailRef} className="max-w-[1180px] mx-auto px-3 sm:px-6 md:px-10 h-12 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {/* Dedicated Day 0 – Day 6 Tabs */}
          {DAYS_ITINERARY.map((day) => {
            const isActive = currentDayValue === day.dayNumber;
            const shortDate = day.date.slice(5);
            return (
              <button
                key={day.dayNumber}
                data-day={day.dayNumber}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleJumpToDay(day.dayNumber)}
                className={`game-chip inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[44px] md:min-h-[36px] text-[15px] md:text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'pill-gradient text-white shadow-lg'
                    : 'text-[#C9C2B4] bg-white/5 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="font-mono tabular-nums font-semibold">Day {day.dayNumber}</span>
                <span className={isActive ? 'text-white/90' : 'text-[#C9C2B4]'}>
                  {day.regionLabel}
                </span>
                <span
                  className={`hidden lg:inline font-mono text-xs tabular-nums ${
                    isActive ? 'text-white/70' : 'text-[#9A9384]'
                  }`}
                >
                  {shortDate}
                </span>
              </button>
            );
          })}

          <span className="h-5 w-px bg-white/15 mx-1 shrink-0" aria-hidden="true" />

          <button
            type="button"
            role="tab"
            aria-selected={currentDayValue === 'all'}
            onClick={() => handleJumpToDay('all')}
            className={`game-chip px-3.5 py-1.5 min-h-[44px] md:min-h-[36px] text-[15px] md:text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              currentDayValue === 'all'
                ? 'bg-[#F7D774] text-[#1C1917] font-semibold'
                : 'text-[#C9C2B4] bg-white/5 hover:bg-white/10 hover:text-white'
            }`}
          >
            完整總表
          </button>
        </div>
      </div>
      )}

      {/* Dedicated Tab Content Area */}
      <main className="flex-1 min-w-0 w-full pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0">
        {/* TAB 1: Overview (Hero + Flight/Hotel Dossier + Ribbon + Weather + Budget) */}
        {activeTab.type === 'overview' && (
          <section id="overview" className={`py-8 md:py-14 ${overviewSeen ? "" : "anim-tab-enter"}`}>
            <div className="max-w-[1180px] mx-auto px-4 sm:px-6 md:px-10">
              {/* Asymmetric 2-Column Editorial Hero */}
              <div className="hero-aurora relative overflow-hidden rounded-[28px] md:rounded-[36px] px-4 sm:px-6 md:px-8 py-7 md:py-10 text-white">
                <div aria-hidden="true" className="aurora-orb aurora-orb-1" />
                <div aria-hidden="true" className="aurora-orb aurora-orb-2" />
                <div aria-hidden="true" className="aurora-orb aurora-orb-3" />
              <div className={`grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-stretch ${overviewSeen ? "" : "anim-hero"}`}>
                {/* Left Column: Title, Deck & Primary Controls */}
                <div className="lg:col-span-7 flex flex-col justify-between">
                  <div>
                    <p className="quest-tag inline-block px-3 py-1 text-[11px] md:text-xs text-[#F7D774] mb-3">
                      MAIN QUEST · {TRIP_OVERVIEW.edition}
                    </p>

                    <h1 className="font-serif text-[clamp(2rem,6.5vw,3.75rem)] font-semibold gold-text leading-[1.22] md:leading-[1.16] tracking-tight headline-balance">
                      {TRIP_OVERVIEW.title}
                    </h1>

                    <p className="mt-4 md:mt-5 text-[17px] md:text-[16px] text-white/85 leading-[1.9] max-w-[54ch]">
                      以博多為圓心連住五晚，持 JR 北九州 5 日券放射暢遊門司港、小倉、由布院與熊本。
                    </p>

                    <div className="mt-5 max-w-[54ch]">
                      <div className="flex items-center justify-between font-mono text-[11px] tracking-[0.18em] text-white/70 mb-1.5">
                        <span>MAIN QUEST · 主線任務進度</span>
                        <span className="tabular-nums">{doneBlocks}/{totalBlocks} · {questPct}%</span>
                      </div>
                      <div className="xp-track" role="progressbar" aria-valuenow={questPct} aria-valuemin={0} aria-valuemax={100} aria-label="行程打卡進度">
                        <div className="xp-fill" style={{ width: `${questPct}%` }} />
                      </div>
                    </div>

                    {/* 4-Member Travel Crew Roster */}
                    <div className="mt-6 pt-5 border-t border-white/15 hidden md:block">
                      <p className="text-sm md:text-xs font-mono tracking-[0.12em] text-white/60 mb-3">
                        TRAVEL CREW · 同行成員（{TRIP_OVERVIEW.members.length} 人）
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {TRIP_OVERVIEW.members.map((member, index) => (
                          <div
                            key={member}
                            className="game-tile px-4 py-3.5 flex items-center justify-between gap-2"
                          >
                            <span className="font-mono text-sm md:text-xs text-[#9A9384] tabular-nums">
                              0{index + 1}
                            </span>
                            <span className="text-[18px] md:text-sm font-semibold text-[#F2EEE6] truncate">
                              {member}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-6 md:mt-7 grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleJumpToDay(0)}
                        className="btn-gold game-chip inline-flex items-center justify-center gap-2 px-5 min-h-[52px] text-[17px] md:text-sm font-medium rounded-2xl active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>Day 0 波奇家皮炎派對</span>
                        <ArrowDownRight className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleJumpToDay(1)}
                        className="btn-glass game-chip inline-flex items-center justify-center gap-2 px-5 min-h-[52px] text-[17px] md:text-sm font-medium rounded-2xl active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>進入 Day 1 九州出發</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenTab({ type: 'logistics' })}
                        className="btn-glass game-chip hidden sm:inline-flex items-center justify-center gap-2 px-5 min-h-[52px] text-[17px] md:text-sm font-medium rounded-2xl active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
                      >
                        <Luggage className="w-4 h-4" />
                        <span>
                          行李清單（{packedCount}/{totalPackingCount}）
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Quick Tab Links */}
                  <div className="mt-7 pt-5 border-t border-white/15 hidden md:flex flex-wrap items-center gap-x-5 gap-y-2.5 text-[17px] md:text-xs text-white/75">
                    <span className="font-mono text-sm md:text-xs text-white/60">快速入口：</span>
                    <button
                      type="button"
                      onClick={() => handleOpenTab({ type: 'rail-map' })}
                      className="hover:text-[#F7D774] hover:underline underline-offset-4 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      北九州鐵道路線圖
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenTab({ type: 'logistics' })}
                      className="hover:text-[#F7D774] hover:underline underline-offset-4 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      JR 6 次指定席＆行李清單
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenTab({ type: 'currency' })}
                      className="hover:text-[#F7D774] hover:underline underline-offset-4 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      日圓台幣幣值轉換
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenTab({ type: 'ocard-rush' })}
                      className="text-[#FFA066] hover:text-[#F7D774] hover:underline underline-offset-4 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      🕹️ Ocard Rush Roguelite
                    </button>
                  </div>
                </div>

                {/* Right Column: Flight & Base Hotel Archival Slip */}
                <div className={`lg:col-span-5 game-card p-5 sm:p-6 md:p-8 flex flex-col justify-between reveal card-lift shadow-[0_20px_50px_rgba(0,0,0,0.55)] ${overviewSeen ? "is-visible" : ""}`}>
                  <div>
                    <div className="flex items-center justify-between text-sm md:text-xs font-mono text-[#9A9384] pb-3.5 border-b border-white/10">
                      <span>FLIGHT &amp; BASE STAY</span>
                      <span className="tabular-nums">STARLUX · HAKATA</span>
                    </div>

                    {/* Flights Block */}
                    <div className="py-4 md:py-5 border-b border-white/10 space-y-3.5">
                      <div className="flex items-center justify-between gap-2 text-[17px] md:text-xs font-medium text-[#F7D774]">
                        <span className="inline-flex items-center gap-2">
                          <Plane className="w-4 h-4 md:w-3.5 md:h-3.5" />
                          <span>星宇航空直飛航班</span>
                        </span>
                        <span className="font-mono text-xs text-[#9A9384] font-normal">
                          皆為當地時間
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <div className="flex items-baseline justify-between gap-2">
                            <p className="text-sm md:text-xs font-mono text-[#9A9384] tabular-nums">
                              去程 · 02/23（二）
                            </p>
                            <p className="font-mono text-[18px] md:text-sm font-semibold text-[#F7D774] tabular-nums">
                              {TRIP_OVERVIEW.flights.outbound.code}
                            </p>
                          </div>
                          <p className="font-mono text-2xl md:text-xl font-semibold text-[#F2EEE6] tabular-nums tracking-tight">
                            {TRIP_OVERVIEW.flights.outbound.departTime}{' '}
                            <span className="text-[#9A9384] font-normal text-lg md:text-base">
                              ➔
                            </span>{' '}
                            {TRIP_OVERVIEW.flights.outbound.arriveTime}
                          </p>
                          <p className="text-[17px] md:text-xs text-[#C9C2B4]">
                            {TRIP_OVERVIEW.flights.outbound.from} ➔{' '}
                            {TRIP_OVERVIEW.flights.outbound.to}
                          </p>
                          <p className="text-sm md:text-[11px] font-mono text-[#9A9384] tabular-nums">
                            飛行{TRIP_OVERVIEW.flights.outbound.duration}
                          </p>
                        </div>

                        <div className="pt-4 sm:pt-0 sm:pl-4 border-t sm:border-t-0 sm:border-l border-white/10 space-y-1.5">
                          <div className="flex items-baseline justify-between gap-2">
                            <p className="text-sm md:text-xs font-mono text-[#9A9384] tabular-nums">
                              回程 · 02/28（日）
                            </p>
                            <p className="font-mono text-[18px] md:text-sm font-semibold text-[#F7D774] tabular-nums">
                              {TRIP_OVERVIEW.flights.inbound.code}
                            </p>
                          </div>
                          <p className="font-mono text-2xl md:text-xl font-semibold text-[#F2EEE6] tabular-nums tracking-tight">
                            {TRIP_OVERVIEW.flights.inbound.departTime}{' '}
                            <span className="text-[#9A9384] font-normal text-lg md:text-base">
                              ➔
                            </span>{' '}
                            {TRIP_OVERVIEW.flights.inbound.arriveTime}
                          </p>
                          <p className="text-[17px] md:text-xs text-[#C9C2B4]">
                            {TRIP_OVERVIEW.flights.inbound.from} ➔{' '}
                            {TRIP_OVERVIEW.flights.inbound.to}
                          </p>
                          <p className="text-sm md:text-[11px] font-mono text-[#9A9384] tabular-nums">
                            飛行{TRIP_OVERVIEW.flights.inbound.duration}
                          </p>
                        </div>
                      </div>

                      <p className="text-sm md:text-[11px] text-[#9A9384]">
                        ＊冬季參考時刻，以實際電子機票為準。
                      </p>
                    </div>

                    {/* Base Hotel Block */}
                    <div className="pt-4 md:pt-5 space-y-2.5">
                      <div className="flex items-center gap-2 text-[17px] md:text-xs font-medium text-[#F7D774]">
                        <Building2 className="w-4 h-4 md:w-3.5 md:h-3.5" />
                        <span>全期五晚連住據點</span>
                      </div>

                      <h2 className="font-serif text-2xl sm:text-xl font-semibold text-[#F2EEE6]">
                        {TRIP_OVERVIEW.hotel.name}
                      </h2>
                      <p className="text-[17px] md:text-xs text-[#C9C2B4] leading-relaxed">
                        {TRIP_OVERVIEW.hotel.access} · {TRIP_OVERVIEW.hotel.nights}
                      </p>
                      <p className="font-mono text-[16px] md:text-xs text-[#E6E0D2] bg-white/5 border border-white/10 rounded-[28px] px-4 py-3 leading-relaxed">
                        {TRIP_OVERVIEW.hotel.postal} {TRIP_OVERVIEW.hotel.addressJp}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={handleCopyHotelAddress}
                      className="inline-flex items-center gap-1.5 min-h-[44px] text-[17px] md:text-xs font-medium text-[#F7D774] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                    >
                      {addressCopied ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                      <span>{addressCopied ? '已複製飯店地址' : '複製地址'}</span>
                    </button>

                    <div className="flex items-center gap-4">
                      <a
                        href={hotelMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 min-h-[44px] text-[17px] md:text-xs font-medium text-[#F7D774] hover:underline underline-offset-4 whitespace-nowrap"
                      >
                        <MapPin className="w-4 h-4" />
                        <span>Google Maps</span>
                        <ExternalLink className="w-3.5 h-3.5 opacity-70" />
                      </a>

                      <button
                        type="button"
                        onClick={() => setTaxiCardOpen(true)}
                        className="min-h-[44px] text-[17px] md:text-xs font-medium text-[#C9C2B4] hover:text-[#F2EEE6] underline underline-offset-4 whitespace-nowrap cursor-pointer"
                      >
                        給司機看
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              </div>

              {/* Full-Width 4-Column Operational Ribbon Below Hero Split */}
              <div className={`mt-8 md:mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 game-card overflow-hidden divide-y lg:divide-y-0 sm:divide-x divide-white/10 reveal shadow-[0_20px_50px_rgba(0,0,0,0.55)] ${overviewSeen ? "is-visible" : ""}`}>
                <div className="p-5 md:p-6">
                  <p className="text-sm md:text-xs font-mono tracking-wider text-[#9A9384]">
                    旅遊日期
                  </p>
                  <p className="mt-1.5 font-mono text-[18px] md:text-base font-semibold text-[#F2EEE6] tabular-nums">
                    2027/02/23–02/28
                  </p>
                  <p className="mt-1 text-[17px] md:text-sm text-[#C9C2B4]">
                    Day 0 開趴 + 6 天 5 夜
                  </p>
                </div>

                <div className="p-5 md:p-6">
                  <p className="text-sm md:text-xs font-mono tracking-wider text-[#9A9384]">
                    主要鐵道票券
                  </p>
                  <p className="mt-1.5 text-[18px] md:text-base font-semibold text-[#F2EEE6]">
                    JR 北九州 5 日券
                  </p>
                  <p className="mt-1 text-[17px] md:text-sm text-[#C9C2B4] tabular-nums">
                    含 6 次免費指定席
                  </p>
                </div>

                <div className="p-5 md:p-6">
                  <p className="text-sm md:text-xs font-mono tracking-wider text-[#9A9384]">
                    關鍵搶票時間
                  </p>
                  <p className="mt-1.5 font-mono text-[18px] md:text-base font-semibold gold-text tabular-nums">
                    2027/01/25 09:00
                  </p>
                  <p className="mt-1 text-[17px] md:text-sm text-[#C9C2B4]">
                    由布院之森來回開搶
                  </p>
                </div>

                <div className="p-5 md:p-6">
                  <p className="text-sm md:text-xs font-mono tracking-wider text-[#9A9384]">
                    機場接送建議
                  </p>
                  <p className="mt-1.5 text-[18px] md:text-base font-semibold text-[#F2EEE6]">
                    2 台計程車直達
                  </p>
                  <p className="mt-1 text-[17px] md:text-sm text-[#C9C2B4] tabular-nums">
                    約 10–15 分 · 約 ¥1,600/台
                  </p>
                </div>
              </div>

              {/* Other tools, collapsed so the overview stays focused on itinerary / time / transport / attractions */}
              <details className={`mt-10 md:mt-12 game-card px-5 py-4 sm:px-6 reveal shadow-[0_20px_50px_rgba(0,0,0,0.55)] ${overviewSeen ? "is-visible" : ""}`}>
                <summary className="cursor-pointer text-[17px] md:text-sm font-medium text-[#F2EEE6] list-none flex items-center justify-between gap-3 min-h-[44px]">
                  <span>其他工具：天氣、預算、美食、伴手禮、行李、匯率</span>
                  <span className="text-[#9A9384] text-sm md:text-xs whitespace-nowrap">點開查看</span>
                </summary>
                <div className="pt-2 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => handleOpenTab({ type: 'logistics' })}
                    className="game-chip inline-flex items-center justify-center gap-2 px-4 min-h-[44px] bg-white/10 border border-white/20 text-white text-[16px] md:text-sm font-medium cursor-pointer"
                  >
                    行李清單與 JR 指定席
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenTab({ type: 'currency' })}
                    className="game-chip inline-flex items-center justify-center gap-2 px-4 min-h-[44px] bg-white/10 border border-white/20 text-white text-[16px] md:text-sm font-medium cursor-pointer"
                  >
                    日圓台幣幣值轉換
                  </button>
                </div>
              {/* 7-Day Editorial Photo Filmstrip Quick-Jump */}
              <div className="mt-10 md:mt-12">
                <TripOverviewVisualStrip
                  onSelectDay={(dayNumber) => handleJumpToDay(dayNumber)}
                  showComparisonChart={false}
                />
              </div>

              {/* Mini Weather Forecast Widget for Late February 2027 */}
              <HeroWeatherWidget
                forecast={forecast}
                dataSource={dataSource}
                unit={tempUnit}
                onChangeUnit={setTempUnit}
                onJumpToDay={handleJumpToDay}
              />

              {/* Trip Budget & Actual Spending Visualization Widget */}
              <OverviewBudgetWidget
                entries={state.budgetEntries}
                jpyToTwdRate={jpyToTwdRate}
                onUpdateEntry={handleUpdateBudgetEntry}
                onResetBudgets={handleResetBudgets}
              />

              {/* Interactive Kyushu Local Gourmet Recommendation Map */}
              <OverviewFoodMapWidget
                jpyToTwdRate={jpyToTwdRate}
                onJumpToDay={handleJumpToDay}
              />

              {/* Fukuoka souvenir shopping list */}
              <SouvenirSection />
              </details>
            </div>
          </section>
        )}

        {/* TAB 2: Dedicated Rail Map View */}
        {activeTab.type === 'rail-map' && (
          <KyushuRailMap
            selectedRegion={selectedRegion}
            onSelectRegion={setSelectedRegion}
            onJumpToDay={handleJumpToDay}
          />
        )}

        {/* TAB 3: Dedicated Single-Day (or All-6-Days) Itinerary View */}
        {activeTab.type === 'day' && (
          <ItinerarySection
            selectedDay={activeTab.day}
            onSelectDay={handleJumpToDay}
            completedBlocks={state.completedBlocks}
            onToggleBlock={handleToggleBlock}
            forecast={forecast}
            unit={tempUnit}
            onChangeUnit={setTempUnit}
            onOpenRacing={() => handleOpenTab({ type: 'racing' })}
          />
        )}

        {/* TAB 4: Dedicated Logistics, Packing & Pre-Trip Playbook View */}
        {activeTab.type === 'logistics' && (
          <LogisticsSection
            bookedSeats={state.bookedSeats}
            onToggleSeat={handleToggleSeat}
            checkedItems={state.checkedItems}
            onToggleChecklist={handleToggleChecklist}
            customItems={state.customItems}
            onAddCustomItem={handleAddCustomItem}
            onRemoveCustomItem={handleRemoveCustomItem}
            checkedPacking={state.checkedPacking}
            onTogglePacking={handleTogglePacking}
            customPacking={state.customPacking}
            onAddCustomPacking={handleAddCustomPacking}
            onRemoveCustomPacking={handleRemoveCustomPacking}
            onResetProgress={handleResetProgress}
            initialChecklist={INITIAL_CHECKLIST}
            initialPacking={INITIAL_PACKING_ITEMS}
          />
        )}

        {/* TAB 5: Dedicated Currency Converter View */}
        {activeTab.type === 'currency' && (
          <CurrencyConverterSection
            jpyToTwdRate={jpyToTwdRate}
            onChangeRate={setJpyToTwdRate}
          />
        )}

        {/* TAB 6: Racing zone (lazy; Three.js loads only here) */}
        {activeTab.type === 'racing' && (
          <section aria-label="賽馬專區" className="py-8 md:py-14 anim-tab-enter">
            <div className="max-w-[1180px] mx-auto px-4 sm:px-6 md:px-10">
              <p className="quest-tag inline-block px-3 py-1 text-[11px] md:text-xs text-[#F7D774] mb-3">
                SIDE QUEST · 支線任務
              </p>
              <h2 className="font-serif text-3xl md:text-4xl font-semibold gold-text">賽馬專區</h2>
              <p className="mt-2 text-[16px] md:text-sm text-[#C9C2B4]">
                Day 5（2027/02/27）小倉賽馬場攻略卡片，認識角色怎麼打。
              </p>
              <Suspense fallback={<p className="mt-8 text-[#9A9384]">載入賽馬卡片中…</p>}>
                <RacingCardsSection />
              </Suspense>
            </div>
          </section>
        )}

        {/* TAB 7: Stay / save point */}
        {activeTab.type === 'stay' && <StaySection onJumpToDay={handleJumpToDay} />}

      </main>


      {/* Mobile-First Fixed Bottom Tab Bar (Thumb Reach Zone, Solid-Fill Active Icons) */}
      <nav
        aria-label="手機底部主導覽"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0E1626]/95 backdrop-blur-md border-t border-white/10 rounded-t-[28px] shadow-[0_-4px_24px_rgba(0,0,0,0.5)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="relative grid grid-cols-5 h-[68px] px-1.5">
          {/* Gold selection indicator: slides left/right to the active
              tab instead of each button flashing its own background. */}
          <span
            aria-hidden="true"
            className={`mobile-tab-indicator ${tabbarReady ? 'is-ready' : ''}`}
            style={{
              transform: `translateX(${Math.max(mobileTabIndex, 0) * 100}%)`,
              opacity: mobileTabIndex >= 0 ? 1 : 0,
            }}
          />
          {(
            [
              {
                key: 'overview',
                label: '總覽',
                active: activeTab.type === 'overview',
                onClick: () => handleOpenTab({ type: 'overview' }),
                Icon: OverviewTabIcon,
              },
              {
                key: 'day',
                label: '行程',
                active: activeTab.type === 'day',
                onClick: () => handleOpenTab({ type: 'day', day: lastViewedDay }),
                Icon: ItineraryTabIcon,
              },
              {
                key: 'rail-map',
                label: '路線',
                active: activeTab.type === 'rail-map',
                onClick: () => handleOpenTab({ type: 'rail-map' }),
                Icon: RailMapTabIcon,
              },
              {
                key: 'racing',
                label: '賽馬',
                active: activeTab.type === 'racing',
                onClick: () => handleOpenTab({ type: 'racing' }),
                Icon: Trophy,
              },
              {
                key: 'stay',
                label: '住宿',
                active: activeTab.type === 'stay',
                onClick: () => handleOpenTab({ type: 'stay' }),
                Icon: BedDouble,
              },
                                        ] as const
          ).map(({ key, label, active, onClick, Icon }) => (
            <button
              key={key}
              type="button"
              onClick={onClick}
              aria-current={active ? 'page' : undefined}
              className={`mobile-tab-btn relative z-10 flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                active ? 'text-[#F2EEE6]' : 'text-[#9A9384] hover:text-white'
              }`}
            >
              <span className="inline-flex items-center justify-center px-2 py-0.5">
                <Icon
                  {...('filled' in Icon ? { filled: active } : {})}
                  className={`w-[22px] h-[22px] transition-transform duration-150 ${
                    active ? 'scale-[1.1]' : 'scale-100'
                  }`}
                />
              </span>
              <span className="text-[11px] whitespace-nowrap leading-tight font-semibold">
                {label}
              </span>
            </button>
          ))}
        </div>
      </nav>

      {/* Taxi Card Modal */}
      <TaxiCardModal open={taxiCardOpen} onClose={() => setTaxiCardOpen(false)} />
    </div>
  );
}
