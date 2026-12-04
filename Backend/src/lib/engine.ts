import { PLACEHOLDER, iceLevel, lifeAt, relativeRate, riskFor, type IceLevel, type RiskLevel } from "../config/shelfLife";

// iceLevel, relativeRate and riskFor now live in config/shelfLife.ts; re-exported so other files keep importing them from here
export { iceLevel, relativeRate, riskFor };

export type Risk = RiskLevel;

export type Assessment = {
  risk: Risk | null;
  iceLevel: IceLevel | null;
  hoursElapsed: number;
  leftMinHours: number | null;
  leftMaxHours: number | null;
  hoursMin: number | null;
  hoursMax: number | null;
  minsMin: number | null;
  minsMax: number | null;
  sellBy: string | null; // earliest safe time: now + the cautious end of the range
  reason: string | null;
  placeholder: boolean;
};

const HOUR = 3_600_000;

// "Kept on ice from landing": the first event is the catch itself, so it must have ice on it.
// Ice added later does not count. The app (frontend/src/lib/pathways.ts) uses the same rule.
export function iceFromLanding(events: { at: Date; iceKg: number }[]): boolean {
  if (events.length === 0) return false;
  const first = events.reduce((a, b) => (a.at.getTime() <= b.at.getTime() ? a : b));
  return first.iceKg > 0;
}
const round1 = (n: number) => Math.round(n * 10) / 10;

export function assess(
  c: { caughtAt: Date; kilos: number },
  events: { at: Date; iceKg: number }[],
  species: { l0Min: number | null; l0Max: number | null; histamine: boolean },
  now: Date = new Date()
): Assessment {
  const nowMs = now.getTime();
  const hoursElapsed = round1(Math.max(0, (nowMs - c.caughtAt.getTime()) / HOUR));

  if (species.l0Min === null || species.l0Max === null) {
    return {
      risk: null,
      iceLevel: null,
      hoursElapsed,
      leftMinHours: null,
      leftMaxHours: null,
      hoursMin: null,
      hoursMax: null,
      minsMin: null,
      minsMax: null,
      sellBy: null,
      reason: "No shelf-life data for this species yet",
      placeholder: PLACEHOLDER,
    };
  }
  const { l0Min, l0Max, histamine } = species;

  // shelf life with this much ice on the fish
  const shelf = { l0Min, l0Max, histamine };
  const lifeWith = (iceKg: number) => lifeAt(shelf, c.kilos, iceKg);

  // the first event is the catch itself, every later one is ice added
  const timeline = events.length
    ? [...events].sort((a, b) => a.at.getTime() - b.at.getTime())
    : [{ at: c.caughtAt, iceKg: 0 }];

  // each stretch of time with the same ice uses up a share of the shelf life
  let usedMin = 0;
  let usedMax = 0;
  timeline.forEach((ev, i) => {
    const from = ev.at.getTime();
    const to = Math.min(nowMs, timeline[i + 1]?.at.getTime() ?? nowMs);
    if (to <= from) return;
    const life = lifeWith(ev.iceKg);
    usedMin += (to - from) / HOUR / life.min;
    usedMax += (to - from) / HOUR / life.max;
  });

  // what is left lasts according to the ice on the fish right now
  const last = timeline[timeline.length - 1];
  const life = lifeWith(last.iceKg);
  const leftMin = Math.max(0, (1 - usedMin) * life.min);
  const leftMax = Math.max(0, (1 - usedMax) * life.max);
  const hoursMin = Math.floor(leftMin + 0.1);

  return {
    risk: riskFor(leftMin),
    iceLevel: iceLevel(last.iceKg, c.kilos),
    hoursElapsed,
    leftMinHours: round1(leftMin),
    leftMaxHours: round1(leftMax),
    hoursMin,
    hoursMax: Math.max(hoursMin, Math.ceil(leftMax - 0.1)),
    minsMin: Math.floor(leftMin * 60),
    minsMax: Math.floor(leftMax * 60),
    sellBy: new Date(nowMs + leftMin * HOUR).toISOString(),
    reason: null,
    placeholder: PLACEHOLDER,
  };
}