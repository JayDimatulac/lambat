import { LostFishIcon, SharedFishIcon, SoldFishIcon } from './HomeIcons'
import { useT } from '../../lib/i18n'

/* The week as a lambat (net). Every mesh holds a share of the catch; a dashed mesh with no knot is a share that was lost.
   A line of floats runs along the top, like the headrope of a real net.
   One component for every screen: a tall, chunky net on phones (14 x 4 meshes) and a long, thin one on desktop (28 x 3). */
const CELL_W = 22
const FLOAT_ROW = 10 // room above the net for the headrope

type Share = { n: number; kg: number }
type Kind = 'sold' | 'shared' | 'lost'

function Diamond({ kind }: { kind: Kind }) {
  return (
    <svg viewBox="0 0 20 20" className="size-3.5 shrink-0 lg:size-4" aria-hidden="true">
      <polygon
        points="10,1 19,10 10,19 1,10"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeDasharray={kind === 'lost' ? '3 3' : undefined}
        style={{
          fill: kind === 'sold' ? 'var(--color-teal)' : kind === 'shared' ? 'var(--color-coral)' : 'var(--color-mint)',
          fillOpacity: kind === 'lost' ? 1 : 0.8,
          stroke: kind === 'lost' ? 'var(--color-ink-soft)' : 'var(--color-deep)',
        }}
      />
    </svg>
  )
}

function Net({ cols, rows, sold, shared, lost, label, className }: { cols: number; rows: number; sold: number; shared: number; lost: number; label: string; className: string }) {
  const cells = cols * rows
  const total = Math.max(1, sold + shared + lost)
  // how many meshes each share gets (a share that exists always gets at least one)
  const nLost = lost > 0 ? Math.max(1, Math.round((cells * lost) / total)) : 0
  const nShared = shared > 0 ? Math.max(1, Math.round((cells * shared) / total)) : 0
  const nSold = Math.max(0, cells - nLost - nShared)
  const kinds: Kind[] = Array.from({ length: cells }, (_, i) => (i < nSold ? 'sold' : i < nSold + nShared ? 'shared' : 'lost'))

  const W = cols * CELL_W + 11
  const H = FLOAT_ROW + rows * 10 + 10
  const cell = (i: number) => {
    const row = Math.floor(i / cols)
    const cx = 11 + (i % cols) * CELL_W + (row % 2 ? 11 : 0)
    const cy = FLOAT_ROW + 10 + row * 10
    return { cx, cy, points: `${cx},${cy - 10} ${cx + 11},${cy} ${cx},${cy + 10} ${cx - 11},${cy}` }
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`block w-full ${className}`} role="img" aria-label={label}>
      {/* headrope with floats */}
      <path d={`M0 ${FLOAT_ROW - 1}H${W}`} strokeWidth="1.6" strokeLinecap="round" style={{ stroke: 'var(--color-ink-soft)', strokeOpacity: 0.7 }} />
      {Array.from({ length: Math.ceil(cols / 2) }, (_, i) => (
        <circle key={`f${i}`} cx={11 + i * CELL_W * 2} cy={FLOAT_ROW - 1} r="3.4" strokeWidth="1.2" style={{ fill: 'var(--color-cream)', stroke: 'var(--color-deep)', strokeOpacity: 0.7 }} />
      ))}
      {kinds.map((kind, i) => {
        const { points } = cell(i)
        return kind === 'lost' ? (
          <polygon key={i} points={points} strokeWidth="1.6" strokeDasharray="3 3" style={{ fill: 'var(--color-mint)', stroke: 'var(--color-ink-soft)' }} />
        ) : (
          <polygon
            key={i}
            points={points}
            strokeWidth="1.6"
            strokeLinejoin="round"
            style={{ fill: kind === 'sold' ? 'var(--color-teal)' : 'var(--color-coral)', fillOpacity: 0.78, stroke: 'var(--color-deep)', strokeOpacity: 0.55 }}
          />
        )
      })}
      {kinds.map((kind, i) => {
        if (kind === 'lost') return null
        const { cx, cy } = cell(i)
        return <circle key={`k${i}`} cx={cx} cy={cy - 10} r="1.6" strokeWidth="1" style={{ fill: 'var(--color-cream)', stroke: 'var(--color-deep)', strokeOpacity: 0.6 }} />
      })}
    </svg>
  )
}

export default function NetTally({ sold, shared, lost }: { sold: Share; shared: Share; lost: Share }) {
  const t = useT()
  const total = Math.max(1, sold.kg + shared.kg + lost.kg)
  const pct = Math.round(((sold.kg + shared.kg) / total) * 100)
  const summary = t('tally.summary', { pct })

  const legend = [
    { kind: 'sold' as const, share: sold, Icon: SoldFishIcon, color: 'text-teal' },
    { kind: 'shared' as const, share: shared, Icon: SharedFishIcon, color: 'text-coral' },
    { kind: 'lost' as const, share: lost, Icon: LostFishIcon, color: 'text-ink-soft' },
  ]

  return (
    <section className="space-y-1.5 lg:space-y-0">
      {/* phones: a section title like the others */}
      <div className="flex items-baseline justify-between px-1 lg:hidden">
        <h2 className="font-display text-lg font-bold">{t('home.week.catch')}</h2>
        <span className="text-sm font-medium text-ink-soft">{Math.round(sold.kg + shared.kg + lost.kg)} kg</span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-card px-4 py-3 shadow-rest lg:rounded-lg lg:px-5 lg:py-4">
        <p className="hidden text-xs font-bold uppercase tracking-[0.14em] text-ink-soft lg:block">{t('home.week')}</p>
        <div className="flex items-center gap-3 lg:mt-2 lg:items-end lg:gap-4">
          <p className="font-numeral text-[40px] font-bold leading-[0.85] text-teal lg:text-[56px] xl:text-[64px]">
            {pct}
            <span className="text-2xl lg:text-3xl">%</span>
          </p>
          <p className="text-sm font-medium leading-snug lg:pb-1">
            <span className="lg:hidden">{t('tally.used')}</span>
            <span className="hidden lg:inline">{summary}</span>
          </p>
        </div>

        <div className="mt-3 lg:mt-4">
          <Net cols={14} rows={4} sold={sold.kg} shared={shared.kg} lost={lost.kg} label={summary} className="lg:hidden" />
          <Net cols={28} rows={3} sold={sold.kg} shared={shared.kg} lost={lost.kg} label={summary} className="hidden lg:block" />
        </div>

        <ul className="mt-3 grid grid-cols-3 gap-2 lg:mt-4">
          {legend.map(({ kind, share, Icon, color }) => (
            <li key={kind} className="min-w-0">
              <div className="flex items-center gap-1 lg:gap-1.5">
                <Diamond kind={kind} />
                <span className="text-xs font-bold tracking-tight lg:truncate lg:tracking-normal">{t(`tally.${kind}`)}</span>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <Icon size={26} className={`hidden lg:block ${color}`} />
                <div>
                  {/* phones show the weight (what a fisher cares about); desktop shows the number of catches with the weight under it */}
                  <p className="font-numeral text-xl font-bold leading-none lg:hidden">
                    {Math.round(share.kg)}
                    <span className="ml-0.5 text-xs font-medium text-ink-soft">kg</span>
                  </p>
                  <p className="hidden font-numeral text-2xl font-bold leading-none lg:block">{share.n}</p>
                  <p className="mt-0.5 hidden text-xs font-medium text-ink-soft lg:block">{Math.round(share.kg)} kg</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}