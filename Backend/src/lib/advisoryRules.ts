import { type Facts, type TopicId } from "./advisoryDraft";

// With fewer than this many catches, a count could point at one person's catch, so no advisory is suggested.
export const MIN_CATCHES = 3;
export const MIN_NEEDS = 2;

export type CatchInput = { kilos: number; speciesId: string; speciesName: string; localNames: string[]; risk: string | null };
export type NeedInput = { kilos: number | null; speciesId: string; speciesName: string; localNames: string[] };
export type Finding = { topic: TopicId; found: boolean; facts: Facts; message: string };

const round = (n: number) => Math.round(n);

// the 3 species with the most kilos, as "Bali, Galunggong, Tamban"
function top(items: { name: string; kg: number }[]): string {
  const by = new Map<string, number>();
  for (const i of items) by.set(i.name, (by.get(i.name) ?? 0) + i.kg);
  return [...by.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n]) => n).join(", ");
}

// Pure rules (no database) so they are easy to test.
export function evaluate(catches: CatchInput[], needs: NeedInput[]): Finding[] {
  const out: Finding[] = [];

  // 1. catches at high or critical risk
  const atRisk = catches.filter((c) => c.risk === "high" || c.risk === "critical");
  out.push({
    topic: "CATCH_RISK",
    found: atRisk.length >= MIN_CATCHES,
    facts: { atRisk: atRisk.length, active: catches.length, kg: round(atRisk.reduce((s, c) => s + c.kilos, 0)) },
    message:
      atRisk.length >= MIN_CATCHES
        ? `${atRisk.length} of ${catches.length} active catches are at high or critical risk.`
        : `Only ${atRisk.length} active catch(es) are at high or critical risk. At least ${MIN_CATCHES} are needed.`,
  });

  // 2. open buyer requests that no active catch matches (same species or a shared local name)
  const have = new Set(catches.flatMap((c) => [c.speciesId, ...c.localNames.map((l) => l.toLowerCase())]));
  const unmet = needs.filter((n) => !have.has(n.speciesId) && !n.localNames.some((l) => have.has(l.toLowerCase())));
  out.push({
    topic: "MARKET_OPPORTUNITY",
    found: unmet.length >= MIN_NEEDS,
    facts: {
      needs: unmet.length,
      kilos: round(unmet.reduce((s, n) => s + (n.kilos ?? 0), 0)),
      species: top(unmet.map((n) => ({ name: n.speciesName, kg: n.kilos ?? 0 }))),
    },
    message:
      unmet.length >= MIN_NEEDS
        ? `${unmet.length} open buyer requests have no matching active catch.`
        : `Only ${unmet.length} open buyer request(s) have no matching catch. At least ${MIN_NEEDS} are needed.`,
  });

  // 3. catches that are still marketable (low or moderate risk)
  const sellable = catches.filter((c) => c.risk === "low" || c.risk === "moderate");
  out.push({
    topic: "AVAILABLE_SUPPLY",
    found: sellable.length >= MIN_CATCHES,
    facts: {
      catches: sellable.length,
      kg: round(sellable.reduce((s, c) => s + c.kilos, 0)),
      species: top(sellable.map((c) => ({ name: c.speciesName, kg: c.kilos }))),
    },
    message:
      sellable.length >= MIN_CATCHES
        ? `${sellable.length} marketable catches are registered.`
        : `Only ${sellable.length} marketable catch(es) are registered. At least ${MIN_CATCHES} are needed.`,
  });

  return out;
}