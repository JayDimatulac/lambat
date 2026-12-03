import { Info } from 'lucide-react'
import { useT, type Key } from '../../lib/i18n'
import { WavesIcon } from './WxIcons'

// Sea state from the wave height (metres)
type Sea = 'calm' | 'moderate' | 'rough'
const seaOf = (wave: number): Sea => (wave < 0.6 ? 'calm' : wave < 1.5 ? 'moderate' : 'rough')
const SEA: Record<Sea, { word: Key; why: Key; badge: string }> = {
  calm: { word: 'wx.sea.calm', why: 'wx.sea.why.calm', badge: 'bg-risk-low-bg text-risk-low' },
  moderate: { word: 'wx.sea.moderate', why: 'wx.sea.why.moderate', badge: 'bg-risk-moderate-bg text-risk-moderate' },
  rough: { word: 'wx.sea.rough', why: 'wx.sea.why.rough', badge: 'bg-risk-critical-bg text-risk-critical' },
}
const MAX = 3 // metres at the end of the gauge

/* The sea as one picture: a gauge from calm to rough with a little buoy riding at today's wave height. */
export default function SeaGauge({ wave }: { wave: number }) {
  const t = useT()
  const sea = SEA[seaOf(wave)]
  const pct = Math.min(Math.max(wave / MAX, 0), 1) * 100

  return (
    <section className="relative overflow-hidden rounded-lg border border-line bg-card p-5 shadow-rest">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xl">
          <WavesIcon size={26} />
          {t('wx.sea')}
        </h2>
        <details className="group relative">
          <summary className="grid size-11 cursor-pointer list-none place-items-center rounded-full text-ink-soft hover:bg-seafoam/60" aria-label={t('wx.sea.info')}>
            <Info size={20} strokeWidth={1.8} aria-hidden="true" />
          </summary>
          <p className="absolute right-0 top-11 z-20 w-60 rounded-2xl border border-line bg-card p-3 text-sm leading-snug text-ink-soft shadow-raised">{t(sea.why)}</p>
        </details>
      </div>

      <div className="mt-2 flex items-end justify-between gap-3">
        <p className="font-display text-5xl font-light leading-none tabular-nums" style={{ fontVariationSettings: "'opsz' 144" }}>
          {wave}
          <span className="ml-1 font-sans text-xl font-medium text-ink-soft">m</span>
        </p>
        <p className={`inline-flex items-center rounded-full px-3.5 py-1 text-sm font-bold ${sea.badge}`}>{t(sea.word)}</p>
      </div>

      {/* calm, moderate, rough, drawn to scale (0 to 3 m) with the buoy at the wave height */}
      <div className="relative mt-5 pb-1">
        <div className="flex h-3 overflow-hidden rounded-full" aria-hidden="true">
          <span className="bg-risk-low-line/70" style={{ width: `${(0.6 / MAX) * 100}%` }} />
          <span className="bg-risk-moderate-line/75" style={{ width: `${(0.9 / MAX) * 100}%` }} />
          <span className="flex-1 bg-risk-critical-line/75" />
        </div>
        <span className="absolute -top-2.5 -translate-x-1/2" style={{ left: `${pct}%` }} aria-hidden="true">
          <span className="wx-bob block">
            <svg viewBox="0 0 24 34" width="22" height="31" className="drop-shadow-[0_3px_4px_rgba(10,47,60,0.35)]">
              <path d="M12 2V12" stroke="var(--color-deep)" strokeWidth="2" strokeLinecap="round" />
              <path d="M12 2L21 5.5L12 9Z" style={{ fill: 'var(--color-coral)' }} />
              <ellipse cx="12" cy="22" rx="9" ry="10" fill="#ffffff" stroke="var(--color-deep)" strokeWidth="2" />
              <path d="M3.5 22Q12 26 20.5 22" fill="none" stroke="var(--color-deep)" strokeWidth="2" />
            </svg>
          </span>
        </span>
        <div className="mt-2 flex justify-between text-[11px] font-semibold text-ink-soft" aria-hidden="true">
          <span>0</span>
          <span>1.5</span>
          <span>3 m</span>
        </div>
      </div>
    </section>
  )
}