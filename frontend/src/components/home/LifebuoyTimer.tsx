// A lifebuoy (salbabida) that is also a clock. Eight bands, each is 3 hours of the 24-hour tide.
// The bands go dark one by one as the time runs out. The number in the middle is the time left.
const R = 37
const WIDTH = 15
const point = (deg: number): [number, number] => {
  const a = (deg * Math.PI) / 180
  return [50 + R * Math.cos(a), 50 + R * Math.sin(a)]
}

// tone 'dark' is for dark panels (always white-on-dark); 'auto' follows the day and night theme
type Props = { leftMins: number; hoursLabel: string; size?: number; tone?: 'dark' | 'auto' }

export default function LifebuoyTimer({ leftMins, hoursLabel, size = 96, tone = 'dark' }: Props) {
  const auto = tone === 'auto'
  const lit = Math.min(8, Math.max(1, Math.ceil(leftMins / 60 / 3)))
  const hours = Math.floor(leftMins / 60)
  const value = hours >= 1 ? hours : Math.max(0, leftMins)
  const unit = hours >= 1 ? hoursLabel : 'min'

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${value} ${unit}`}>
      <svg viewBox="0 0 100 100" className="size-full" aria-hidden="true">
        {Array.from({ length: 8 }, (_, i) => {
          const [x0, y0] = point(-90 + i * 45 + 2)
          const [x1, y1] = point(-90 + i * 45 + 43)
          const on = i < lit
          return (
            <path
              key={i}
              d={`M${x0} ${y0}A${R} ${R} 0 0 1 ${x1} ${y1}`}
              fill="none"
              strokeWidth={WIDTH}
              style={{ stroke: on ? (i % 2 ? (auto ? 'var(--timer-alt)' : 'var(--color-cream)') : 'var(--color-coral)') : auto ? 'var(--color-line)' : 'rgba(255,255,255,0.14)', transition: 'stroke 0.4s' }}
            />
          )
        })}
        <circle cx="50" cy="50" r={R + WIDTH / 2} fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth="1.5" />
        <circle cx="50" cy="50" r={R - WIDTH / 2} fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth="1.5" />
      </svg>
      <div className={`absolute inset-0 grid place-content-center text-center ${auto ? 'text-navy' : 'text-white'}`}>
        <span className="font-numeral font-bold leading-none tabular-nums" style={{ fontSize: Math.round(size * 0.31) }}>{value}</span>
        <span className="mt-0.5 font-semibold leading-none" style={{ fontSize: Math.max(11, Math.round(size * 0.143)) }}>{unit}</span>
      </div>
    </div>
  )
}