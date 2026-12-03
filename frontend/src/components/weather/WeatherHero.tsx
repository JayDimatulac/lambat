import { useState } from 'react'
import { Anchor, ChevronDown, Clock, MapPin, Sailboat, TriangleAlert, Wind } from 'lucide-react'
import { useSettings } from '../../lib/settings'
import type { Level, Sky } from '../../lib/weather'
import WeatherLayers from './WeatherLayers'
import type { WxIcon } from './WxIcons'
import dayImg from '../../assets/bg/weather-day.webp'
import nightImg from '../../assets/bg/weather-night.webp'

export type HeroStat = { Icon: WxIcon; label: string; value: string }

type Props = {
  place?: string
  tags?: string[]
  temp: string
  SkyIcon: WxIcon
  skyLabel: string
  verdict: { level: Level; label: string; why: string; whyLabel: string }
  windChip?: string | null // "Strong wind from 3 PM to 6 PM"
  bestTime?: string | null
  stats: HeroStat[]
  // what the forecast moves in the picture
  sky?: Sky
  wind?: number // km/h
  wave?: number // m
  rain?: number // % chance
  windDir?: number // degrees, where the wind comes FROM
}

// Whole class strings on purpose, so Tailwind can see them.
const VERDICT = {
  good: { box: 'border-risk-low-line bg-risk-low-bg text-risk-low', Icon: Sailboat },
  caution: { box: 'border-risk-moderate-line bg-risk-moderate-bg text-risk-moderate', Icon: TriangleAlert },
  danger: { box: 'border-risk-critical-line bg-risk-critical-bg text-risk-critical', Icon: Anchor },
} as const

export default function WeatherHero({ place, tags = [], temp, SkyIcon, skyLabel, verdict, windChip, bestTime, stats, sky = 'sun', wind = 0, wave = 0, rain = 0, windDir }: Props) {
  const { theme } = useSettings()
  const night = theme === 'night'
  const [open, setOpen] = useState(false)

  // If an image file is missing, the gradient after it shows instead
  const image = night ? nightImg : dayImg
  const fallback = night
    ? 'linear-gradient(180deg, #0a2f3c 0%, #0d525e 55%, #05171e 100%)'
    : 'linear-gradient(180deg, #8fd3e3 0%, #d6eff1 55%, #3a9bab 100%)'

  const ink = night ? 'text-white' : 'text-deep'
  const glass = night ? 'bg-deep/55 text-white' : 'bg-white/75 text-deep'
  const divider = night ? 'bg-white/30' : 'bg-deep/25'

  // Phone: the shade runs top to bottom (text sits on the sky). Desktop: left to right.
  const shade = night
    ? 'bg-linear-to-b from-deep/60 via-deep/25 to-transparent lg:bg-linear-to-r lg:from-deep/55 lg:via-deep/10'
    : 'bg-linear-to-b from-white/60 via-white/25 to-transparent lg:bg-linear-to-r lg:from-white/45 lg:via-white/10'
  // Phone: a plain card under the picture. Desktop: glass on top of the picture, top right.
  const statsBox = night ? 'lg:bg-deep/55 lg:text-white' : 'lg:bg-white/75 lg:text-deep'
  const statsLabel = night ? 'lg:text-white/75' : 'lg:text-deep/70'

  const V = VERDICT[verdict.level]

  return (
    <div className="relative">
      <section className="relative isolate overflow-hidden rounded-lg shadow-raised">
        {/* the picture and the forecast's layers on it. They sit in one box that is sized and placed like background-size: cover,
            so they always line up. On a phone only a slice shows: 70% 100% = a bit right of centre, bottom edge.
            Change --px and --py if your lantern gets cropped. */}
        <div
          aria-hidden="true"
          className="absolute inset-0 [--px:70%] [--py:100%] lg:[--px:50%] lg:[--py:50%]"
          style={{ containerType: 'size', background: fallback }}
        >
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
            <WeatherLayers night={night} sky={sky} wind={wind} wave={wave} rain={rain} windDir={windDir} />
          </div>
        </div>
        {/* keeps the text readable on top of any image */}
        <div aria-hidden="true" className={`absolute inset-0 ${shade}`} />

        <div className={`relative z-10 flex min-h-[17rem] flex-col p-5 sm:min-h-[16rem] sm:p-6 lg:min-h-[15rem] lg:p-7 ${ink}`}>
          <div className="min-w-0 space-y-3">
            <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
              <MapPin size={16} aria-hidden="true" className="shrink-0" />
              {place}
              {tags.map((tag) => (
                <span key={tag} className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${glass}`}>
                  {tag}
                </span>
              ))}
            </p>

            <div className="flex items-center gap-3 sm:gap-4">
              <p className={`font-display text-[4.5rem] font-normal leading-[0.9] tracking-tight sm:text-[5.25rem] ${night ? '[text-shadow:0_2px_16px_rgba(5,23,30,0.6)]' : '[text-shadow:0_2px_16px_rgba(255,255,255,0.75)]'}`} style={{ fontVariationSettings: "'opsz' 144" }}>
                {temp}
                <span className="align-top font-sans text-2xl font-medium sm:text-3xl">°C</span>
              </p>
              <span aria-hidden="true" className={`h-14 w-px shrink-0 ${divider}`} />
              <p className="flex min-w-0 flex-col items-start gap-0.5 text-sm font-semibold sm:text-base">
                <SkyIcon size={46} className="-ml-1 drop-shadow-[0_3px_6px_rgba(10,47,60,0.25)]" />
                <span className="min-w-0 leading-tight">{skyLabel}</span>
              </p>
            </div>

            {/* the answer in one glance. The reason is one tap away, so the screen stays calm. */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpen((o) => !o)}
                className={`inline-flex min-h-11 items-center gap-2 rounded-full border-2 px-4 text-sm font-bold shadow-rest transition active:scale-[0.98] ${V.box}`}
              >
                <V.Icon size={18} strokeWidth={2} aria-hidden="true" />
                {verdict.label}
                <ChevronDown size={16} strokeWidth={2.2} aria-label={verdict.whyLabel} className={`transition ${open ? 'rotate-180' : ''}`} />
              </button>
              {windChip && (
                <span className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold backdrop-blur-sm sm:text-sm ${glass}`}>
                  <Wind size={15} aria-hidden="true" className="shrink-0" />
                  {windChip}
                </span>
              )}
              {bestTime && (
                <span className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold backdrop-blur-sm sm:text-sm ${glass}`}>
                  <Clock size={15} aria-hidden="true" className="shrink-0" />
                  {bestTime}
                </span>
              )}
            </div>
            {open && <p className={`max-w-md rounded-2xl px-4 py-2.5 text-sm leading-snug backdrop-blur-sm ${glass}`}>{verdict.why}</p>}
          </div>
        </div>
      </section>

      {/* wind / waves / humidity */}
      <ul
        className={`mt-3 grid grid-cols-3 gap-2 rounded-2xl border border-line bg-card px-3 py-3 text-navy shadow-rest lg:absolute lg:right-7 lg:top-7 lg:mt-0 lg:flex lg:gap-8 lg:border-transparent lg:px-5 lg:shadow-none lg:backdrop-blur-sm ${statsBox}`}
      >
        {stats.map(({ Icon, label, value }) => (
          <li key={label} className="flex min-w-0 flex-col items-center gap-1 text-center sm:flex-row sm:gap-2.5 sm:text-left">
            <Icon size={34} className="shrink-0" />
            <span className="min-w-0">
              <span className={`block text-[10px] font-semibold uppercase tracking-wider text-ink-soft sm:text-[11px] ${statsLabel}`}>{label}</span>
              <span className="block font-numeral text-sm font-bold sm:whitespace-nowrap sm:text-base">{value}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}