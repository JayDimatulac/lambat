import { Link } from 'react-router-dom'
import { CalendarCheck } from 'lucide-react'
import DryRack from './DryRack'
import { WaveArrow } from '../home/HomeIcons'
import { useT } from '../../lib/i18n'

/* Drying fish as one picture: the rack with its golden fish, the score, and the best day. */
export default function DryingCard({ score, bestDay }: { score: number; bestDay: string }) {
  const t = useT()
  return (
    <section className="relative flex items-center justify-between gap-4 overflow-hidden rounded-lg border border-line bg-card p-5 shadow-rest">
      {/* a warm glow behind the rack on a good drying day */}
      {score >= 4 && <span aria-hidden="true" className="pointer-events-none absolute -right-6 -top-6 size-44 rounded-full bg-[#f5b83d]/25 blur-2xl [:root[data-theme=night]_&]:opacity-40" />}
      <div className="relative min-w-0 space-y-2.5">
        <h2 className="text-xl">{t('wx.dry')}</h2>
        <p className="flex items-baseline gap-2" aria-label={t('wx.dry.score', { n: score })}>
          <span className="font-display text-4xl font-light leading-none tabular-nums" style={{ fontVariationSettings: "'opsz' 144" }}>
            {score}
            <span className="text-xl text-ink-soft">/5</span>
          </span>
          <span className="text-sm font-semibold text-teal">{t('wx.dry.unit')}</span>
        </p>
        <p className="inline-flex min-h-9 items-center gap-1.5 rounded-2xl bg-seafoam px-3 py-1.5 text-sm font-semibold text-navy" aria-label={t('wx.dry.best', { day: bestDay })}>
          <CalendarCheck size={16} strokeWidth={1.8} aria-hidden="true" className="text-teal" />
          {t('wx.dry.bestday')}: {bestDay}
        </p>
        <Link to="/value-added" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-teal hover:underline">
          {t('wx.dry.cta')}
          <WaveArrow size={20} />
        </Link>
      </div>
      <div className="relative shrink-0 [&_svg]:h-auto [&_svg]:w-20 sm:[&_svg]:w-[130px]">
        <DryRack score={score} size="md" />
      </div>
    </section>
  )
}