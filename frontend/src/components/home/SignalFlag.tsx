import type { Level } from '../../lib/weather'

// The signal flag a harbour would fly: green calm, yellow careful, red stay in port
export const LEVEL_COLOR: Record<Level, string> = { good: '#3db86b', caution: '#f2c230', danger: '#e5484d' }

// A small flag on a pole that flutters. Colour = how the sea is.
export default function SignalFlag({ level, size = 28 }: { level: Level; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={Math.round(size * 1.25)} viewBox="0 0 34 42" className="shrink-0">
      <path d="M7 3V40" stroke="var(--color-navy)" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <g className="anim-flutter" style={{ transformOrigin: '7px 12px', transformBox: 'view-box' }}>
        <path d="M7 5C14 2 20 8 30 5V18C20 21 14 15 7 18Z" fill={LEVEL_COLOR[level]} stroke="var(--color-navy)" strokeWidth="1.8" strokeLinejoin="round" />
      </g>
    </svg>
  )
}