import { prisma } from "../db";
import { assess } from "./engine";
import { TOPICS, type TopicId } from "./advisoryDraft";
import { evaluate, type Finding } from "./advisoryRules";

// Reads the data and hands it to the pure rules in advisoryRules.ts
export async function runDetectors(now = new Date()): Promise<Finding[]> {
  const [catches, needs] = await Promise.all([
    prisma.catchBatch.findMany({
      where: { status: "ACTIVE" },
      select: {
        kilos: true,
        caughtAt: true,
        speciesId: true,
        species: { select: { englishName: true, localNames: true, l0Min: true, l0Max: true, histamine: true } },
        iceEvents: { select: { at: true, iceKg: true }, orderBy: { at: "asc" } },
      },
    }),
    prisma.buyerNeed.findMany({
      where: {
        status: "OPEN",
        buyer: { status: "ACTIVE", verificationStatus: "APPROVED" },
        AND: [{ OR: [{ neededBy: null }, { neededBy: { gt: now } }] }],
      },
      select: { kilos: true, speciesId: true, species: { select: { englishName: true, localNames: true } } },
    }),
  ]);

  return evaluate(
    catches.map((c) => ({
      kilos: c.kilos,
      speciesId: c.speciesId,
      speciesName: c.species.englishName,
      localNames: c.species.localNames,
      risk: assess(c, c.iceEvents, c.species, now).risk,
    })),
    needs.map((n) => ({
      kilos: n.kilos,
      speciesId: n.speciesId,
      speciesName: n.species.englishName,
      localNames: n.species.localNames,
    })),
  );
}

export const labelOf = (t: TopicId) => TOPICS[t].label;