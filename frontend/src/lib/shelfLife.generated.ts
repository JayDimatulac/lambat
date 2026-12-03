// GENERATED FILE. DO NOT EDIT.
// Copied from Backend/src/config/shelfLife.ts by scripts/sync-shelf-life.mjs.
// Change the numbers there, then run: node scripts/sync-shelf-life.mjs

// SINGLE SOURCE OF TRUTH for the shelf-life numbers and rules.
// The frontend gets a generated copy of this file: after any change here, run
//   node scripts/sync-shelf-life.mjs
// from the repo root. CI fails if the copy is out of date.
// Keep this file free of imports: it is copied as it is.
//
// PLACEHOLDER VALUES. Replace each one with a figure you can cite, then set PLACEHOLDER to false.
export const PLACEHOLDER = true;

export type IceLevel = "none" | "low" | "fair" | "good" | "plenty";
export const ICE_LEVELS: IceLevel[] = ["none", "low", "fair", "good", "plenty"];
export type IceUnit = "sako" | "block";
export type RiskLevel = "low" | "moderate" | "high" | "critical";

// kg of ice in one sack / one block
export const ICE_KG: Record<IceUnit, number> = { sako: 25, block: 25 };

// temperature of the fish at each ice level (ambient with no ice)
export const AMBIENT_C = 30;
export const ICE_TEMP_C: Record<IceLevel, number> = {
  none: AMBIENT_C,
  low: 18,
  fair: 10,
  good: 5,
  plenty: 2,
};

// no thermometer: the ice level comes from the weight of ice divided by the weight of fish.
// Each number is the ratio at which that level starts.
export const ICE_RATIO = { fair: 0.25, good: 0.5, plenty: 1 };

// Relative rate of spoilage at T °C compared with 0 °C on ice: exp(RATE_LN_PER_C * T).
// Source: Dalgaard and Huss (1994), tropical fish, 0 to 30 °C, as given in Huss (1995),
// FAO Fisheries Technical Paper 348, chapter 6, equation 6.d:
// https://www.fao.org/4/v7180e/V7180E0c.htm
// ln(RRS) = 0.12 * T. An average over many species, so single species will differ.
// The temperate model (1 + 0.1T)^2, equation 6.c, gives under half of this at 30 °C.
export const RATE_LN_PER_C = 0.12;

// margins on each end of the shelf-life range
export const MARGIN_LOW = 0.9;
export const MARGIN_HIGH = 1.1;

// risk by hours left (middle of the range)
export const RISK_HOURS = { critical: 2, high: 6, moderate: 14 };

export function iceLevel(iceKg: number, fishKg: number): IceLevel {
  if (iceKg <= 0) return "none";
  const ratio = iceKg / Math.max(fishKg, 1);
  if (ratio < ICE_RATIO.fair) return "low";
  if (ratio < ICE_RATIO.good) return "fair";
  if (ratio < ICE_RATIO.plenty) return "good";
  return "plenty";
}

// how many times faster the fish spoils at tempC than at 0 °C
export const relativeRate = (tempC: number) => Math.exp(RATE_LN_PER_C * tempC);

export function riskFor(midHoursLeft: number): RiskLevel {
  if (midHoursLeft <= RISK_HOURS.critical) return "critical";
  if (midHoursLeft <= RISK_HOURS.high) return "high";
  if (midHoursLeft <= RISK_HOURS.moderate) return "moderate";
  return "low";
}

type Shelf = { l0Min: number; l0Max: number; histamine: boolean };

// shelf life, in hours, at one ice level
export function lifeAtLevel(s: Shelf, level: IceLevel) {
  const rate = relativeRate(ICE_TEMP_C[level]);
  const min = (s.l0Min / rate) * MARGIN_LOW;
  // tuna and mackerel: no optimistic end, the cautious number is the number
  const max = s.histamine ? min : (s.l0Max / rate) * MARGIN_HIGH;
  return { min, max };
}

// shelf life, in hours, with this much ice on this much fish
export const lifeAt = (s: Shelf, fishKg: number, iceKg: number) => lifeAtLevel(s, iceLevel(iceKg, fishKg));