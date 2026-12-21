import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Copy,
  ExternalLink,
  MapPin,
  TrainFront,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { useSeenOnce } from '../hooks/useReveal';
import { CATEGORY_COLORS } from '../data/dayVisuals';
import {
  ActivityCategory,
  DAYS_ITINERARY,
  DayItinerary,
} from '../data/itineraryData';
import {
  DailyForecastItem,
  TemperatureUnit,
} from '../hooks/useKyushuWeather';

interface ItinerarySectionProps {
  selectedDay: number | 'all';
  onSelectDay: (day: number | 'all') => void;
  completedBlocks: Record<string, boolean>;
  onToggleBlock: (blockId: string) => void;
  forecast: DailyForecastItem[];
  unit: TemperatureUnit;
  onChangeUnit: (unit: TemperatureUnit) => void;
  onOpenRacing?: () => void;
}

const CATEGORY_FILTERS: Array<{ id: ActivityCategory | 'all'; label: string }> = [
  { id: 'all', label: '全部類型' },
  { id: 'transport', label: '鐵道交通' },
  { id: 'sightseeing', label: '景點散策' },
  { id: 'dining', label: '九州美食' },
  { id: 'sports_entertainment', label: '賽事與娛樂' },
];

const CATEGORY_LABELS: Record<ActivityCategory, string> = {
  transport: '交通',
  sightseeing: '景點',
  dining: '美食',
  sports_entertainment: '賽事娛樂',
};

function buildGoogleMapsSearchUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function parseScheduleLine(line: string): { time: string | null; text: string } {
  const match = line.match(/^(\d{2}:\d{2}(?:[–-]\d{2}:\d{2})?(?:（[^）]+）)?)\s+(.+)$/);
  if (match) {
    return { time: match[1], text: match[2] };
  }
  return { time: null, text: line };
}

export function ItinerarySection({
  selectedDay,
  onSelectDay,
  completedBlocks,
  onToggleBlock,
  onOpenRacing,
}: ItinerarySectionProps) {
  const [categoryFilter, setCategoryFilter] = useState<ActivityCategory | 'all'>('all');
  const [highlight1900, setHighlight1900] = useState(false);
  const [copiedSpot, setCopiedSpot] = useState<string | null>(null);

  // First visit to a day: the day slides in and its blocks drift up
  // once, staggered. Coming back to that day later renders everything
  // already in place instead of replaying all the card animations.
  const daySeen = useSeenOnce(`day-${selectedDay}`);

  const visibleDays: DayItinerary[] =
    selectedDay === 'all'
      ? DAYS_ITINERARY
      : DAYS_ITINERARY.filter((day) => day.dayNumber === selectedDay);

  const currentDayIndex =
    typeof selectedDay === 'number'
      ? DAYS_ITINERARY.findIndex((d) => d.dayNumber === selectedDay)
      : -1;
  const currentDayObj =
    currentDayIndex >= 0 ? DAYS_ITINERARY[currentDayIndex] : undefined;
  const prevDayObj = currentDayIndex > 0 ? DAYS_ITINERARY[currentDayIndex - 1] : undefined;
  const nextDayObj =
    currentDayIndex >= 0 && currentDayIndex < DAYS_ITINERARY.length - 1
      ? DAYS_ITINERARY[currentDayIndex + 1]
      : undefined;

  const activeBlockList = visibleDays.flatMap((d) => d.blocks);
  const activeCompletedCount = activeBlockList.filter((b) => completedBlocks[b.id]).length;

  const handleCopySpot = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedSpot(text);
    window.setTimeout(() => {
      setCopiedSpot((prev) => (prev === text ? null : prev));
    }, 1800);
  };

  const handleJumpToBlock = (blockId: string) => {
    setCategoryFilter('all');
    window.requestAnimationFrame(() => {
      const target = document.getElementById(`block-${blockId}`);
      target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  return (
    <section
      id="itinerary"
      aria-labelledby="itinerary-heading"
      className="py-8 md:py-14 overflow-x-clip anim-tab-enter"
    >
      <div className="max-w-[1180px] mx-auto px-4 sm:px-6 md:px-10">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6 md:mb-8">
          <div className="max-w-2xl">
            <p className="quest-tag inline-block px-3 py-1 text-[11px] md:text-xs text-[#F7D774] mb-3">
              MAIN QUEST · 每日行程
            </p>
            <p className="text-sm md:text-xs font-mono tracking-[0.12em] text-[#C9C2B4] mb-2 tabular-nums">
              {currentDayObj
                ? `DAY 0${currentDayObj.dayNumber} · ${currentDayObj.date}（${currentDayObj.weekday}）· ${currentDayObj.regionLabel}`
                : '完整行程總表 · Day 0 – Day 6（2027/02/22 – 02/28）'}
            </p>
            <h1
              id="itinerary-heading"
              className="font-serif text-[1.75rem] sm:text-3xl md:text-4xl font-semibold gold-text tracking-tight headline-balance leading-snug"
            >
              {currentDayObj
                ? currentDayObj.shortTitle
                : '六天五夜逐時手冊與隊友分流指南'}
            </h1>
            <div aria-hidden="true" className="mt-3 h-1 w-24 rounded-full bg-gradient-to-r from-[#C9A227] via-[#FF7A59] to-[#7C6CFF]" />
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[17px] md:text-sm text-[#C9C2B4] tabular-nums">
            <span>
              進度：
              <strong className="text-[#F7D774] font-mono">
                {activeCompletedCount}/{activeBlockList.length}
              </strong>{' '}
              已完成
            </span>
          </div>
        </div>

        {/* Sub-Toolbar: Category Filter & 19:00 Teammate Focus Mode */}
        <div className="sticky top-12 md:top-28 z-20 bg-[#0B1220]/95 flex flex-col md:flex-row md:items-center justify-between gap-3 py-3 border-b border-white/10 min-w-0">
          <div
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 w-full md:w-auto min-w-0"
            role="group"
            aria-label="行程類型篩選"
          >
            {CATEGORY_FILTERS.map((cat) => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`game-chip px-4 min-h-[48px] md:min-h-0 md:py-2 text-[16px] md:text-xs font-medium border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-gradient-to-b from-[#ffe9a3] to-[#c9a227] text-[#231a02] font-semibold border-transparent'
                      : 'bg-[#171E2E] text-[#C9C2B4] border-white/10 hover:border-[#F7D774] hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setHighlight1900((prev) => !prev)}
            aria-pressed={highlight1900}
            className={`inline-flex items-center justify-center gap-2 px-4 min-h-[48px] md:min-h-0 md:py-2 text-[16px] md:text-xs font-medium rounded-2xl border transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${
              highlight1900
                ? 'bg-[#B43E2B] text-white border-[#B43E2B]'
                : 'bg-[#171E2E] text-[#F2EEE6] border-white/10 hover:border-[#B43E2B]'
            }`}
          >
            <Users className="w-4 h-4 md:w-3.5 md:h-3.5" />
            <span>
              {highlight1900 ? '已標示 19:00 分流' : '強調 19:00 分流'}
            </span>
          </button>
        </div>

        {/* Day Chapters */}
        <div className="divide-y divide-white/10">
          {visibleDays.map((day) => {
            const filteredBlocks =
              categoryFilter === 'all'
                ? day.blocks
                : day.blocks.filter((b) => b.categories.includes(categoryFilter));

            return (
              <article
                key={day.dayNumber}
                id={`day-${day.dayNumber}`}
                className={`py-8 md:py-12 ${daySeen ? '' : 'anim-slide-in-left'}`}
              >
                {/* Day Header Grid (Asymmetric 4 / 8 split) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 min-w-0">
                  {/* Left Daily Quick-Ref Column (Weather + Logistics + Cutoff, zero title repeat) */}
                  <div className="lg:col-span-4 space-y-5 min-w-0">
                    {/* Clean Unboxed Daily Key Info */}
                    <div className="gradient-border-card-dark rounded-[28px] p-5">
                      <dl className="space-y-3.5 text-[17px] md:text-xs leading-[1.65]">
                        {day.jrPassDay && (
                          <div className="flex items-baseline justify-between gap-4 pb-3 border-b border-white/10">
                            <dt className="text-[#9A9384] shrink-0">票券</dt>
                            <dd className="text-[#F7D774] font-semibold font-mono tabular-nums text-right">
                              JR 北九州 5 日券 · Day {day.jrPassDay}
                            </dd>
                          </div>
                        )}
                        <div className="flex items-baseline justify-between gap-4">
                          <dt className="text-[#9A9384] shrink-0">住宿</dt>
                          <dd className="text-[#F2EEE6] font-medium text-right">{day.stay}</dd>
                        </div>
                        <div className="flex items-start justify-between gap-4 pt-3 border-t border-white/10">
                          <dt className="text-[#9A9384] shrink-0">交通</dt>
                          <dd className="text-[#C9C2B4] text-right leading-[1.65]">
                            {day.jrTicketAdvice}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    {/* Dedicated 19:00 Teammate Summary Notice */}
                    {day.teammate1900Cutoff && (
                      <div
                        className={`p-5 border rounded-[28px] transition-colors ${
                          highlight1900
                            ? 'bg-[#B43E2B]/15 border-[#B43E2B]'
                            : 'bg-white/5 border-white/10'
                        }`}
                      >
                        <p className="text-[17px] md:text-xs font-semibold text-[#B43E2B] mb-1.5">
                          19:00 隊友返程提醒
                        </p>
                        <p className="text-[17px] md:text-xs text-[#E6E0D2] leading-[1.75] tabular-nums">
                          {day.teammate1900Cutoff}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Right Timeline Column */}
                  <div className="lg:col-span-8 space-y-5 sm:space-y-6 min-w-0">
                    {filteredBlocks.length === 0 ? (
                      <div className="dark-card rounded-[28px] p-8 text-center">
                        <p className="text-[18px] md:text-sm text-[#C9C2B4]">
                          Day {day.dayNumber} 沒有符合「
                          {CATEGORY_FILTERS.find((c) => c.id === categoryFilter)?.label}
                          」的時段。
                        </p>
                        <button
                          type="button"
                          onClick={() => setCategoryFilter('all')}
                          className="mt-3 min-h-[44px] px-4 text-[17px] md:text-sm font-medium text-[#F7D774] underline underline-offset-4 cursor-pointer"
                        >
                          顯示本日全部時段
                        </button>
                      </div>
                    ) : (
                      filteredBlocks.map((block, blockIdx) => {
                        const isDone = Boolean(completedBlocks[block.id]);
                        const primaryCat = block.categories[0] ?? 'sightseeing';
                        const catAccent = CATEGORY_COLORS[primaryCat].fill;
                        return (
                          <div
                            key={block.id}
                            id={`block-${block.id}`}
                            style={{ transitionDelay: `${Math.min(blockIdx, 5) * 60}ms` }}
                            className={`scroll-mt-28 dark-card rounded-[20px] md:rounded-[28px] p-4 sm:p-6 md:p-7 min-w-0 block-card card-prominent ${
                              daySeen ? '' : 'anim-drift'
                            } ${
                              isDone ? 'border-white/20 bg-[#121A2C]' : ''
                            }`}
                          >
                            {/* Top Row: Sequence Index + Time + Unboxed Metadata + Check Button */}
                            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
                              <div className="flex flex-wrap items-center gap-2 text-[16px] md:text-xs">
                                <span
                                  style={{ backgroundColor: isDone ? '#78716C' : catAccent }}
                                  className="inline-flex items-center justify-center w-6 h-6 rounded-lg font-mono text-[11px] font-semibold text-white tabular-nums shrink-0"
                                >
                                  0{blockIdx + 1}
                                </span>
                                <span className="inline-flex items-center gap-1.5 font-mono text-[17px] md:text-sm font-semibold text-white tabular-nums bg-gradient-to-r from-[#1E3A5F] via-[#5B4BDB] to-[#B43E2B] px-3 py-1 rounded-full shadow-md">
                                  <Clock className="w-4 h-4" />
                                  {block.timeRange}
                                </span>
                                <span aria-hidden="true" className="text-white/25">
                                  ·
                                </span>
                                <span className="text-[#9A9384]">
                                  {block.categories.map((c) => CATEGORY_LABELS[c]).join(' / ')}
                                </span>
                              </div>

                              <button
                                type="button"
                                onClick={() => onToggleBlock(block.id)}
                                aria-pressed={isDone}
                                className={`inline-flex items-center gap-1.5 px-4 min-h-[44px] md:min-h-0 md:py-2 text-[16px] md:text-xs font-medium rounded-2xl border transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${
                                  isDone
                                    ? 'pill-gradient text-white border-transparent'
                                    : 'bg-white/5 text-[#C9C2B4] border-white/10 hover:border-[#F7D774] hover:text-white'
                                }`}
                              >
                                <Check className="w-4 h-4 md:w-3.5 md:h-3.5" />
                                <span>{isDone ? '已完成' : '標記完成'}</span>
                              </button>
                            </div>

                            {/* Title & Scannable Time-Anchored Steps */}
                            <h3
                              className={`font-serif text-[1.4rem] sm:text-xl font-semibold mt-4 leading-snug ${
                                isDone ? 'text-[#9A9384] line-through' : 'text-[#F2EEE6]'
                              }`}
                            >
                              {block.title}
                            </h3>

                            <ul className="mt-4 space-y-3 text-[17px] md:text-[15px] text-[#E6E0D2] leading-[1.85]">
                              {block.description.split('\n').map((rawLine, lineIdx) => {
                                const { time, text } = parseScheduleLine(rawLine.trim());
                                return (
                                  <li
                                    key={`${block.id}-step-${lineIdx}`}
                                    className="flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-3"
                                  >
                                    {time && (
                                      <span className="inline-flex font-mono text-[15px] md:text-xs font-semibold text-[#F7D774] tabular-nums shrink-0 sm:min-w-[96px] bg-white/10 px-2 py-0.5 rounded-lg sm:bg-transparent sm:px-0 sm:py-0 sm:rounded-none">
                                        {time}
                                      </span>
                                    )}
                                    <span className="min-w-0 flex-1">{text}</span>
                                  </li>
                                );
                              })}
                            </ul>

                            {/* Transport Line Summary (only when distinct) */}
                            {block.transportSummary && (
                              <div className="mt-4 pt-3.5 border-t border-white/10 flex items-start gap-2.5 text-[17px] md:text-xs text-[#C9C2B4]">
                                <TrainFront className="w-5 h-5 md:w-4 md:h-4 text-[#F7D774] shrink-0 mt-1 md:mt-0.5" />
                                <span className="leading-[1.7] tabular-nums">
                                  {block.transportSummary}
                                </span>
                              </div>
                            )}

                            {/* Inline 19:00 Teammate Alert */}
                            {block.teammate1900Note && (
                              <div
                                className={`mt-4 px-5 py-3.5 border rounded-[28px] text-[17px] md:text-xs leading-[1.7] tabular-nums ${
                                  highlight1900
                                    ? 'bg-[#B43E2B]/15 border-[#B43E2B] text-[#7F1D1D]'
                                    : 'bg-white/5 border-white/10 text-[#C9C2B4]'
                                }`}
                              >
                                <span className="font-semibold text-[#B43E2B] mr-1.5">
                                  19:00 分流：
                                </span>
                                {block.teammate1900Note}
                              </div>
                            )}

                            {/* Key Stops List with Google Maps Shortcut & One-Click Copy */}
                            {block.spots.length > 0 && (
                              <div className="mt-5 pt-4 border-t border-white/10">
                                <p className="text-sm md:text-xs font-mono tracking-wider text-[#9A9384] mb-3">
                                  地點導航
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  {block.spots.map((spot) => {
                                    const copyText = spot.jpName || spot.name;
                                    const isCopied = copiedSpot === copyText;
                                    const mapsUrl =
                                      spot.mapUrl ??
                                      buildGoogleMapsSearchUrl(`${copyText} 九州 日本`);
                                    return (
                                      <div
                                        key={`${block.id}-${spot.name}`}
                                        className="px-4 py-3.5 border border-white/10 bg-white/5 rounded-[20px] md:rounded-[28px] flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0"
                                      >
                                        <div className="min-w-0 flex-1">
                                          <p className="text-[18px] md:text-xs font-semibold text-[#F2EEE6] leading-snug sm:truncate">
                                            {spot.name}
                                          </p>
                                          <p className="text-[15px] md:text-[11px] text-[#9A9384] mt-1 leading-snug sm:truncate">
                                            {spot.jpName}
                                            {spot.note ? ` · ${spot.note}` : ''}
                                          </p>
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0">
                                          <a
                                            href={mapsUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label={`在 Google Maps 開啟 ${spot.name}`}
                                            className="inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[44px] md:min-h-[36px] text-[15px] md:text-xs font-medium text-[#F7D774] bg-white/10 border border-white/20 hover:border-[#F7D774] rounded-2xl transition-colors whitespace-nowrap"
                                          >
                                            <MapPin className="w-4 h-4 md:w-3.5 md:h-3.5" />
                                            <span>地圖</span>
                                            <ExternalLink className="w-3.5 h-3.5 md:w-3 md:h-3 opacity-70" />
                                          </a>

                                          <button
                                            type="button"
                                            onClick={() => handleCopySpot(copyText)}
                                            aria-label={`複製 ${spot.name} 名稱`}
                                            className="inline-flex items-center justify-center gap-1 px-3 min-h-[44px] min-w-[44px] md:min-h-[36px] md:min-w-[36px] text-[15px] md:text-xs font-mono text-[#C9C2B4] hover:text-white bg-white/10 border border-white/10 hover:border-white/30 rounded-2xl transition-colors whitespace-nowrap cursor-pointer"
                                          >
                                            {isCopied ? (
                                              <>
                                                <Check className="w-4 h-4 md:w-3.5 md:h-3.5 text-[#F7D774]" />
                                                <span className="text-[#F7D774]">已複製</span>
                                              </>
                                            ) : (
                                              <Copy className="w-4 h-4 md:w-3.5 md:h-3.5" />
                                            )}
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
                {/* Day 5 入口：賽馬卡片已移到專屬賽馬分頁 */}
                {day.dayNumber === 5 && onOpenRacing && (
                  <button
                    type="button"
                    onClick={onOpenRacing}
                    className="game-chip mt-6 w-full inline-flex items-center justify-center gap-2 px-5 min-h-[52px] bg-gradient-to-r from-[#7C6CFF] to-[#FF7A59] text-white font-semibold text-[16px] md:text-sm cursor-pointer shadow-[0_8px_24px_rgba(255,122,89,0.4)]"
                  >
                    SIDE QUEST · 前往賽馬專區看攻略卡片
                  </button>
                )}
              </article>
            );
          })}
        </div>

        {/* Previous / Next Day Quick Navigation for Single-Day Tab */}
        {currentDayObj && (
          <div className="pt-6 border-t border-white/10 grid grid-cols-2 gap-3 sm:flex sm:items-center sm:justify-between sm:gap-4 w-full min-w-0">
            {prevDayObj ? (
              <button
                type="button"
                onClick={() => onSelectDay(prevDayObj.dayNumber)}
                className="w-full sm:w-auto min-w-0 inline-flex items-center justify-center sm:justify-start gap-1.5 px-4 min-h-[52px] bg-[#171E2E] border border-white/10 hover:border-[#F7D774] text-[17px] md:text-sm font-medium text-[#F2EEE6] hover:text-[#F7D774] rounded-[28px] active:scale-[0.98] transition-all cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  <span className="sm:hidden font-mono tabular-nums">
                    上一天 D{prevDayObj.dayNumber}
                  </span>
                  <span className="hidden sm:inline">
                    上一天 · Day {prevDayObj.dayNumber}
                  </span>
                  <span className="hidden md:inline">
                    （{prevDayObj.regionLabel}）
                  </span>
                </span>
              </button>
            ) : (
              <div className="hidden sm:block" />
            )}

            {nextDayObj ? (
              <button
                type="button"
                onClick={() => onSelectDay(nextDayObj.dayNumber)}
                className={`${
                  !prevDayObj ? 'col-span-2 sm:col-span-1' : ''
                } w-full sm:w-auto min-w-0 inline-flex items-center justify-center sm:justify-end gap-1.5 px-4 min-h-[52px] pill-gradient text-white text-[17px] md:text-sm font-medium rounded-[28px] active:scale-[0.98] transition-all cursor-pointer`}
              >
                <span className="truncate">
                  <span className="sm:hidden font-mono tabular-nums">
                    下一天 D{nextDayObj.dayNumber}
                  </span>
                  <span className="hidden sm:inline">
                    下一天 · Day {nextDayObj.dayNumber}
                  </span>
                  <span className="hidden md:inline">
                    （{nextDayObj.regionLabel}）
                  </span>
                </span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSelectDay('all')}
                className="w-full sm:w-auto min-w-0 inline-flex items-center justify-center sm:justify-end gap-1.5 px-4 min-h-[52px] bg-[#171E2E] border border-white/10 hover:border-[#F7D774] text-[17px] md:text-sm font-medium text-[#F2EEE6] hover:text-[#F7D774] rounded-[28px] active:scale-[0.98] transition-all cursor-pointer"
              >
                <span className="truncate">完整總表</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
