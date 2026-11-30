import "dotenv/config";
import { prisma } from "../src/db";
import type { AdvisoryStatus, Prisma, Role } from "@prisma/client";

// Removes test data. NOTHING is deleted unless you add --yes. Admins and Super Admins are never touched.
//
//   npx ts-node prisma\cleanup-test-data.ts                      dry run: shows what would go
//   npx ts-node prisma\cleanup-test-data.ts --yes                delete it
//
// Options (combine as needed):
//   --include-demo            also remove the demo accounts from seed-demo.ts (mobile 0918100...)
//   --mobiles=0927...,0928... also remove these accounts (for example buyers you registered while testing)
//   --drafts                  also remove advisory drafts, ones waiting for review, and ones that were sent back
//   --stale=48                list ACTIVE catches older than 48 hours (they all look "at risk")
//   --delete-stale            with --stale and --yes: delete those catches too

const has = (flag: string) => process.argv.includes(flag);
const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);

// test advisories the regression script and the manual tests created
const TEST_TITLES = ["Regression test advisory", "Test advisory", "Red tide warning"];

// the live advisory that seed-demo.ts writes (removed together with the demo accounts)
const DEMO_ADVISORY = "Check the weather before you go out";

// removes the catches that match, plus the offers and orders hanging on them (ice events go with the catch)
async function removeCatches(tx: Prisma.TransactionClient, where: Prisma.CatchBatchWhereInput) {
  const offers = await tx.offer.findMany({ where: { catch: where }, select: { id: true } });
  const offerIds = offers.map((o) => o.id);
  await tx.order.deleteMany({ where: { OR: [{ offerId: { in: offerIds } }, { catch: where }] } });
  await tx.offer.deleteMany({ where: { id: { in: offerIds } } });
  await tx.catchBatch.deleteMany({ where });
}

async function main() {
  const apply = has("--yes");
  const prefixes = ["0917000", ...(has("--include-demo") ? ["0918100"] : [])];
  const mobiles = (arg("mobiles") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const staleHours = Number(arg("stale") ?? 0);

  // ----- accounts -----
  const users = await prisma.user.findMany({
    where: {
      role: { notIn: ["ADMIN", "SUPER_ADMIN"] as Role[] },
      OR: [...prefixes.map((p) => ({ mobile: { startsWith: p } })), ...(mobiles.length ? [{ mobile: { in: mobiles } }] : [])],
    },
    select: { id: true, name: true, mobile: true, role: true, verificationStatus: true },
  });
  const ids = users.map((u) => u.id);
  console.log("Accounts to delete (admins and Super Admins are never touched):");
  console.table(users);
  console.log("Their catches, ice events, needs, offers, orders, notifications and review history go with them.\n");

  // ----- test pathways and advisories -----
  const pathways = await prisma.pathway.findMany({ where: { name: { startsWith: "TEST pathway" } }, select: { id: true } });
  const draftStates: AdvisoryStatus[] = ["DRAFT", "PENDING_REVIEW", "REJECTED"];
  const advisories = await prisma.advisory.findMany({
    where: {
      OR: [
        { title: { in: TEST_TITLES } },
        ...(has("--drafts") ? [{ status: { in: draftStates } }] : []),
        ...(has("--include-demo") ? [{ title: DEMO_ADVISORY }] : []),
      ],
    },
    select: { id: true, title: true, status: true, source: true },
  });
  console.log(`Test pathways: ${pathways.length}`);
  console.log(`Advisories to delete: ${advisories.length}`);
  if (advisories.length) console.table(advisories.map((a) => ({ title: a.title.slice(0, 50), status: a.status, source: a.source })));
  if (!has("--drafts")) console.log("(add --drafts to also remove drafts, ones waiting for review and ones sent back)\n");

  // ----- stale catches -----
  const staleWhere: Prisma.CatchBatchWhereInput = {
    status: "ACTIVE",
    caughtAt: { lt: new Date(Date.now() - staleHours * 3_600_000) },
  };
  if (staleHours > 0) {
    const stale = await prisma.catchBatch.findMany({
      where: staleWhere,
      select: { kilos: true, caughtAt: true, species: { select: { englishName: true } }, user: { select: { name: true, mobile: true } } },
      orderBy: { caughtAt: "asc" },
    });
    const by = new Map<string, number>();
    for (const c of stale) by.set(`${c.user.name} (${c.user.mobile})`, (by.get(`${c.user.name} (${c.user.mobile})`) ?? 0) + 1);
    console.log(`ACTIVE catches older than ${staleHours} hours: ${stale.length}`);
    console.table([...by.entries()].map(([owner, catches]) => ({ owner, catches })));
    if (!has("--delete-stale")) console.log("(add --delete-stale to delete these too)\n");
  }

  if (!apply) {
    console.log("Dry run: nothing was deleted. Add --yes to delete.");
    return;
  }

  await prisma.$transaction(
    async (tx) => {
      await removeCatches(tx, { userId: { in: ids } });
      // offers and orders that other people's catches had with these accounts
      const loose = await tx.offer.findMany({ where: { OR: [{ fisherId: { in: ids } }, { buyerId: { in: ids } }, { need: { buyerId: { in: ids } } }] }, select: { id: true } });
      const looseIds = loose.map((o) => o.id);
      await tx.order.deleteMany({ where: { OR: [{ offerId: { in: looseIds } }, { fisherId: { in: ids } }, { buyerId: { in: ids } }] } });
      await tx.offer.deleteMany({ where: { id: { in: looseIds } } });
      await tx.buyerNeed.deleteMany({ where: { buyerId: { in: ids } } });
      await tx.user.deleteMany({ where: { id: { in: ids } } });

      await tx.pathway.deleteMany({ where: { id: { in: pathways.map((p) => p.id) } } });
      await tx.advisory.deleteMany({ where: { id: { in: advisories.map((a) => a.id) } } });
      if (staleHours > 0 && has("--delete-stale")) await removeCatches(tx, staleWhere);
    },
    { timeout: 60_000 },
  );

  console.log("\nDeleted.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());