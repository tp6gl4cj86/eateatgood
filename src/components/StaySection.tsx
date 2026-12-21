import { BedDouble, Check, Copy, ExternalLink, MapPin, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { DAYS_ITINERARY, TRIP_OVERVIEW } from '../data/itineraryData';

/**
 * 住宿／紀錄點分頁：把行程中的住宿整理成遊戲 SAVE POINT 卡片。
 * 資料全部來自 itineraryData（TRIP_OVERVIEW.hotel 與每日 stay），不另編造。
 */
export function StaySection({ onJumpToDay }: { onJumpToDay: (day: number) => void }) {
  const [copied, setCopied] = useState(false);
  const hotel = TRIP_OVERVIEW.hotel;
  const stayDays = DAYS_ITINERARY.filter((d) => d.stay === hotel.name);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${hotel.name} ${hotel.addressJp}`
  )}`;

  const copyAddress = () => {
    navigator.clipboard?.writeText(hotel.addressJp).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section aria-label="住宿紀錄點" className="py-8 md:py-14 anim-tab-enter">
      <div className="max-w-[1180px] mx-auto px-4 sm:px-6 md:px-10">
        <p className="quest-tag inline-block px-3 py-1 text-[11px] md:text-xs text-[#F7D774] mb-3">
          SAVE POINT · 紀錄點
        </p>
        <h2 className="font-serif text-3xl md:text-4xl font-semibold gold-text">住宿紀錄點</h2>
        <p className="mt-2 text-[16px] md:text-sm text-[#C9C2B4]">
          全期 {hotel.nights}，每天冒險結束都回到這裡存檔。
        </p>

        {/* 主紀錄點卡 */}
        <article className="save-point-card mt-6 p-5 sm:p-7 md:p-8">
          <div className="flex items-start gap-4">
            <span className="save-orb shrink-0 inline-flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-br from-[#F7D774] to-[#E3A82B] text-[#1C1917]">
              <BedDouble className="w-7 h-7" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="font-mono text-[11px] tracking-[0.2em] text-[#F7D774]">BASE CAMP · 據點</p>
              <h3 className="font-serif text-2xl md:text-3xl font-semibold text-white mt-1">{hotel.name}</h3>
              <p className="text-[15px] md:text-sm text-[#C9C2B4] mt-1">{hotel.jpName}</p>
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-[16px] md:text-sm">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
              <dt className="text-[#9A9384] font-mono text-xs tracking-wider">入住期間</dt>
              <dd className="mt-1 text-white font-medium">{hotel.nights}</dd>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
              <dt className="text-[#9A9384] font-mono text-xs tracking-wider">交通</dt>
              <dd className="mt-1 text-white font-medium">{hotel.access}</dd>
              <dd className="text-[#C9C2B4]">{hotel.taxiEstimate}</dd>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 sm:col-span-2">
              <dt className="text-[#9A9384] font-mono text-xs tracking-wider">地址</dt>
              <dd className="mt-1 font-mono text-white">{hotel.postal} {hotel.addressJp}</dd>
            </div>
          </dl>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={copyAddress}
              className="game-chip inline-flex items-center gap-2 px-4 min-h-[48px] bg-[#F7D774] text-[#1C1917] font-semibold text-[15px] md:text-sm cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? '已複製地址' : '複製地址'}
            </button>
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="game-chip inline-flex items-center gap-2 px-4 min-h-[48px] bg-white/10 border border-white/20 text-white font-medium text-[15px] md:text-sm"
            >
              <MapPin className="w-4 h-4" /> Google Maps
              <ExternalLink className="w-3.5 h-3.5 opacity-70" />
            </a>
          </div>

          {/* 連住進度 XP 條 */}
          <div className="mt-7">
            <div className="flex justify-between font-mono text-[11px] tracking-wider text-[#9A9384] mb-1.5">
              <span>STAY EXP · 連住進度</span>
              <span className="tabular-nums">{stayDays.length} / {stayDays.length} 晚</span>
            </div>
            <div className="xp-track" role="img" aria-label={`連住 ${stayDays.length} 晚`}>
              <div className="xp-fill" style={{ width: '100%' }} />
            </div>
          </div>
        </article>

        {/* 每晚存檔紀錄 */}
        <h3 className="mt-10 font-mono text-xs tracking-[0.2em] text-[#9A9384]">SAVE LOG · 每晚存檔</h3>
        <ol className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {stayDays.map((day, i) => (
            <li key={day.dayNumber}>
              <button
                type="button"
                onClick={() => onJumpToDay(day.dayNumber)}
                className="save-point-card w-full text-left p-5 cursor-pointer hover:brightness-125 transition"
                aria-label={`前往 Day ${day.dayNumber} 行程`}
              >
                <p className="flex items-center gap-2 font-mono text-[11px] tracking-[0.18em] text-[#F7D774]">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  SAVE {String(i + 1).padStart(2, '0')} · DAY {day.dayNumber}
                </p>
                <p className="mt-2 font-mono text-lg text-white tabular-nums">
                  {day.date}（{day.weekday}）
                </p>
                <p className="mt-1 text-[15px] md:text-sm text-[#C9C2B4] leading-relaxed">{day.shortTitle}</p>
                <p className="mt-3 text-[13px] md:text-xs text-[#9A9384]">存檔點：{day.stay}</p>
              </button>
            </li>
          ))}
        </ol>

        <p className="mt-6 text-[14px] md:text-xs text-[#9A9384]">
          Day 0 住台灣・出發前夕，Day 6 搭 {TRIP_OVERVIEW.flights.inbound.code} 返台，不在此紀錄點過夜。
        </p>
      </div>
    </section>
  );
}
