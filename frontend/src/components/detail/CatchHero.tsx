import { useEffect, useState } from 'react'
import { Snowflake } from 'lucide-react'
import FishArt from '../FishArt'
import RiskBadge from '../ui/RiskBadge'
import SpeakButton from './SpeakButton'
import type { Catch } from '../../data/mock'
import { agoText, clockText, countdownText, sellByText } from '../../lib/time'
import { useT } from '../../lib/i18n'
import { useSettings } from '../../lib/settings'

const MIN = 60_000
const SOON_HOURS = 24 // the same "last day" line the Home screen uses

type Props = { c: Catch; pulse: number; speech: string; onAddIce: () => void }

/* The top of a catch: the fish itself, one status, and a slim tide bar.
   Three states: fresh (a countdown), running low (the same countdown, with "Sell soon"),
   and time is up (no countdown at all: check the catch first). */
export default function CatchHero({ c, pulse, speech, onAddIce }: Props) {
  const t = useT()
  const { lang } = useSettings()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), MIN)
    return () => clearInterval(id)
  }, [])

  const closed = !!c.outcome
  const timesUp = c.minsMin <= 0
  const soon = !timesUp && c.hoursMin <= SOON_HOURS

  // the tide bar: caught on the left, the cautious sell-by time on the right, the buoy rides at "now"
  const sellByTs = now + Math.max(c.minsMin, 0) * MIN
  const span = Math.max(sellByTs - c.caughtAt, MIN)
  const pos = (ts: number) => Math.min(Math.max((ts - c.caughtAt) / span, 0), 1) * 100
  const used = pos(now)
  const ice = (c.model?.events ?? []).slice(1)
  const caughtText = `${t('when.caught')} ${clockText(c.caughtAt, lang, t)}`
  const sellByClock = clockText(sellByTs, lang, t).replace(/ yesterday| kahapon/, '')

  return (
    <section
      className="space-y-3 rounded-lg p-4 text-white shadow-raised sm:p-5 lg:col-start-1"
      style={{ background: 'linear-gradient(180deg, var(--tide-sky-0), var(--tide-sea-1) 65%, var(--tide-sea-2))' }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-semibold leading-tight text-white">{c.species}</h1>
          <p className="text-sm text-white">{c.kg} kg · {c.place} · {agoText(c.hoursAgo, t)}</p>
        </div>
        <RiskBadge level={c.risk} />
      </div>

      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          {closed ? null : timesUp ? (
            <>
              <p className="font-display text-2xl font-semibold leading-tight">{t('hero.review')}</p>
              <p className="mt-1 text-sm">{t('hero.review.sub')}</p>
            </>
          ) : (
            <>
              <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                {t('detail.timeleft')}
                {soon && <span className="rounded-full bg-coral px-2 py-0.5 text-xs font-bold text-deep">{t('hero.soon')}</span>}
              </p>
              <p key={pulse} className="anim-pop mt-0.5 font-display text-4xl font-bold leading-none tabular-nums" aria-live="polite">
                {countdownText(c.minsMin)}
              </p>
              <p className="mt-1.5 text-sm font-semibold">{sellByText(c.hoursMin, lang, t)}</p>
            </>
          )}
        </div>
        {/* in the time-is-up state the fish gets a soft coral glow: it may still be sellable, so it is not grayed out */}
        <span className="block shrink-0" style={!closed && timesUp ? { filter: 'drop-shadow(0 0 16px rgba(244, 123, 97, 0.5))' } : undefined}>
          <FishArt shape={c.shape} species={c.species} speciesId={c.speciesId} dim={closed} className="h-24 w-36 sm:h-28 sm:w-40" />
        </span>
      </div>

      {!closed && !timesUp && (
        <div role="img" aria-label={`${caughtText} · ${sellByClock}`}>
          <div className="relative h-5">
            <span className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-white/25" />
            <span className="absolute left-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-white" style={{ width: `${used}%` }} />
            {ice.map((ev) => (
              <span key={ev.at} className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-deep bg-ice" style={{ left: `${pos(ev.at)}%` }} />
            ))}
            <span className="absolute right-0 top-1/2 size-3 -translate-y-1/2 rounded-full border-2 border-cream bg-coral" />
            <span className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-deep bg-card" style={{ left: `${used}%` }} />
          </div>
          <div className="mt-1 flex justify-between gap-3 text-xs font-semibold text-white">
            <span>{caughtText}</span>
            <span>{sellByClock}</span>
          </div>
        </div>
      )}
      {!closed && timesUp && <p className="text-xs font-semibold text-white">{caughtText}</p>}

      {!closed && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onAddIce} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-cream px-4 text-sm font-semibold text-deep">
            <Snowflake size={20} strokeWidth={1.8} aria-hidden />
            {t('detail.addice')}
          </button>
          <SpeakButton text={speech} />
        </div>
      )}
    </section>
  )
}