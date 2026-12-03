import { CalendarDays, Star } from 'lucide-react'
import { sailLevel, type Day, type Level, type Sky } from '../../lib/weather'
import { localeOf } from '../../lib/time'
import { useT, type Key } from '../../lib/i18n'
import { useSettings } from '../../lib/settings'
import { SKY_ART } from './WxIcons'

// Whole class strings on purpose, so Tailwind can see them. A faint tint per sky: warm for sun, cool for rain.
const SKY_TINT: Record<Sky, string> = {
  sun: 'bg-linear-to-b from-[#f5b83d]/20 to-card',
  partly: 'bg-linear-to-b from-[#f5b83d]/12 to-card',
  cloud: 'bg-linear-to-b from-[#7ea6b3]/18 to-card',
  rain: 'bg-linear-to-b from-[#4f8fb0]/24 to-card',
}
const BAR: Record<Level, string> = { good: 'bg-risk-low-line', caution: 'bg-risk-moderate-line', danger: 'bg-risk-critical-line' }
const WORD: Record<Level, Key> = { good: 'lvl.good', caution: 'lvl.caution', danger: 'lvl.danger' }

// The week as seven quiet tiles: the day, one sky, the high, and a small bar for how it is for sailing.
// A star marks the best day for drying fish. Tap a day to see it in the picture above.
export default function WeekStrip({ week, selected, onSelect, bestDry }: { week: Day[]; selected: number; onSelect: (i: number) => void; bestDry?: number }) {
  const t = useT()
  const { lang } = useSettings()
  const loc = localeOf(lang)
  // "Nov 14 – 20, 2026" (and "Nov 28 – Dec 4, 2026" across two months), in the app's language
  const range = new Intl.DateTimeFormat(loc, { month: 'short', day: 'numeric', year: 'numeric' }).formatRange(week[0].date, week[week.length - 1].date)

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl">{t('wx.week')}</h2>
        <p className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3.5 py-1.5 text-sm font-medium shadow-rest">
          <CalendarDays size={16} strokeWidth={1.8} aria-hidden="true" className="text-teal" />
          {range}
        </p>
      </div>

      <div className="relative -mx-4 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-3 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [contain:inline-size] lg:mx-0 lg:grid lg:grid-cols-7 lg:overflow-visible lg:px-0 lg:[contain:none]">
        {week.map((d, i) => {
          const Icon = SKY_ART[d.sky]
          const level = sailLevel(d.wind, d.gust, d.wave, d.rain)
          const on = i === selected
          return (
            <button
              key={i}
              type="button"
              aria-pressed={on}
              onClick={() => onSelect(i)}
              className={`relative flex w-[88px] shrink-0 snap-start flex-col items-center gap-2 rounded-2xl border px-2 pb-3.5 pt-3 transition active:scale-[0.97] lg:w-auto ${SKY_TINT[d.sky]} ${on ? 'border-teal shadow-raised ring-1 ring-teal/60' : 'border-line shadow-rest'}`}
            >
              {i === bestDry && (
                <span className="absolute right-1.5 top-1.5 text-[#f5b83d]">
                  <Star size={14} fill="currentColor" strokeWidth={1.6} aria-hidden="true" />
                  <span className="sr-only">{t('wx.dry.bestday')}</span>
                </span>
              )}
              <span className={`text-sm font-semibold capitalize ${on ? 'text-teal' : ''}`}>{i === 0 ? t('wx.today') : d.date.toLocaleDateString(loc, { weekday: 'short' })}</span>
              <Icon size={44} className={on ? 'drop-shadow-[0_4px_8px_rgba(245,184,61,0.35)]' : ''} />
              <span className="font-numeral text-lg font-bold leading-none">{d.tMax}°</span>
              <span className={`h-1.5 w-7 rounded-full ${BAR[level]}`} aria-hidden="true" />
              <span className="sr-only">{t(WORD[level])}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}