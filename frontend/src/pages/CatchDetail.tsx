import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Undo2 } from 'lucide-react'
import ForkInTheNet from '../components/detail/ForkInTheNet'
import CatchHero from '../components/detail/CatchHero'
import AddIceSheet from '../components/detail/AddIceSheet'
import OutcomeSheet from '../components/detail/OutcomeSheet'

import NeedAlert from '../components/detail/NeedAlert'
import { Story, WhyList } from '../components/detail/Story'
import Disclaimer from '../components/ui/Disclaimer'

import { useCatches } from '../data/store'
import type { Outcome } from '../data/mock'
import { clockText, rangeText, sellByText } from '../lib/time'
import { useT } from '../lib/i18n'
import { useSettings } from '../lib/settings'
import ExplainCard from '../components/detail/ExplainCard'
import NextActionCard from '../components/detail/NextActionCard'
import type { StrandId } from '../lib/actions'

export default function CatchDetail() {
  const { id } = useParams()
  const t = useT()
  const { lang } = useSettings()
  const { catches, addIce, setOutcome } = useCatches()
  const [sheet, setSheet] = useState<'ice' | Outcome | null>(null)
  const [pulse, setPulse] = useState(0)
  const [toast, setToast] = useState<string | null>(null)
  const [best, setBest] = useState<StrandId | null | undefined>(undefined) // the strand the server suggests 

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3500)
    return () => window.clearTimeout(timer)
  }, [toast])

  const c = catches.find((x) => x.id === id)
  const back = (
    <Link to="/catches" className="inline-flex min-h-12 items-center gap-1.5 font-semibold text-teal">
      <ArrowLeft size={20} strokeWidth={1.8} aria-hidden />
      {t('catches.title')}
    </Link>
  )
  if (!c) {
    return (
      <div className="space-y-3">
        {back}
        <p className="text-ink-soft">{t('detail.notfound')}</p>
      </div>
    )
  }

  const closed = !!c.outcome
  const timesUp = c.minsMin <= 0
  const speech = t('detail.speech', {
    species: c.species,
    kg: c.kg,
    left: timesUp ? t('detail.timesup') : t('time.left', { range: rangeText(c.hoursMin, c.hoursMax) }),
    sellby: sellByText(c.hoursMin, lang, t),
  })

  return (
    <div className="space-y-4">
      {back}
      <div className="space-y-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0">
        {/* THE HERO: the fish, one status, a slim tide bar */}
        <CatchHero c={c} pulse={pulse} speech={speech} onAddIce={() => setSheet('ice')} />
      

        {/* THE FORK, or the record of what happened */}
        <div className="space-y-4 lg:col-start-2 lg:row-span-3 lg:row-start-1">
          {!closed && <NeedAlert c={c} />}
                    {!closed && (
            <NextActionCard
              id={c.id}
              species={c.species}
              kg={c.kg}
              risk={c.risk}
              stamp={`${c.risk}-${c.hoursMin}`}
              onAction={setBest}
              onAddIce={() => setSheet('ice')}
              onShare={() => setSheet('shared')}
            />
          )}

          {closed && c.outcome ? (
            <section className="space-y-3 rounded-lg border-2 border-teal bg-seafoam p-5 text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-teal text-on-accent"><Check size={30} strokeWidth={2.4} aria-hidden /></span>
              <h2 className="text-2xl">{t(`tally.${c.outcome}`)}</h2>
              <p>{c.kg} kg · {c.closedAt ? t('closed.note', { when: clockText(c.closedAt, lang, t) }) : ''}</p>
              <button type="button" onClick={() => setOutcome(c.id, null)} className="inline-flex min-h-12 items-center gap-2 rounded-full border border-teal px-5 font-semibold text-teal">
                <Undo2 size={20} strokeWidth={1.8} aria-hidden />
                {t('closed.undo')}
              </button>
            </section>
          ) : (
            <ForkInTheNet c={c} best={best} onSell={() => setSheet('sold')} onShare={() => setSheet('shared')} onLost={() => setSheet('lost')} />
          )}
          <Disclaimer />
        </div>

        {!closed && (
          <div className="space-y-4 lg:col-start-1">
            <div className="overflow-hidden rounded-lg border border-line bg-card shadow-rest">
              <WhyList c={c} bare />
              <ExplainCard id={c.id} species={c.species} kg={c.kg} risk={c.risk} bare />
            </div>
          </div>
        )}
        <div className="lg:col-start-1"><Story c={c} /></div>
      </div>

      <AddIceSheet
        c={c}
        open={sheet === 'ice'}
        onClose={() => setSheet(null)}
        onConfirm={(kg, extraMins) => {
          addIce(c.id, kg)
          setSheet(null)
          setPulse((p) => p + 1)
          setToast(extraMins >= 30 ? t('toast.ice', { n: Math.round(extraMins / 60) }) : t('toast.ice.none'))
        }}
      />
      <OutcomeSheet
        c={c}
        kind={sheet === 'ice' ? null : sheet}
        onClose={() => setSheet(null)}
        onConfirm={(o) => {
          setOutcome(c.id, o)
          setSheet(null)
        }}
      />

      {toast && (
        <p role="status" className="anim-rise fixed inset-x-4 bottom-24 z-40 mx-auto max-w-sm rounded-full bg-deep px-4 py-3 text-center text-sm font-semibold text-white shadow-raised">
          {toast}
        </p>
      )}
    </div>
  )
}