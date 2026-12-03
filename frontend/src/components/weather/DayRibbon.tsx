import { Clock, Wind } from 'lucide-react'
import { calmWindow, hour12, sailLevel, type Hour, type Level } from '../../lib/weather'
import { useT } from '../../lib/i18n'
import { SKY_ART } from './WxIcons'

// The hours shown as columns above the chart. Change this list to show other hours (the forecast covers 5 AM to 7 PM).
const SLOTS = [6, 9, 12, 15, 17, 18]

const TONE: Record<Level, string> = {
  good: 'bg-risk-low-line/70',
  caution: 'bg-risk-moderate-line/80',
  danger: 'bg-risk-critical-line/80',
}

// the chart's own box (the picture is stretched to fit, the lines keep their width)
const W = 300
const H = 96
const PAD = 10
const CAUTION = 30 // km/h, the same breakpoints as the sail advice
const DANGER = 41

export default function DayRibbon({ hours, nowHour }: { hours: Hour[]; nowHour: number }) {
  const t = useT()
  const n = hours.length
  const nowIdx = hours.findIndex((x) => x.h === nowHour)
  // hours that have already passed are no use for planning
  const ahead = hours.filter((x) => x.h >= nowHour)
  const calm = ahead.length ? calmWindow(ahead) : null
  const slots = SLOTS.map((h) => hours.find((x) => x.h === h)).filter((x): x is Hour => !!x)
  // phones: every hour from now on as a swipeable strip
  const strip = ahead.length ? ahead : hours

  // the wind through the day as one smooth curve, with the sail-advice breakpoints as soft bands behind it
  const top = Math.max(50, ...hours.map((x) => x.wind))
  const px = (i: number) => (n > 1 ? (i / (n - 1)) * W : W / 2)
  const py = (v: number) => H - PAD - (Math.min(v, top) / top) * (H - PAD * 2)
  const pts = hours.map((x, i) => [px(i), py(x.wind)] as const)
  const line = pts.reduce((d, [x, y], i) => {
    if (i === 0) return `M${x} ${y}`
    const [x0, y0] = pts[i - 1]
    const mx = (x0 + x) / 2
    return `${d} C${mx} ${y0} ${mx} ${y} ${x} ${y}`
  }, '')
  const area = pts.length ? `${line} L${px(n - 1)} ${H} L0 ${H} Z` : ''
  const yDanger = py(DANGER)
  const yCaution = py(CAUTION)
  const nowLeft = nowIdx >= 0 ? (n > 1 ? (nowIdx / (n - 1)) * 100 : 50) : null
  const nowTop = nowIdx >= 0 ? (py(hours[nowIdx].wind) / H) * 100 : null
  const ticks = n > 2 ? [hours[0], hours[Math.floor((n - 1) / 2)], hours[n - 1]] : hours

  const Cell = ({ x }: { x: Hour }) => {
    const Icon = SKY_ART[x.sky]
    return (
      <>
        <span className="text-xs font-semibold text-ink-soft">{hour12(x.h)}</span>
        <Icon size={34} />
        {x.temp !== undefined && <span className="font-numeral text-sm font-bold">{x.temp}°</span>}
      </>
    )
  }

  return (
    <section className="min-w-0 space-y-4 rounded-lg border border-line bg-card p-5 shadow-rest lg:h-full">
      <h2 className="flex items-center gap-2 text-xl">
        <Clock size={22} strokeWidth={1.8} aria-hidden="true" className="text-teal" />
        {t('wx.hourly')}
      </h2>

      {strip.length > 0 && (
        <ul className="-mx-5 flex snap-x scroll-px-5 gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:hidden">
          {strip.map((x) => (
            <li
              key={x.h}
              className={`flex w-[68px] shrink-0 snap-start flex-col items-center gap-1 rounded-2xl border px-2 py-2.5 text-center ${x.h === nowHour ? 'border-teal bg-seafoam shadow-rest' : 'border-line bg-ice/60'}`}
            >
              <Cell x={x} />
            </li>
          ))}
        </ul>
      )}

      {slots.length > 0 && (
        <ul className="hidden divide-x divide-line rounded-2xl border border-line bg-ice/60 py-3 lg:grid" style={{ gridTemplateColumns: `repeat(${slots.length}, minmax(0, 1fr))` }}>
          {slots.map((x) => (
            <li key={x.h} className="flex flex-col items-center gap-1 text-center">
              <Cell x={x} />
            </li>
          ))}
        </ul>
      )}

      {/* the wind through the day */}
      {n > 1 && (
        <div>
          <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-soft">
            <Wind size={13} aria-hidden="true" />
            km/h
          </p>
          <div className="relative h-24 overflow-hidden rounded-2xl lg:h-36" role="img" aria-label={t('wx.hourly')}>
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden="true">
              <defs>
                <linearGradient id="wx-wind-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="var(--color-teal)" stopOpacity="0.5" />
                  <stop offset="1" stopColor="var(--color-teal)" stopOpacity="0.04" />
                </linearGradient>
              </defs>
              <rect x="0" y="0" width={W} height={yDanger} style={{ fill: 'var(--color-risk-critical-line)' }} opacity="0.16" />
              <rect x="0" y={yDanger} width={W} height={Math.max(yCaution - yDanger, 0)} style={{ fill: 'var(--color-risk-moderate-line)' }} opacity="0.18" />
              <rect x="0" y={yCaution} width={W} height={H - yCaution} style={{ fill: 'var(--color-risk-low-line)' }} opacity="0.14" />
              <path d={area} fill="url(#wx-wind-fill)" />
              <path d={line} fill="none" strokeWidth="2.6" strokeLinecap="round" vectorEffect="non-scaling-stroke" style={{ stroke: 'var(--color-teal)' }} />
              {nowIdx > 0 && <rect x="0" y="0" width={px(nowIdx)} height={H} style={{ fill: 'var(--color-card)' }} opacity="0.5" />}
            </svg>
            {nowLeft !== null && nowTop !== null && (
              <>
                <span className="absolute inset-y-0 w-px border-l border-dashed border-navy/40" style={{ left: `${nowLeft}%` }} aria-hidden="true" />
                <span
                  className="absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-card bg-navy shadow-rest"
                  style={{ left: `${nowLeft}%`, top: `${nowTop}%` }}
                  aria-hidden="true"
                />
              </>
            )}
          </div>
          <div className="mt-1 flex justify-between text-[11px] font-semibold text-ink-soft" aria-hidden="true">
            {ticks.map((x) => (
              <span key={x.h}>{hour12(x.h)}</span>
            ))}
          </div>
        </div>
      )}

      {/* how it is for sailing, hour by hour */}
      <div className="flex h-2.5 overflow-hidden rounded-full" aria-hidden="true">
        {hours.map((x) => (
          <span key={x.h} className={`flex-1 ${TONE[sailLevel(x.wind, x.gust ?? x.wind * 1.5, x.wave, x.rain)]} ${x.h < nowHour ? 'opacity-40' : ''}`} />
        ))}
      </div>

      <p className="flex items-center gap-2.5 text-[15px] font-semibold">
        <span aria-hidden="true" className="size-3 shrink-0 rounded-full bg-risk-low-line/70" />
        {calm ? `${t('wx.best')}: ${hour12(calm.from)} – ${hour12(calm.to)}` : t('wx.nowindow')}
      </p>
    </section>
  )
}