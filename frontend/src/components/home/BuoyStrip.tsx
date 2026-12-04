import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { RISK } from '../../lib/risk'
import { rangeText } from '../../lib/time'
import { useT } from '../../lib/i18n'
import { HORIZON_H, type Catch } from '../../data/mock'
import FishArt from '../FishArt'

// How much time has run out: 0 with a day or more left, 1 with none left
const sunkFor = (c: Catch) => 1 - Math.min(Math.max((c.hoursMin + c.hoursMax) / 2, 0), HORIZON_H) / HORIZON_H

/* Phone-only strip with every catch: active ones first, then finished ones. The next card peeks in from the edge.
   Each card opens that exact catch by its ID, so two "Galunggong 10 kg" entries never get mixed up.
   Left: the fish name, the time left and the weight. Right: the fish picture. The card's outline and a thin bottom bar show the risk. */
export default function BuoyStrip({ catches }: { catches: Catch[] }) {
  const t = useT()
  if (catches.length === 0) return null
  return (
    <section aria-labelledby="home-catches" className="order-3 space-y-1 lg:hidden">
      <div className="flex items-center justify-between px-1">
        <h2 id="home-catches" className="font-display text-lg font-bold">{t('home.catches')}</h2>
        <Link to="/catches" className="inline-flex min-h-11 items-center gap-0.5 pl-3 text-sm font-semibold text-teal">
          {t('home.seeall')}
          <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
        </Link>
      </div>
      <ul className="-mx-4 flex snap-x snap-mandatory scroll-pl-4 gap-2 overflow-x-auto px-4 pb-1 scrollbar-none [&::-webkit-scrollbar]:hidden">
        {catches.slice(0, 10).map((c) => {
          const r = RISK[c.risk]
          const done = !!c.outcome
          return (
            <li key={c.id} className="w-[56%] max-w-60 shrink-0 snap-start">
              <Link
                to={`/catches/${c.id}`}
                className={`fish-panel flex h-full min-h-[5.75rem] items-center rounded-2xl border-2 py-3 pl-3.5 pr-2 shadow-rest transition active:scale-[0.98] ${done ? 'border-line' : r.line}`}
              >
                {/* the fish itself on the water, leaning out of the right edge. The colour of the card's outline is its risk. */}
                <FishArt
                  shape={c.shape}
                  species={c.species}
                  speciesId={c.speciesId}
                  size="sm"
                  dim={done}
                  className="pointer-events-none absolute -right-1 top-1/2 h-[4.5rem] w-[6.75rem] -translate-y-1/2 -rotate-6"
                />

                <span className="relative z-10 block max-w-[58%] min-w-0">
                  <span className="line-clamp-2 block text-[15px] font-bold leading-tight">{c.species}</span>
                  <span className={`mt-0.5 flex items-baseline gap-1 whitespace-nowrap tabular-nums ${done ? 'text-ink-soft' : r.text}`}>
                    {done ? (
                      <span className="text-sm font-semibold">{t(`tally.${c.outcome!}`)}</span>
                    ) : (
                      <>
                        <span className="text-[15px] font-bold">{rangeText(c.hoursMin, c.hoursMax)}</span>
                        <span className="text-xs font-medium text-ink-soft">{t('unit.hours')}</span>
                      </>
                    )}
                  </span>
                  <span className="mt-0.5 block text-xs font-medium text-ink-soft">{c.kg} kg</span>
                </span>

                {/* the buoy's job, kept small: a thin bar along the bottom that shortens as the time runs out */}
                {!done && (
                  <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-line/40">
                    <span className="block h-full rounded-r-full" style={{ width: `${Math.round((1 - sunkFor(c)) * 100)}%`, background: r.fill }} />
                  </span>
                )}
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}