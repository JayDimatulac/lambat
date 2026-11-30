import { useId } from 'react'
import { ChevronRight, CircleCheck, Clock, Megaphone } from 'lucide-react'
import Boat from '../buyer/Boat'
import { Link } from 'react-router-dom'
import RiskBadge from '../ui/RiskBadge'
import LifebuoyTimer from './LifebuoyTimer'
import ParolaStage from './ParolaStage'
import { WaveArrow } from './HomeIcons'
import { midMins, type Catch } from '../../data/mock'
import { sellByText } from '../../lib/time'
import { useT } from '../../lib/i18n'
import { useSettings } from '../../lib/settings'

// Red and cream stripes, like the markers that warn ships off a reef
const HAZARD = 'repeating-linear-gradient(135deg, var(--color-coral) 0 10px, var(--color-cream) 10px 20px)'

// Cream and coral bands, like a real parola
const left = (y: number) => 47 + ((128 - y) / 70) * 6
const right = (y: number) => 81 - ((128 - y) / 70) * 6
const band = (y1: number, y2: number) => `${left(y1)},${y1} ${right(y1)},${y1} ${right(y2)},${y2} ${left(y2)},${y2}`
const WAVES = 'M0 142q15-6 30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0'
const STARS: [number, number, number][] = [[300, 18, 1.8], [330, 40, 1.3], [250, 10, 1.3], [200, 26, 1.8], [345, 12, 1.3], [280, 34, 1.3]]

// Day scene: [x, y, scale, opacity] for each drifting cloud
const CLOUDS: [number, number, number, number][] = [[205, 22, 1, 0.95], [318, 64, 0.8, 0.85], [150, 100, 0.7, 0.75], [262, 108, 0.6, 0.7]]


/* Two gulls gliding over the water (day only) */
const GULLS: [number, number, number][] = [[238, 40, 1], [262, 52, 0.7]]

/* A puffy cloud built from circles. The outer <g> positions it, the inner <g> drifts. */
function Cloud({ x, y, s, o, i }: { x: number; y: number; s: number; o: number; i: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <g className="anim-cloud" fill="#fff" style={{ animationDelay: `${i * -2.3}s` }}>
        <ellipse cx="0" cy="0" rx="26" ry="8" />
        <circle cx="-10" cy="-6" r="9" />
        <circle cx="7" cy="-10" r="12" />
        <circle cx="20" cy="-3" r="7" />
      </g>
    </g>
  )
}

/* By night: lamp glows, beam sweeps, stars. By day: sun and drifting clouds.
   The lamp still turns coral when something needs you, day or night. */
export function ParolaScene({ alert, night, bare = false, boat = false, className = 'block w-full' }: { alert: boolean; night: boolean; bare?: boolean; boat?: boolean; className?: string }) {
  const glow = alert ? 'var(--color-coral)' : night ? 'var(--color-cream)' : '#cfe9ee'
  return (
    <svg viewBox="0 0 360 150" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="parola-glow">
          <stop offset="0" style={{ stopColor: glow }} stopOpacity="0.9" />
          <stop offset="1" style={{ stopColor: glow }} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="parola-sky-day" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7fcde0" />
          <stop offset="0.65" stopColor="#d6eff1" />
          <stop offset="1" stopColor="#fde3c8" />
        </linearGradient>
        <radialGradient id="parola-sun-glow">
          <stop offset="0" stopColor="#ffe9b8" stopOpacity="0.95" />
          <stop offset="1" stopColor="#ffe9b8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="parola-beam" gradientUnits="userSpaceOnUse" x1="64" y1="0" x2="380" y2="0">
          <stop offset="0" style={{ stopColor: 'var(--color-cream)' }} stopOpacity="0.75" />
          <stop offset="1" style={{ stopColor: 'var(--color-cream)' }} stopOpacity="0" />
        </linearGradient>
      </defs>

      {night ? (
        <>
          {STARS.map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill="#fff" className="anim-twinkle" style={{ animationDelay: `${i * 0.6}s` }} />
          ))}
          <g className="anim-sweep" style={{ transformOrigin: '64px 47px' }}>
            <polygon points="64,47 380,-12 380,36" fill="url(#parola-beam)" />
            <polygon points="64,47 -30,70 -30,28" fill="url(#parola-beam)" fillOpacity="0.35" />
          </g>
        </>
      ) : (
        <>
          {!bare && <rect width="360" height="146" fill="url(#parola-sky-day)" />}
          <circle cx="322" cy="28" r="34" fill="url(#parola-sun-glow)" className="anim-glow" />
          <circle cx="322" cy="28" r="15" fill="#ffd98a" />
          {CLOUDS.map(([x, y, s, o], i) => <Cloud key={i} x={x} y={y} s={s} o={o} i={i} />)}
                    {GULLS.map(([x, y, k], i) => (
            <g key={i} transform={`translate(${x} ${y}) scale(${k})`}>
              <path className="anim-cloud" d="M-7 0Q-3.5 -5 0 0Q3.5 -5 7 0" fill="none" stroke="var(--color-deep)" strokeWidth="1.4" strokeLinecap="round" style={{ animationDelay: `${i * -1.7}s` }} />
            </g>
          ))}

        </>
      )}
      {(night || alert) && <circle cx="64" cy="47" r="30" fill="url(#parola-glow)" className="anim-glow" />}

      <path d="M4 150C14 130 36 125 64 127C92 125 112 132 124 150Z" style={{ fill: 'var(--tide-seabed)' }} />
      <path d="M47 128L53 58H75L81 128Z" style={{ fill: 'var(--color-cream)' }} />
      <polygon points={band(74, 88)} style={{ fill: 'var(--color-coral)' }} />
      <polygon points={band(102, 116)} style={{ fill: 'var(--color-coral)' }} />
      <path d="M47 128L53 58H75L81 128Z" fill="none" stroke="var(--color-deep)" strokeWidth="2" strokeLinejoin="round" />
      <rect x="49" y="54" width="30" height="5" rx="2" style={{ fill: 'var(--color-deep)' }} />
      <path d="M52 54V47M64 54V47M76 54V47" stroke="var(--color-deep)" strokeWidth="1.6" />
      <rect x="55" y="38" width="18" height="16" rx="2" stroke="var(--color-deep)" strokeWidth="2" style={{ fill: glow }} />
      <path d="M64 38V54" stroke="var(--color-deep)" strokeWidth="1.5" />
      <path d="M51 38L64 26L77 38Z" stroke="var(--color-deep)" strokeWidth="2" strokeLinejoin="round" style={{ fill: 'var(--color-coral)' }} />
      <circle cx="64" cy="24" r="2.4" style={{ fill: 'var(--color-deep)' }} />
      <rect x="60" y="116" width="8" height="12" rx="4" style={{ fill: 'var(--color-deep)' }} />

      {boat && (
        <g transform="translate(292 134) scale(0.4)">
          <g className="anim-rock" style={{ transformBox: 'fill-box', transformOrigin: '50% 100%', '--rock': '3deg' } as React.CSSProperties}>
            <Boat lamp={alert ? 'var(--color-coral)' : night ? 'var(--color-cream)' : undefined} />
          </g>
        </g>
      )}

      <g className="anim-drift"><path d={WAVES} fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="2" /></g>
      <g className="anim-drift-rev" transform="translate(0 6)"><path d={WAVES} fill="none" stroke="#fff" strokeOpacity="0.16" strokeWidth="2" /></g>
    </svg>
  )
}

type Props = { urgent: Catch[]; more?: number; next?: Catch; after?: Catch }

// The picture's bottom edge colour, so the art melts into the card
const SEA_DAY = '#0069ab'
const SEA_NIGHT = '#002050'

// "17 oras" or "40 min", the same wording as the lifebuoy clock
const timeLeft = (mins: number, hoursLabel: string) => {
  const h = Math.floor(mins / 60)
  return h >= 1 ? `${h} ${hoursLabel}` : `${Math.max(0, mins)} min`
}

// Soft stars of light on the water (x %, y %, delay s)
const SPARKS: [number, number, number][] = [[14, 22, 0], [31, 58, 0.9], [52, 30, 1.7], [68, 72, 0.4], [80, 44, 1.3], [92, 78, 2.1]]

/* The sea below the picture. When the panel is taller than the picture, this fills the gap with water that moves:
   drifting wave lines, the lamp's reflection as short bars of light, and a few sparkles. The cards float on top of it. */
function SeaFloor({ night, alert }: { night: boolean; alert: boolean }) {
  const reflection = alert ? 'rgba(244,123,97,0.55)' : night ? 'rgba(251,217,184,0.5)' : 'rgba(255,255,255,0.6)'
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 top-12 overflow-hidden">
      {/* the lamp's reflection: short bars of light that shrink as they go down, like light broken up by ripples */}
      {[46, 38, 30, 24, 18, 12].map((w, i) => (
        <span
          key={w}
          className="anim-glow absolute h-1 rounded-full"
          style={{ left: `calc(88% - ${w / 2}px)`, top: `${10 + i * 15}%`, width: w, background: reflection, animationDelay: `${i * 0.35}s` }}
        />
      ))}
      <svg className="absolute inset-0 size-full" viewBox="0 0 400 120" preserveAspectRatio="none">
        <g className="anim-drift">
          <path d="M-20 22q15-8 30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0" fill="none" stroke="#fff" strokeOpacity="0.16" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
        </g>
        <g className="anim-drift-rev">
          <path d="M-20 60q15-8 30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0" fill="none" stroke="#fff" strokeOpacity="0.11" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
        </g>
        <g className="anim-drift">
          <path d="M-20 98q15-8 30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0" fill="none" stroke="#fff" strokeOpacity="0.08" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
        </g>
      </svg>
      {SPARKS.map(([x, y, d], i) => (
        <span key={i} className="anim-twinkle absolute size-1 rounded-full bg-white" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />
      ))}
    </div>
  )
}

// One thin line for a catch that is not the star: a label, the name and the time left
function SlimRow({ c, label, teal }: { c: Catch; label: string; teal?: boolean }) {
  const t = useT()
  return (
    <Link
      to={`/catches/${c.id}`}
      className="flex min-h-12 items-center gap-3 overflow-hidden rounded-md border border-white/20 bg-deep/75 px-3 py-2 shadow-raised backdrop-blur-sm transition active:scale-[0.99]"
    >
      <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${teal ? 'bg-teal text-on-accent' : 'bg-white/20 text-white'}`}>{label}</span>
      <span className="min-w-0 flex-1 truncate font-numeral text-base font-bold text-white">
        {c.species} · {timeLeft(midMins(c), t('home.hours'))}
      </span>
      <ChevronRight size={20} strokeWidth={2} className="shrink-0 text-teal" aria-hidden="true" />
    </Link>
  )
}

/* Two states, one clear star each.
   Calm: a single big card for the catch to watch next, floating on the water, with one thin line for the one after it.
   Urgent: the action card leads (hazard stripe, one big button for the first catch, small rows for the rest) and "next" is one line.
   No sentences, only labels and numbers. */
export default function ParolaPanel({ urgent, more = 0, next, after }: Props) {
  const t = useT()
  const { lang, theme } = useSettings()
  const night = theme === 'night'
  const alert = urgent.length > 0
  const actionId = useId()

  return (
    <section
      aria-label={t('home.actions')}
      className="relative flex flex-col overflow-hidden rounded-lg border border-white/10 text-white shadow-raised"
      style={{ background: night ? SEA_NIGHT : SEA_DAY }}
    >
      <ParolaStage night={night} alert={alert} />

      {!alert && (
        <p className="absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-deep/70 px-3 py-1.5 text-sm font-semibold text-white backdrop-blur-sm">
          <CircleCheck size={16} strokeWidth={2.2} className="text-risk-low" aria-hidden="true" />
          {t('home.calm.short')}
        </p>
      )}

      <div className="relative -mt-12 flex flex-1 flex-col justify-end gap-3 px-3 pb-3 sm:px-4 sm:pb-4">
        <SeaFloor night={night} alert={alert} />

        {/* NEEDS ACTION: only catches that are in danger */}
        {alert && (
          <section aria-labelledby={actionId} className="relative overflow-hidden rounded-md border border-white/20 bg-deep/75 shadow-raised backdrop-blur-sm">
            <div className="h-1.5 w-full" style={{ background: HAZARD }} aria-hidden="true" />
            <div className="p-3">
              <div className="flex items-center justify-between gap-2">
                <h2 id={actionId} className="flex items-center gap-2 font-numeral text-xl font-bold leading-tight text-white">
                  <Megaphone size={24} strokeWidth={1.8} className="shrink-0 text-coral" aria-hidden="true" />
                  {t('home.actions')}
                </h2>
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-coral font-numeral text-base font-bold text-deep">{urgent.length + more}</span>
              </div>

              <ul className="mt-3 space-y-2">
                {urgent.map((c, i) =>
                  i === 0 ? (
                    <li key={c.id} className="relative rounded-md border border-white/15 bg-deep/45 p-3">
                      <div className="flex items-center gap-3">
                        <LifebuoyTimer leftMins={midMins(c)} hoursLabel={t('home.hours')} />
                        <div className="min-w-0 flex-1">
                          <Link to={`/catches/${c.id}`} className="block truncate font-numeral text-[22px] font-bold leading-tight text-white after:absolute after:inset-0">
                            {c.species}
                          </Link>
                          <div className="mt-1.5 flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-bold">{c.kg} kg</span>
                            <RiskBadge level={c.risk} />
                          </div>
                          <p className="mt-1.5 flex items-center gap-1.5 text-sm leading-snug text-white">
                            <Clock size={16} className="shrink-0" aria-hidden="true" />
                            <span className="min-w-0">{sellByText(midMins(c) / 60, lang, t)}</span>
                          </p>
                        </div>
                      </div>
                      <Link
                        to={`/buyers?catch=${c.id}`}
                        className="relative z-10 mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-cream text-sm font-semibold text-deep transition active:scale-[0.98]"
                      >
                        {t('home.findbuyer')}
                        <WaveArrow size={22} />
                      </Link>
                    </li>
                  ) : (
                    /* the others stay small, so many urgent catches never push the panel down */
                    <li key={c.id} className="relative flex items-center gap-3 rounded-md border border-white/15 bg-deep/45 p-2.5">
                      <LifebuoyTimer leftMins={midMins(c)} hoursLabel={t('home.hours')} size={56} />
                      <div className="min-w-0 flex-1">
                        <Link to={`/catches/${c.id}`} className="block truncate font-numeral text-lg font-bold leading-tight text-white after:absolute after:inset-0">
                          {c.species}
                        </Link>
                        <div className="mt-1 flex items-center gap-2">
                          <span className="text-sm font-semibold text-white/90">{c.kg} kg</span>
                          <RiskBadge level={c.risk} />
                        </div>
                      </div>
                      <Link
                        to={`/buyers?catch=${c.id}`}
                        aria-label={t('home.findbuyer')}
                        className="relative z-10 grid size-11 shrink-0 place-items-center rounded-full bg-cream text-deep transition active:scale-[0.95]"
                      >
                        <WaveArrow size={22} />
                      </Link>
                    </li>
                  ),
                )}
              </ul>
              {more > 0 && (
                <Link to="/catches?filter=attention" className="mt-1 flex min-h-11 items-center justify-center gap-1 text-sm font-semibold text-white">
                  {t('home.morecount', { n: more })}
                  <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
                </Link>
              )}
            </div>
          </section>
        )}

        {/* NEXT UP, calm: the big card, floating on the water (two soft ripples under it). Always teal. */}
        {next && !alert && (
          <div className="relative">
            <section className="relative overflow-hidden rounded-md border border-white/20 bg-deep/75 shadow-raised backdrop-blur-sm">
              <div className="h-1.5 w-full bg-teal" aria-hidden="true" />
              <Link to={`/catches/${next.id}`} aria-label={`${t('home.next')}: ${next.species}`} className="flex items-center gap-3.5 p-3.5 transition active:scale-[0.99]">
                <LifebuoyTimer leftMins={midMins(next)} hoursLabel={t('home.hours')} size={88} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-numeral text-[22px] font-bold leading-tight text-white">{next.species}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-white/90">{next.kg} kg</span>
                    <RiskBadge level={next.risk} />
                  </div>
                  <p className="mt-1.5 flex items-center gap-1.5 text-sm text-white">
                    <Clock size={16} className="shrink-0" aria-hidden="true" />
                    <span className="min-w-0">{sellByText(midMins(next) / 60, lang, t)}</span>
                  </p>
                </div>
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-teal text-on-accent" aria-hidden="true">
                  <WaveArrow size={22} />
                </span>
              </Link>
            </section>
            <span aria-hidden="true" className="anim-glow pointer-events-none absolute inset-x-8 -bottom-2 -z-0 h-3 rounded-[50%] border border-white/30" />
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-3 -bottom-3.5 -z-0 h-3 rounded-[50%] border border-white/15" />
          </div>
        )}

        {/* the catch after the next one (calm), or the next one (urgent): one thin line */}
        {alert && next && <SlimRow c={next} label={t('home.next')} teal />}
        {!alert && after && <SlimRow c={after} label={t('home.after')} />}
      </div>
    </section>
  )
}