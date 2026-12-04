import type { ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Catch } from '../../data/mock'
import { useT } from '../../lib/i18n'
import { useSettings } from '../../lib/settings'
import RiskBadge from '../ui/RiskBadge'

// Finds the pictures anywhere under src/, so it works from src/bg/ or src/assets/bg/.
// If one is missing, the gradient below shows instead of breaking the build.
const pictures = import.meta.glob('../../**/value-added-*.webp', { eager: true, import: 'default' }) as Record<string, string>
const pick = (name: string) => Object.entries(pictures).find(([path]) => path.endsWith(`/${name}`))?.[1]
const dayImg = pick('value-added-day.webp')
const nightImg = pick('value-added-night.webp')

// Phone (under 768px): the picture is a banner with the title on it, and the catch picker
// is a solid card that overlaps the bottom of the banner. A wide picture cropped into a tall
// box shows only a thin slice, so the picture never has to fill the picker.
// Tablet and desktop (768px and up): one wide picture, title on the left, glass picker on the right.
export function ValueHero({ c, children }: { c: Catch | null; children?: ReactNode }) {
  const t = useT()
  const { theme } = useSettings()
  const night = theme === 'night'

  const image = night ? nightImg : dayImg
  const fallback = night
    ? 'linear-gradient(135deg, #0a2f3c 0%, #0d525e 55%, #05171e 100%)'
    : 'linear-gradient(135deg, #8fd3e3 0%, #d6eff1 55%, #3a9bab 100%)'

  // Whole class strings on purpose, so Tailwind can see them.
  // On a phone the title sits on a darkened picture in both themes, so it is always white there.
  const ink = night ? 'text-white' : 'text-white md:text-deep'
  const sub = night ? 'text-white/90' : 'text-white/90 md:text-deep/90'
  const shade = night
    ? 'bg-linear-to-b from-deep/65 via-deep/45 to-deep/25 md:bg-linear-to-r md:from-deep/60 md:via-deep/15 md:to-transparent'
    : 'bg-linear-to-b from-deep/65 via-deep/45 to-deep/25 md:bg-linear-to-r md:from-white/55 md:via-white/10 md:to-transparent'
  const panel = night
    ? 'border-white/20 bg-deep/90 text-white md:bg-deep/70 md:border-white/30'
    : 'border-line bg-card text-deep md:border-white/60 md:bg-white/75'

  return (
    <header className={`relative isolate overflow-hidden rounded-xl md:grid md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-6 md:px-8 md:py-7 lg:py-9 ${night ? 'bg-deep' : 'bg-card'} md:bg-transparent`}>
      {/* On a phone this block is the banner. From 768px it stops being the container, so the picture fills the whole header. */}
      <div className={`relative px-5 pt-6 sm:px-8 sm:pt-7 md:static md:p-0 ${c ? 'min-h-52 pb-20 sm:min-h-60 sm:pb-24 md:min-h-0 md:pb-0' : 'pb-6 sm:pb-7'} ${ink}`}>
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-cover bg-[position:60%_55%] md:bg-[position:50%_65%]"
          style={{ backgroundImage: image ? `url(${image}), ${fallback}` : fallback }}
        />
        <div aria-hidden="true" className={`absolute inset-0 -z-10 ${shade}`} />
        <h1 className="max-w-xl text-balance font-display text-2xl font-semibold leading-tight min-[400px]:text-3xl sm:text-4xl lg:text-5xl">{t('va.h.title')}</h1>
        <p className={`mt-2 max-w-xl text-sm leading-snug sm:text-base ${sub}`}>{t('va.h.sub')}</p>
      </div>

      {c && (
        <div className={`relative z-0 mx-3 -mt-9 mb-3 space-y-2.5 rounded-xl border p-3.5 shadow-raised sm:mx-5 sm:-mt-10 sm:mb-5 sm:p-4 md:m-0 md:w-80 md:shadow-none md:backdrop-blur-sm lg:w-96 ${panel}`}>
          <p className="text-xs font-semibold opacity-85">{t('va.selected')}</p>
          {children}
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <RiskBadge level={c.risk} />
            <Link className="flex min-h-10 items-center gap-1.5 text-sm font-semibold underline" to={`/catches/${c.id}`}>
              {t('va.viewcatch')} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}
