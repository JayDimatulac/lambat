import { useState } from 'react'
import { TriangleAlert } from 'lucide-react'
import WeatherHero from '../components/weather/WeatherHero'
import DayRibbon from '../components/weather/DayRibbon'
import WeekStrip from '../components/weather/WeekStrip'
import SeaGauge from '../components/weather/SeaGauge'
import DryingCard from '../components/weather/DryingCard'
import { DropIcon, SKY_ART, WavesIcon, WindIcon } from '../components/weather/WxIcons'
import { WaveArrow } from '../components/home/HomeIcons'
import { calmWindow, compass, dryScore, hour12, sailLevel, useForecast, windWindow, type Level, type Sky } from '../lib/weather'
import { localeOf } from '../lib/time'
import { useT, type Key } from '../lib/i18n'
import { useSettings } from '../lib/settings'
import { useUser } from '../lib/auth'
import FishLoader from '../components/ui/FishLoader'

const SKY_WORD: Record<Sky, Key> = { sun: 'sky.sun', partly: 'sky.partly', cloud: 'sky.cloud', rain: 'sky.rain' }

// Whole class strings on purpose, so Tailwind can see them
const LEVEL: Record<Level, { why: Key; adv: Key; box: string; title: string }> = {
  good: { why: 'wx.why.good', adv: 'wx.adv.good', box: 'border-risk-low-line/60 bg-risk-low-bg', title: 'text-risk-low' },
  caution: { why: 'wx.why.caution', adv: 'wx.adv.caution', box: 'border-risk-high-line/40 bg-linear-to-r from-risk-high-bg to-risk-moderate-bg', title: 'text-coral-dark' },
  danger: { why: 'wx.why.danger', adv: 'wx.adv.danger', box: 'border-risk-critical-line/60 bg-risk-critical-bg', title: 'text-risk-critical' },
}

const VERDICT: Record<Level, Key> = { good: 'wx.verdict.good', caution: 'wx.verdict.caution', danger: 'wx.verdict.danger' }

export default function Weather() {
  const t = useT()
  const { lang } = useSettings()
  const user = useUser()
  const { week, hours, live, place, status, now: conditions } = useForecast(user.fisher?.landing)
  const [now] = useState(() => new Date())
  const [sel, setSel] = useState(0)

  // no verdict until the real forecast is here: the sample must never say "safe to sail"
  if (status === 'loading') {
    return <FishLoader className="px-2 py-16" label={t('wx.loading')} />
  }

  const day = week[sel]
  const level: Level = live ? sailLevel(day.wind, day.gust, day.wave, day.rain) : 'caution' // sample data never says it is safe
  const L = LEVEL[level]
  const hour = sel === 0 ? Math.min(23, Math.max(0, now.getHours())) : 12
  const upcoming = hours.filter((x) => x.h >= hour) // hours that have already passed are no use for planning
  const strong = sel === 0 && upcoming.length ? windWindow(upcoming) : null
  const calm = sel === 0 && upcoming.length ? calmWindow(upcoming) : null
  const score = dryScore(day)
  const best = week.reduce((b, d, i) => (dryScore(d) > dryScore(week[b]) ? i : b), 0)
  const dayName = (i: number) => week[i].date.toLocaleDateString(localeOf(lang), { weekday: 'long' })

  // right-now numbers for today, the day's own numbers for any other day
  const cur = sel === 0 ? conditions : undefined
  const temp = cur?.temp ?? day.tMax
  const wind = cur?.wind ?? day.wind
  const wave = cur?.wave ?? day.wave
  const humidity = cur?.humidity
  const dir = cur?.windDir !== undefined ? ` ${compass(cur.windDir)}` : ''

  const tags: string[] = []
  if (sel !== 0) tags.push(dayName(sel))
  if (!live) tags.push(t('ui.sample'))


  return (
    <div className="flex flex-col gap-6">
      <h1 className="sr-only">{t('nav.weather')}</h1>

      {/* ONE CALM ANSWER: is it good to go out? */}
      <div className="order-1">
      <WeatherHero
        place={place ?? user.fisher?.landing ?? user.barangay}
        tags={tags}
        temp={String(temp)}
        SkyIcon={SKY_ART[day.sky]}
        skyLabel={t(SKY_WORD[day.sky])}
        verdict={{ level, label: t(VERDICT[level]), why: t(L.why), whyLabel: t('wx.whyq') }}
        windChip={strong ? t('wx.window', { from: hour12(strong.from), to: hour12(strong.to) }).replace(/\.$/, '') : null}
        bestTime={calm ? `${t('wx.best')}: ${hour12(calm.from)} – ${hour12(calm.to)}` : null}
        sky={day.sky}
        wind={wind}
        wave={wave}
        rain={day.rain}
        windDir={cur?.windDir}
        stats={[
          { Icon: WindIcon, label: t('home.wx.wind'), value: `${wind} km/h${dir}` },
          { Icon: WavesIcon, label: t('home.wx.waves'), value: `${wave} m` },
          { Icon: DropIcon, label: t('home.wx.humidity'), value: humidity !== undefined ? `${humidity}%` : '–' },
        ]}
      />
      </div>

      {/* THE WEEK: tap a day to see it above */}
      <div className="order-3 min-w-0">
        <WeekStrip week={week} selected={sel} onSelect={setSel} bestDry={best} />
      </div>

      <div className="order-4 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-stretch">
        {/* TODAY, HOUR BY HOUR */}
        {sel === 0 ? (
          <DayRibbon hours={hours} nowHour={hour} />
        ) : (
          <section className="min-w-0 space-y-3 rounded-lg border border-dashed border-line bg-card p-5 lg:h-full">
            <h2 className="text-xl">{dayName(sel)}</h2>
            <p className="text-ink-soft">{t('wx.hourly.today')}</p>
            <button type="button" onClick={() => setSel(0)} className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-teal px-4 text-sm font-semibold text-teal">
              {t('wx.back')}
              <WaveArrow size={20} />
            </button>
          </section>
        )}

        <div className="min-w-0 space-y-4">
          {/* SEA CONDITIONS */}
          <SeaGauge wave={wave} />

          {/* DRYING */}
          <DryingCard score={score} bestDay={dayName(best)} />
        </div>
      </div>

      {/* WEATHER ADVISORY (real forecast only) */}
      {live && level !== 'good' && (
        <section className={`order-2 flex flex-col gap-2 rounded-2xl border px-4 py-3 sm:flex-row sm:items-center sm:gap-5 sm:px-5 sm:py-4 lg:order-5 ${L.box}`}>
          <div className={`flex shrink-0 items-center gap-3 ${L.title}`}>
            <TriangleAlert size={32} strokeWidth={1.8} aria-hidden="true" />
            <h2 className="font-numeral text-lg font-bold">{t('wx.adv.title')}</h2>
          </div>
          <span aria-hidden="true" className="hidden h-10 w-px shrink-0 bg-deep/15 sm:block" />
          <p className="text-sm leading-snug text-navy">{t(L.adv)}</p>
        </section>
      )}

      <p className="order-6 px-2 text-center text-sm text-ink-soft">{t('wx.official')}</p>
    </div>
  )
}