const SOUVENIRS = [
  {
    name: '河豚造型菓子',
    place: '門司港／下關',
    note: '九州門司港下關的河豚造型菓子，看起來有夠可愛。',
    tag: '造型必買',
  },
  {
    name: '小雞菓子・博多限定草莓口味',
    place: '博多限定',
    note: '常見的小雞菓子博多限定草莓口味，只買到六入先搶先贏（我還要先拿一個）。',
    tag: '限定口味',
  },
  {
    name: '博多通りもん',
    place: '福岡老店',
    note: '福岡老店博多通りもん，也是第一天就買結果到處都有賣。',
    tag: '老店名物',
  },
  {
    name: '治一郎年輪蛋糕',
    place: '治一郎',
    note: '治一郎的年輪蛋糕，放行李沒有被海關攔下來，真的好想吃布丁⋯⋯',
    tag: '想吃布丁',
  },
];

export function SouvenirSection() {
  return (
    <section aria-label="福岡伴手禮" className="mt-10 md:mt-12">
      <div className="flex items-end justify-between gap-3 mb-4">
        <div>
          <p className="font-mono text-[11px] md:text-xs tracking-[0.18em] text-[#F7D774]">
            SOUVENIR QUEST · 伴手禮任務
          </p>
          <h2 className="mt-1 text-[22px] md:text-2xl font-semibold text-[#F2EEE6]">
            福岡伴手禮
          </h2>
        </div>
        <span className="font-mono text-sm md:text-xs text-[#9A9384] tabular-nums whitespace-nowrap">
          {SOUVENIRS.length} 項
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
        {SOUVENIRS.map((item, index) => (
          <article key={item.name} className="game-tile p-4 md:p-5">
            <div className="flex items-start justify-between gap-3">
              <span className="font-mono text-sm md:text-xs text-[#9A9384] tabular-nums">
                0{index + 1}
              </span>
              <span className="quest-tag px-2.5 py-1 text-[11px] md:text-xs text-[#F7D774] whitespace-nowrap">
                {item.tag}
              </span>
            </div>
            <h3 className="mt-3 text-[18px] md:text-base font-semibold text-[#F2EEE6] leading-snug">
              {item.name}
            </h3>
            <p className="mt-1 text-sm md:text-xs font-mono tracking-wide text-[#9A9384]">
              {item.place}
            </p>
            <p className="mt-2.5 text-[16px] md:text-sm leading-relaxed text-[#C9C2B4]">
              {item.note}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
