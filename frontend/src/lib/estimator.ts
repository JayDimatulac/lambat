import { AMBIENT_C, ICE_LEVELS, ICE_RATIO, iceLevel, lifeAt, relativeRate, type IceLevel } from './shelfLife.generated'

// Shelf life comes from your Species table (hours at 0°C). A temperature formula stretches or
// shortens it. We have no thermometer, so the amount of ice stands in for the temperature.
//
// The numbers and rules (ice temperatures, formula, margins, risk thresholds, kg per sack) are NOT edited here.
// They live in Backend/src/config/shelfLife.ts and are copied into ./shelfLife.generated.ts by
//   node scripts/sync-shelf-life.mjs
// so the backend and the app always use the same ones.
export { AMBIENT_C, ICE_KG, ICE_LEVELS, ICE_TEMP_C, iceLevel, relativeRate, riskFor } from './shelfLife.generated'
export type { IceLevel, IceUnit } from './shelfLife.generated'

const HOUR = 3_600_000

// Everything we need to work out the time left, now or after more ice is added.
// events[0] is the catch itself. Every later event is ice added. iceKg is the total ice on the fish from that moment.
export type IceEvent = { at: number; iceKg: number }
export type Model = { l0Min: number; l0Max: number; histamine: boolean; kg: number; events: IceEvent[] }

// Fish "use up" their shelf life. Each stretch of time with the same ice uses up a share of it,
// and what is left lasts according to the ice on the fish right now.
export function remaining(m: Model, now: number) {
  let usedMin = 0
  let usedMax = 0
  m.events.forEach((ev, i) => {
    const to = Math.min(now, m.events[i + 1]?.at ?? now)
    if (to <= ev.at) return
    const life = lifeAt(m, m.kg, ev.iceKg)
    usedMin += (to - ev.at) / HOUR / life.min
    usedMax += (to - ev.at) / HOUR / life.max
  })
  const iceKg = m.events[m.events.length - 1].iceKg
  const life = lifeAt(m, m.kg, iceKg)
  return {
    leftMin: Math.max(0, (1 - usedMin) * life.min),
    leftMax: Math.max(0, (1 - usedMax) * life.max),
    level: iceLevel(iceKg, m.kg),
  }
}

// Hours the fish keeps at room temperature with no ice (used for the "why" text)
export const hoursAtAmbient = (l0Min: number) => l0Min / relativeRate(AMBIENT_C)

// How many more kilos of ice reach the next ice level, or null if it is already at the top
export function iceToNextLevel(iceKg: number, fishKg: number): { next: IceLevel; kg: number } | null {
  const fish = Math.max(fishKg, 1)
  const steps: [IceLevel, number][] = [['low', 0], ['fair', ICE_RATIO.fair], ['good', ICE_RATIO.good], ['plenty', ICE_RATIO.plenty]]
  const cur = iceLevel(iceKg, fishKg)
  const step = steps.find(([lvl]) => ICE_LEVELS.indexOf(lvl) > ICE_LEVELS.indexOf(cur))
  if (!step) return null
  return { next: step[0], kg: Math.max(1, Math.ceil(step[1] * fish - iceKg)) }
}