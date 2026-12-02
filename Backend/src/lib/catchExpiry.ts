import { iceLevel, relativeRate } from "./engine";
import { ICE_TEMP_C, MARGIN_LOW } from "../config/shelfLife";

type Ev = { at: Date; iceKg: number };
type Sp = { l0Min: number | null; l0Max: number | null; histamine: boolean };
type CatchLike = { caughtAt: Date; kilos: number };

export type Expiry = {
  /** The instant the estimated window ends. null when the species has no shelf-life data yet. */
  expiresAt: Date | null;
  /** True once the countdown shows "time's up" (under a minute left), the same rule the buoy uses. */
  reached: boolean;
};

const HOUR = 3_600_000;

// The buoy counts down to assess().sellBy, which is "now + hours left". That value moves with the clock
// and is clamped to "now" once the window is over, so it cannot be used to recognise one event twice.
//
// This walks the same engine rules (same ice levels, same temperatures, same cautious margin) through the
// ice history and returns the FIXED instant at which the cautious end of the shelf life is used up:
//   - same inputs always give the same instant, so repeated or overlapping jobs agree on it
//   - ice added BEFORE that instant moves it later (the estimate changed)
//   - ice added AFTER it changes nothing (the window already ended), so it cannot cause a second alert
// Until the window ends, expiresAt matches the buoy's sellBy.
export function expiryOf(c: CatchLike, events: Ev[], species: Sp, now: Date = new Date()): Expiry {
  if (species.l0Min === null || species.l0Max === null) return { expiresAt: null, reached: false };
  const l0Min = species.l0Min;

  const timeline = events.length
    ? [...events].sort((a, b) => a.at.getTime() - b.at.getTime())
    : [{ at: c.caughtAt, iceKg: 0 }];

  let used = 0; // share of the shelf life already used
  for (let i = 0; i < timeline.length; i++) {
    const ev = timeline[i];
    const rate = relativeRate(ICE_TEMP_C[iceLevel(ev.iceKg, c.kilos)]);
    const life = (l0Min / rate) * MARGIN_LOW; // hours of shelf life at this ice level
    const endsAt = ev.at.getTime() + (1 - used) * life * HOUR;
    const nextAt = timeline[i + 1]?.at.getTime();
    if (nextAt === undefined || endsAt <= nextAt) {
      // whole seconds: a stable value to build keys from
      const expiresAt = new Date(Math.round(endsAt / 1000) * 1000);
      return { expiresAt, reached: expiresAt.getTime() - now.getTime() < 60_000 };
    }
    used += (nextAt - ev.at.getTime()) / HOUR / life;
  }
  return { expiresAt: null, reached: false }; // not reachable: the last event always ends the loop
}
