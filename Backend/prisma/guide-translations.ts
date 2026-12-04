import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import type { Prisma } from "@prisma/client";
import { prisma } from "../src/db";

// Filipino text for the Process Guides (equipment, ingredients, preparation, safety, description).
//
//   npx ts-node prisma/guide-translations.ts export   writes prisma/guide-translations.json (English + a Filipino slot for every guide)
//   npx ts-node prisma/guide-translations.ts import   reads that file and saves the Filipino text
//
// Each Filipino list needs the same number of items as the English one, in the same order. Lists that do not match
// (or still have empty items) are skipped and reported, so the app keeps showing English for them.
const FILE = path.join(__dirname, "guide-translations.json");
const LISTS = ["equipment", "ingredients", "preparation", "safety"] as const;
type Lists = Record<(typeof LISTS)[number], string[]>;
type Entry = { species: string; product: string; en: Lists & { description: string; steps: string[] }; fil: Partial<Lists> & { description?: string; steps?: string[] } };
type StepRow = { en: string; fil?: string };

async function exportGuides() {
  const rows = await prisma.processingGuide.findMany({ include: { species: true }, orderBy: [{ product: "asc" }] });
  const out: Entry[] = rows.map((r) => {
    const saved = ((r.translations as { fil?: Entry["fil"] } | null)?.fil ?? {}) as Entry["fil"];
    const fil: Entry["fil"] = { description: saved.description ?? "" };
    for (const k of LISTS) fil[k] = saved[k] ?? r[k].map(() => "");
    const steps = (Array.isArray(r.steps) ? r.steps : []) as StepRow[];
    fil.steps = steps.map((x) => x.fil ?? "");
    return {
      species: r.species.englishName,
      product: r.product,
      en: { description: r.description, equipment: r.equipment, ingredients: r.ingredients, preparation: r.preparation, safety: r.safety, steps: steps.map((x) => x.en) },
      fil,
    };
  });
  fs.writeFileSync(FILE, JSON.stringify(out, null, 2) + "\n", "utf8");
  console.log(`Wrote ${out.length} guides to ${FILE}. Fill in the "fil" parts, then run: import`);
}

async function importGuides() {
  const entries = JSON.parse(fs.readFileSync(FILE, "utf8")) as Entry[];
  for (const e of entries) {
    const row = await prisma.processingGuide.findFirst({ where: { product: e.product, species: { englishName: e.species } } });
    if (!row) { console.error(`SKIP ${e.species} / ${e.product}: no such guide`); continue; }
    const fil: Record<string, unknown> = {};
    if (e.fil.description?.trim()) fil.description = e.fil.description.trim();
    for (const k of LISTS) {
      const v = e.fil[k];
      const want = row[k].length;
      if (want === 0) continue;
      if (!v || v.length !== want || v.some((x) => !x.trim())) { console.warn(`  ${e.species} / ${e.product}: ${k} not saved (needs ${want} filled items)`); continue; }
      fil[k] = v.map((x) => x.trim());
    }
    // the steps keep their English and gain a "fil" each
    const stepsNow = (Array.isArray(row.steps) ? row.steps : []) as StepRow[];
    const filSteps = e.fil.steps;
    let newSteps: Prisma.InputJsonValue | undefined;
    if (stepsNow.length > 0) {
      if (filSteps && filSteps.length === stepsNow.length && filSteps.every((x) => x.trim())) newSteps = stepsNow.map((x, i) => ({ en: x.en, fil: filSteps[i].trim() }));
      else console.warn(`  ${e.species} / ${e.product}: steps not saved (needs ${stepsNow.length} filled items)`);
    }
    await prisma.processingGuide.update({
      where: { id: row.id },
      data: { translations: { fil } as Prisma.InputJsonValue, ...(newSteps ? { steps: newSteps } : {}) },
    });
        console.log(`OK   ${e.species} / ${e.product}: ${[...Object.keys(fil), ...(newSteps ? ["steps"] : [])].join(", ") || "nothing yet"}`);
  }
}

const mode = process.argv[2];
(mode === "export" ? exportGuides() : mode === "import" ? importGuides() : Promise.reject(new Error("Use: export | import")))
  .catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());