import { useId } from 'react'
import { CircleCheck } from 'lucide-react'
import { useT } from '../../lib/i18n'

/* The week's catch as one fish. Its body is the whole catch, split into what was sold, shared and lost,
   with a net pattern over it so it still reads as a lambat catch. The tail end is what was lost.
   The big section is labelled inside the fish; small ones get a label under it. Kilos only, no legend to decode. */
type Share = { n: number; kg: number }
type Kind = 'sold' | 'shared' | 'lost'

const X0 = 6 // head
const X1 = 394 // tail tip
const SPAN = X1 - X0
const FISH = 'M6 45C40 6 190 2 322 36L394 8L380 45L394 82L322 54C190 88 40 84 6 45Z'
const INSIDE_MIN = 0.42 // a section at least this big gets its label inside the fish

const FILL: Record<Kind, string> = { sold: 'var(--color-teal)', shared: 'var(--color-coral)', lost: 'var(--color-mint)' }

function Diamond({ kind }: { kind: Kind }) {
  return (
    <svg viewBox="0 0 20 20" className="size-3.5 shrink-0" aria-hidden="true">
      <polygon
        points="10,1 19,10 10,19 1,10"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeDasharray={kind === 'lost' ? '3 3' : undefined}
        style={{ fill: FILL[kind], fillOpacity: kind === 'lost' ? 1 : 0.85, stroke: kind === 'lost' ? 'var(--color-ink-soft)' : 'var(--color-deep)' }}
      />
    </svg>
  )
}

export default function NetTally({ sold, shared, lost }: { sold: Share; shared: Share; lost: Share }) {
  const t = useT()
  const uid = useId().replace(/:/g, '')
  const total = sold.kg + shared.kg + lost.kg
  const pct = total > 0 ? Math.round(((sold.kg + shared.kg) / total) * 100) : 0

  // each section's share of the fish, in order from the head: sold, shared, lost
  const parts = ([['sold', sold], ['shared', shared], ['lost', lost]] as [Kind, Share][])
    .map(([kind, s]) => ({ kind, kg: Math.round(s.kg), frac: total > 0 ? s.kg / total : 0 }))
    .filter((p) => p.kg > 0)
  let acc = 0
  const laid = parts.map((p) => {
    const x = X0 + acc * SPAN
    acc += p.frac
    return { ...p, x, w: p.frac * SPAN }
  })
  const inside = laid.filter((p) => p.frac >= INSIDE_MIN)
  const outside = laid.filter((p) => p.frac < INSIDE_MIN)

  return (
    <section className="space-y-1.5 lg:space-y-0">
      <div className="flex items-baseline justify-between px-1 lg:hidden">
        <h2 className="font-display text-lg font-bold">{t('home.week.catch')}</h2>
        <span className="text-sm font-medium text-ink-soft">{Math.round(total)} kg</span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-card px-4 py-3 shadow-rest lg:rounded-lg lg:px-5 lg:py-4">
        <div className="hidden items-baseline justify-between lg:flex">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink-soft">{t('home.week')}</p>
          <span className="font-numeral text-lg font-bold">{Math.round(total)} kg</span>
        </div>

        {/* the fish */}
        <div className="relative mx-auto mt-1 w-full max-w-[34rem] lg:mt-3 lg:max-w-[40rem]">
          <svg viewBox="0 0 400 90" className="block w-full" role="img" aria-label={t('tally.summary', { pct })}>
            <defs>
              <clipPath id={`${uid}-fish`}>
                <path d={FISH} />
              </clipPath>
              <pattern id={`${uid}-mesh`} width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <path d="M0 0H13M0 0V13" stroke="#fff" strokeOpacity="0.28" strokeWidth="1" fill="none" />
              </pattern>
            </defs>
            <g clipPath={`url(#${uid}-fish)`}>
              <rect x={X0} y="0" width={SPAN} height="90" fill="var(--color-mint)" />
              {laid.map((p) => (
                <rect key={p.kind} x={p.x} y="0" width={p.w} height="90" fill={FILL[p.kind]} fillOpacity={p.kind === 'lost' ? 1 : 0.92} />
              ))}
              <rect x={X0} y="0" width={SPAN} height="90" fill={`url(#${uid}-mesh)`} />
              {laid.slice(1).map((p) => (
                <line key={`s-${p.kind}`} x1={p.x} x2={p.x} y1="0" y2="90" stroke="var(--color-card)" strokeWidth="2.4" />
              ))}
            </g>
            {/* a lost section is drawn dashed, like an empty mesh */}
            {laid.filter((p) => p.kind === 'lost').map((p) => (
              <rect key="lost-dash" x={p.x} y="6" width={p.w} height="78" clipPath={`url(#${uid}-fish)`} fill="none" stroke="var(--color-ink-soft)" strokeWidth="1.6" strokeDasharray="4 4" />
            ))}
            <path d={FISH} fill="none" stroke="var(--color-deep)" strokeOpacity="0.55" strokeWidth="2.2" strokeLinejoin="round" />
            <circle cx="36" cy="38" r="4" fill="var(--color-card)" stroke="var(--color-deep)" strokeOpacity="0.6" strokeWidth="1.6" />
            <path d="M66 22Q52 45 66 68" fill="none" stroke="var(--color-deep)" strokeOpacity="0.4" strokeWidth="1.8" strokeLinecap="round" />
          </svg>

          {/* labels inside the big section */}
          {inside.map((p) => (
            <div
              key={p.kind}
              className="pointer-events-none absolute inset-y-0 flex flex-col justify-center text-on-accent"
              style={{ left: `${((p.x + 62) / 400) * 100}%`, width: `${((p.w - 70) / 400) * 100}%` }}
            >
              <span className="truncate text-xs font-bold leading-tight lg:text-sm">{t(`tally.${p.kind}`)}</span>
              <span className="font-numeral text-xl font-bold leading-none lg:text-3xl">
                {p.kg}
                <span className="ml-0.5 text-xs font-semibold lg:text-base">kg</span>
              </span>
            </div>
          ))}
        </div>

        {/* labels for the small sections, under the tail */}
        {outside.length > 0 && (
          <ul className="mt-2 flex flex-wrap justify-end gap-2">
            {outside.map((p) => (
              <li key={p.kind} className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-sm">
                <Diamond kind={p.kind} />
                <span className="font-bold">{t(`tally.${p.kind}`)}</span>
                <span className="font-numeral font-bold tabular-nums">{p.kg}</span>
                <span className="text-xs font-medium text-ink-soft">kg</span>
              </li>
            ))}
          </ul>
        )}

        {total > 0 && (
          <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-seafoam/70 px-3 py-1 text-sm font-semibold text-teal">
            <CircleCheck size={16} strokeWidth={2.2} aria-hidden="true" />
            {pct}% {t('tally.used')}
          </p>
        )}
      </div>
    </section>
  )
}