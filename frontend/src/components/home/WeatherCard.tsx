import { Link } from 'react-router-dom'
import { ArrowRight, CircleCheck, Cloud, CloudRain, CloudSun, Moon, Sun, TriangleAlert, Waves, Wind, type LucideIcon } from 'lucide-react'
import WeatherLayers from '../weather/WeatherLayers'
import SignalFlag, { LEVEL_COLOR } from './SignalFlag'
import dayImg from '../../assets/bg/weather-day.webp'
import nightImg from '../../assets/bg/weather-night.webp'
import { compass, sailLevel, type Forecast, type Level, type Sky } from '../../lib/weather'
import { useT } from '../../lib/i18n'
import { useSettings } from '../../lib/settings'

const SKY_ICON: Record<Sky, LucideIcon> = { sun: Sun, partly: CloudSun, cloud: Cloud, rain: CloudRain }

// Whole class strings on purpose, so Tailwind can see them
const ADVISORY: Record<Level, { box: string; title: string }> = {
  good: { box: 'border-risk-low-line/70', title: 'text-risk-low' },
  caution: { box: 'border-risk-moderate-line/80', title: 'text-risk-moderate' },
  danger: { box: 'border-risk-critical-line/80', title: 'text-risk-critical' },
}

const dash = '–'

// The sailing window in two short rows: the best stretch to go out, and the worst stretch to avoid.
type Stretch = { from: number; to: number }

// the longest run of hours at one level (hours are one per clock hour, so a run ends at its last hour + 1)
function longest(hours: Forecast['hours'], level: Level): Stretch | null {
  const runs: Stretch[] = []
  let cur: Stretch | null = null
  for (const x of hours) {
    if (sailLevel(x.wind, x.gust ?? x.wind * 1.5, x.wave, x.rain) === level) {
      if (cur) cur.to = x.h + 1
      else {
        cur = { from: x.h, to: x.h + 1 }
        runs.push(cur)
      }
    } else cur = null
  }
  return runs.reduce<Stretch | null>((best, r) => (!best || r.to - r.from > best.to - best.from ? r : best), null)
}

// "5 – 9 AM" when both ends are in the morning or both in the afternoon, otherwise "11 AM – 3 PM"
const ampm = (h: number) => (h % 24 < 12 ? 'AM' : 'PM')
const h12 = (h: number) => h % 12 || 12
const rangeText = ({ from, to }: Stretch) =>
  ampm(from) === ampm(to) ? `${h12(from)} – ${h12(to)} ${ampm(to)}` : `${h12(from)} ${ampm(from)} – ${h12(to)} ${ampm(to)}`

const ROW_WORD: Record<Level, 'home.wx.go' | 'home.wx.careful' | 'home.wx.avoid'> = { good: 'home.wx.go', caution: 'home.wx.careful', danger: 'home.wx.avoid' }

export default function WeatherCard({ forecast }: { forecast: Forecast }) {
  const t = useT()
  const { theme } = useSettings()
  const night = theme === 'night'
  const today = forecast.week[0]
  const now = forecast.now
  const live = forecast.status === 'live'

  // Right-now numbers when the forecast has them, today's numbers when it does not
  const temp = now?.temp ?? today.tMax
  const wind = now?.wind ?? today.wind
  const wave = now?.wave ?? today.wave
  const dir = now?.windDir !== undefined ? ` ${compass(now.windDir)}` : ''
  const rain = today.rain
  const image = night ? nightImg : dayImg
  // If the image file is missing, the gradient shows instead
  const fallback = night
    ? 'linear-gradient(180deg, #0a2f3c 0%, #0d525e 55%, #05171e 100%)'
    : 'linear-gradient(180deg, #8fd3e3 0%, #d6eff1 55%, #3a9bab 100%)'
  const level = sailLevel(today.wind, today.gust, today.wave, today.rain)
  // at night a clear sky is the moon, not the sun
  const clearNight = night && today.sky === 'sun'
  const SkyIcon = clearNight ? Moon : SKY_ICON[today.sky]
  const skyWord = clearNight ? t('sky.clear') : t(`sky.${today.sky}`)
  const ink = night ? 'text-white' : 'text-deep'
  
  // the sailing window, from the hours still ahead (today 5 AM to 7 PM): the best stretch to go, and the worst to avoid
  const nowH = new Date().getHours()
  const ahead = forecast.hours.filter((x) => x.h >= nowH)
  const bestRun = longest(ahead, 'good')
  const dangerRun = longest(ahead, 'danger')
  const worstRun = dangerRun ?? longest(ahead, 'caution')
  const windowRows: { level: Level; run: Stretch }[] = []
  if (bestRun) windowRows.push({ level: 'good', run: bestRun })
  if (worstRun) windowRows.push({ level: dangerRun ? 'danger' : 'caution', run: worstRun })
  const showWindow = live && windowRows.length > 0
  // where "now" is on the day bar (0 = first hour starts, 1 = last hour ends)
  const first = forecast.hours[0]?.h ?? 5
  const nowPos = (nowH + new Date().getMinutes() / 60 - first) / Math.max(1, forecast.hours.length)

  // only what decides a trip: wind and waves (icon and number, the words are for screen readers)
  const stats: { Icon: LucideIcon; label: string; value: string }[] = [
    { Icon: Wind, label: t('home.wx.wind'), value: `${wind} km/h${dir}` },
    { Icon: Waves, label: t('home.wx.waves'), value: `${wave} m` },
  ]

  return (
    <section aria-label={t('home.wx.title')} className="relative isolate flex flex-1 flex-col overflow-hidden rounded-lg border border-white/10 shadow-raised">
      {/* the picture and the forecast's layers on it, sized and placed like background-size: cover so they line up.
          The card is tall and narrow, so only a slice shows: 70% 100% = a bit right of centre, bottom edge.
          Change --px and --py if the lantern gets cropped. */}
      <div aria-hidden="true" className="absolute inset-0 [--px:70%] [--py:100%]" style={{ containerType: 'size', background: fallback }}>
        <div
          className="absolute"
          style={{
            width: 'max(104cqw, calc(104cqh * 1.78774))',
            aspectRatio: '1677 / 938',
            left: 'var(--px)',
            top: 'var(--py)',
            transform: 'translate(calc(var(--px) * -1), calc(var(--py) * -1))',
          }}
        >
          <img src={image} alt="" draggable={false} className="size-full select-none" />
          <WeatherLayers night={night} sky={today.sky} wind={wind} wave={wave} rain={rain} windDir={now?.windDir} />
        </div>
      </div>
      {/* keeps the text readable on top of the picture */}
      <div aria-hidden="true" className={`absolute inset-0 ${night ? 'bg-linear-to-b from-deep/60 via-deep/25 to-transparent' : 'bg-linear-to-b from-white/60 via-white/25 to-transparent'}`} />

      <div className="relative flex items-center justify-between gap-3 px-4 pt-4">
        <div className="flex min-w-0 items-center gap-3">
          <SkyIcon size={40} strokeWidth={1.7} className={`shrink-0 ${night ? 'text-peach' : 'text-coral'}`} aria-hidden="true" />
          <div className="min-w-0">
            <p className={`font-numeral text-[48px] font-bold leading-none ${ink}`}>
              {forecast.status === 'loading' ? dash : temp}
              <span className="align-top text-2xl">°C</span>
            </p>
            <p className={`mt-1 truncate font-numeral text-base font-bold ${ink}`}>{skyWord}</p>
          </div>
        </div>
        <Link
          to="/weather"
          aria-label={t('home.wx.details')}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-deep/85 text-white transition active:scale-[0.95]"
        >
          <ArrowRight size={20} aria-hidden="true" />
        </Link>
      </div>

      <ul className={`relative mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 px-4 text-base font-semibold ${ink}`}>
        {stats.map(({ Icon, label, value }) => (
          <li key={label} className="flex items-center gap-2">
            <Icon size={20} strokeWidth={1.8} className={night ? 'text-peach' : 'text-teal'} aria-hidden="true" />
            <span className="sr-only">{label}: </span>
            <span>{forecast.status === 'loading' ? dash : value}</span>
          </li>
        ))}
      </ul>

      {/* the rest of the card is picture */}
      <div aria-hidden="true" className="relative min-h-24 flex-1" />

      {live && (
        <div className="relative px-3 pb-3">
          <div className={`rounded-xl border bg-card/70 px-3.5 py-3 shadow-rest backdrop-blur-md ${ADVISORY[level].box}`}>
            {/* 1. the verdict: the one thing that matters most */}
            <div className="flex items-center gap-3">
              {level === 'good' ? <CircleCheck size={28} strokeWidth={1.8} className={`shrink-0 ${ADVISORY[level].title}`} aria-hidden="true" /> : <TriangleAlert size={28} strokeWidth={1.8} className={`shrink-0 ${ADVISORY[level].title}`} aria-hidden="true" />}
              <p className={`min-w-0 flex-1 font-numeral text-xl font-bold leading-tight ${ADVISORY[level].title}`}>{level === 'good' ? t('home.adv.title.good') : t(`home.sea.${level}`)}</p>
              <SignalFlag level={level} size={28} />
            </div>

            {showWindow && (
              <>
                {/* 2. the day bar: 5 AM to 7 PM, coloured by the sea; the white tick is now, hours gone are faded */}
                <div className="mt-3 flex items-center gap-2">
                  <span className="text-xs font-semibold tabular-nums text-ink-soft">{h12(forecast.hours[0].h)} {ampm(forecast.hours[0].h)}</span>
                  <div role="img" aria-label={windowRows.map(({ level: lv, run }) => `${t(ROW_WORD[lv])} ${rangeText(run)}`).join(', ')} className="relative flex h-2.5 min-w-0 flex-1 gap-px overflow-hidden rounded-full">
                    {forecast.hours.map((x) => (
                      <span
                        key={x.h}
                        className={`h-full flex-1 ${x.h + 1 <= nowH ? 'opacity-35' : ''}`}
                        style={{ background: LEVEL_COLOR[sailLevel(x.wind, x.gust ?? x.wind * 1.5, x.wave, x.rain)] }}
                      />
                    ))}
                    {nowPos > 0 && nowPos < 1 && (
                      <span aria-hidden="true" className="absolute inset-y-0 w-0.5 -translate-x-1/2 rounded-full bg-white ring-1 ring-deep/50" style={{ left: `${nowPos * 100}%` }} />
                    )}
                  </div>
                  <span className="text-xs font-semibold tabular-nums text-ink-soft">{h12(forecast.hours[forecast.hours.length - 1].h + 1)} {ampm(forecast.hours[forecast.hours.length - 1].h + 1)}</span>
                </div>

                {/* 3. the same two windows as small chips: they are also the legend of the bar */}
                <ul className="mt-2.5 flex flex-wrap gap-2">
                  {windowRows.map(({ level: lv, run }) => (
                    <li key={lv} className={`inline-flex items-center gap-1.5 rounded-full border bg-card/60 px-2.5 py-1 text-sm ${ADVISORY[lv].box}`}>
                      <SignalFlag level={lv} size={16} />
                      <span className={`font-bold ${ADVISORY[lv].title}`}>{t(ROW_WORD[lv])}</span>
                      <span className={`font-semibold tabular-nums ${night ? 'text-white' : 'text-deep'}`}>{rangeText(run)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  )
}