import PierIcon from './PierGlyph'
import { MAX_KM, type Match } from '../../lib/buyers'

// The pantalan radar. You are at the pier in the middle. A beam sweeps like the parola's light.
// The nearer a dot, the nearer the buyer. A filled dot can be reached in time, a dashed one cannot.
const R = 128
const C = 150
const radius = (km: number) => R * Math.sqrt(km / MAX_KM)
const at = (km: number, bearing: number): [number, number] => {
  const a = (bearing * Math.PI) / 180
  return [C + radius(km) * Math.sin(a), C - radius(km) * Math.cos(a)]
}

type Props = { matches: Match[]; selectedId: string | null; onSelect: (id: string) => void; accent: string; label: (m: Match) => string }

export default function Radar({ matches, selectedId, onSelect, accent, label }: Props) {
  const best = matches.find((m) => m.reachable)?.party.id
  return (
    <svg viewBox="0 0 300 300" className="mx-auto block w-full max-w-[440px]">
      {/* the same language as the live radar (cream lines over your sea scene), with its own touches: a frosted disc, a pier at the centre, a lamp sweep */}
      <circle cx={C} cy={C} r={R + 12} fill="#05171e" fillOpacity="0.22" />
      <circle cx={C} cy={C} r={R + 12} fill="none" stroke="var(--color-cream)" strokeOpacity="0.55" strokeWidth="1.6" />
      {[5, 10, 20].map((km) => (
        <g key={km}>
          <circle cx={C} cy={C} r={radius(km)} fill="none" stroke="var(--color-cream)" strokeOpacity="0.3" strokeDasharray="4 6" />
          <text x={C + 4} y={C - radius(km) + 12} fontSize="11" fill="var(--color-cream)" fillOpacity="0.75">{km} km</text>
        </g>
      ))}
      <path d={`M${C} ${C - R - 12}V${C + R + 12}M${C - R - 12} ${C}H${C + R + 12}`} stroke="var(--color-cream)" strokeOpacity="0.2" />
      <text x={C} y="14" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--color-cream)">N</text>

      <g className="anim-radar" style={{ transformOrigin: `${C}px ${C}px` }}>
        <path d={`M${C} ${C}L${C} ${C - R - 6}A${R + 6} ${R + 6} 0 0 1 ${C + (R + 6) * Math.sin(0.62)} ${C - (R + 6) * Math.cos(0.62)}Z`} fill="var(--color-cream)" fillOpacity="0.14" />
      </g>

      {matches.map((m) => {
        const [x, y] = at(m.party.km, m.party.bearing)
        const on = m.party.id === selectedId
        const r = m.reachable ? 8 + (m.score / 100) * 5 : 7
        return (
          <g key={m.party.id} role="button" tabIndex={0} aria-label={label(m)} aria-pressed={on} className="cursor-pointer outline-none" onClick={() => onSelect(m.party.id)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect(m.party.id)}>
            <circle cx={x} cy={y} r="22" fill="transparent" />
            {m.party.id === best && <circle cx={x} cy={y} r={r + 2} fill="none" stroke="#e8735a" strokeWidth="2" className="anim-ripple" style={{ transformOrigin: `${x}px ${y}px` }} />}
            {on && <circle cx={x} cy={y} r={r + 6} fill="none" stroke="var(--color-cream)" strokeWidth="2.5" />}
            <circle cx={x} cy={y} r={r} fill={m.reachable ? accent : 'var(--color-deep)'} stroke="var(--color-cream)" strokeWidth="2" strokeDasharray={m.reachable ? undefined : '3 3'} />
            {on && (
              <text x={x > 215 ? x - r - 9 : x + r + 9} y={y + 4} textAnchor={x > 215 ? 'end' : 'start'} fontSize="12" fontWeight="700" fill="var(--color-cream)" stroke="#05171e" strokeWidth="3.5" paintOrder="stroke">
                {m.price !== undefined ? `₱${m.price}` : m.party.name.split(' ')[0]}
              </text>
            )}
          </g>
        )
      })}

      <circle cx={C} cy={C} r="17" fill="#fbd9b8" stroke="#0a2f3c" strokeWidth="2" />
      <g transform={`translate(${C - 12} ${C - 12})`} style={{ color: '#0a2f3c' }}><PierIcon /></g>
    </svg>
  )
}