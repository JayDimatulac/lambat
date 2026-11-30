import "dotenv/config";
import bcrypt from "bcrypt";
import { prisma } from "../src/db";
import type { CatchStatus } from "@prisma/client";

// Demo data for the defense. Run it right before you present: the catches are dated "hours ago" from the moment you run it.
//   npx ts-node prisma\seed-demo.ts "a-demo-password"
// Needs a Super Admin account (it writes one live advisory as the Super Admin) and the species list (prisma\seed.ts).
// Remove it again with: npx ts-node prisma\cleanup-test-data.ts --include-demo --yes

const HOUR = 3_600_000;
const ago = (h: number) => new Date(Date.now() - h * HOUR);
const inDays = (d: number) => new Date(Date.now() + d * 24 * HOUR);

async function main() {
  const password = process.argv[2];
  if (!password || password.length < 8) {
    console.error('Usage: npx ts-node prisma\\seed-demo.ts "a-demo-password" (at least 8 characters)');
    process.exit(1);
  }
  if ((await prisma.user.count({ where: { mobile: { startsWith: "0918100" } } })) > 0) {
    console.error("Demo accounts already exist. Remove them first: npx ts-node prisma\\cleanup-test-data.ts --include-demo --yes");
    process.exit(1);
  }

  const species = await prisma.species.findMany();
  const sp = (code: string) => {
    const s = species.find((x) => x.code === code);
    if (!s) throw new Error(`Species "${code}" is missing. Run: npx ts-node prisma\\seed.ts`);
    return s.id;
  };
  const passwordHash = await bcrypt.hash(password, 10);
  const now = new Date();

  // ----- fisherfolk -----
  const fisher = await prisma.user.create({
    data: {
      role: "FISHERFOLK", status: "ACTIVE", verificationStatus: "APPROVED", verifiedAt: now,
      name: "Mang Ramon", mobile: "09181000001", barangay: "Calan", passwordHash,
      boatOrGear: "motor, net", fishingArea: "near",
      profile: { fisher: { boat: "motor", gear: ["net"], ground: "near", landing: "Balayan" } },
    },
  });
  // waiting for the admin: shows the fisherfolk review in the Applications queue
  await prisma.user.create({
    data: {
      role: "FISHERFOLK", status: "ACTIVE", verificationStatus: "PENDING",
      name: "Kuya Dodong", mobile: "09181000006", barangay: "Gumamela", passwordHash,
      boatOrGear: "paddle, hook-and-line", fishingArea: "near",
      profile: {
        fisher: { boat: "paddle", gear: ["hook-and-line"], ground: "near", landing: "Calatagan" },
        verification: { proofType: "FISHR_REGISTRATION", proofRef: "FR-2026-0412", submittedAt: now.toISOString() },
      },
    },
  });

  // ----- buyers -----
  const buyerOk = await prisma.user.create({
    data: {
      role: "BUYER", status: "ACTIVE", verificationStatus: "APPROVED", verifiedAt: now,
      name: "Tonyo Reyes", mobile: "09181000002", barangay: "Poblacion", passwordHash,
      businessName: "Mang Tonyo's Fish Stall", buyerType: "market",
      profile: { buyer: { address: "Balayan Public Market", kind: "vendor", requirements: { proof: "stall", number: "BAL-STALL-117", issuer: "Balayan Municipal Market Office", validUntil: "2027-12-31" } } },
    },
  });
  const buyerBiz = await prisma.user.create({
    data: {
      role: "BUYER", status: "ACTIVE", verificationStatus: "APPROVED", verifiedAt: now,
      name: "Nena Alvarez", mobile: "09181000005", barangay: "Calan", passwordHash,
      businessName: "Nena's Grill and Seafood", buyerType: "restaurant",
      profile: { buyer: { address: "National Highway, Balayan", kind: "restaurant", requirements: { proof: "permit", number: "BP-2026-00918", issuer: "Balayan Mayor's Office (BPLO)", validUntil: "2027-12-31", regNo: "DTI-1234567" } } },
    },
  });
  // documents sent, waiting for the admin: can be approved in the demo
  await prisma.user.create({
    data: {
      role: "BUYER", status: "PENDING", verificationStatus: "PENDING",
      name: "Berto Magsino", mobile: "09181000003", barangay: "Poblacion", passwordHash,
      businessName: "Berto's Fish Stall", buyerType: "market",
      profile: { buyer: { address: "Balayan Public Market", kind: "vendor", requirements: { proof: "clearance", number: "BC-2026-221", issuer: "Barangay Poblacion" } } },
    },
  });
  // asked to fix something: shows the correction flow
  await prisma.user.create({
    data: {
      role: "BUYER", status: "PENDING", verificationStatus: "NEEDS_CORRECTION",
      name: "Liza Mercado", mobile: "09181000007", barangay: "Calatagan", passwordHash,
      businessName: "Liza's Dried Fish", buyerType: "smokehouse",
      statusNote: "Please write which barangay issued the sanitary permit.",
      profile: { buyer: { address: "Calatagan Pier", kind: "home", requirements: { proof: "sanitary", number: "SP-2026-044" } } },
    },
  });
  await prisma.user.create({
    data: {
      role: "BUYER", status: "REJECTED", verificationStatus: "REJECTED",
      name: "Noel Santos", mobile: "09181000004", barangay: "Lemery", passwordHash,
      businessName: "Noel Fish", buyerType: "trader",
      statusNote: "Hindi malinaw ang address ng negosyo. Isulat ang pangalan ng pwesto o palengke.",
      profile: { buyer: { address: "Lemery", kind: "reseller" } },
    },
  });

  // ice: [hours ago, total ice kg on the fish from then on], the first one is the catch itself
  const addCatch = (
    code: string, kilos: number, ice: [number, number][],
    closed?: { status: CatchStatus; hoursAgo: number; risk: string },
  ) =>
    prisma.catchBatch.create({
      data: {
        userId: fisher.id, speciesId: sp(code), kilos, place: "Balayan", caughtAt: ago(ice[0][0]),
        iceEvents: { create: ice.map(([h, iceKg]) => ({ at: ago(h), iceKg })) },
        ...(closed ? { status: closed.status, closedAt: ago(closed.hoursAgo), closedRisk: closed.risk } : {}),
      },
    });

  // with no ice even a fresh catch is already high risk (so three of them show "Catches at risk" in the Advisory Center)
  await addCatch("bali", 15, [[3, 0]]);
  await addCatch("roughear", 12, [[4, 0]]);
  await addCatch("shortfin", 10, [[5, 0]]);
  // iced well: still marketable (these three show "Fish available")
  await addCatch("bullet", 9, [[9, 2]]);
  await addCatch("islandMackerel", 25, [[20, 10], [8, 25]]);
  await addCatch("skipjack", 40, [[6, 40]]);
  // finished catches, for the reports
  await addCatch("yellowfin", 8, [[72, 20]], { status: "SOLD", hoursAgo: 70, risk: "low" });
  await addCatch("moonfish", 6, [[30, 0]], { status: "REDISTRIBUTED", hoursAgo: 28, risk: "moderate" });
  await addCatch("bigeye", 4, [[50, 0]], { status: "DISCARDED", hoursAgo: 48, risk: "high" });

  // buyer requests: the bali one is matched by Mang Ramon's catch; the other two are not (shows "Buyers are looking")
  await prisma.buyerNeed.createMany({
    data: [
      { buyerId: buyerOk.id, speciesId: sp("bali"), kilos: 20, pricePerKg: 90, barangay: "Poblacion", note: "Pick-up at the market", neededBy: inDays(3) },
      { buyerId: buyerBiz.id, speciesId: sp("yellowfin"), kilos: 15, pricePerKg: 320, barangay: "Calan", note: "For the grill", neededBy: inDays(2) },
      { buyerId: buyerBiz.id, speciesId: sp("bigeye"), kilos: 10, pricePerKg: 180, barangay: "Calan", neededBy: inDays(2) },
    ],
  });

  // one live advisory, written and published by the Super Admin, so the notification bell is not empty
  const boss = await prisma.user.findFirst({ where: { role: "SUPER_ADMIN" }, select: { id: true } });
  if (boss) {
    const adv = await prisma.advisory.create({
      data: {
        title: "Check the weather before you go out",
        body: "Check the weather forecast and the official PAGASA and Philippine Coast Guard advisories before fishing or traveling by sea. The forecast in LAMBAT is for planning only and is not an official warning.",
        titleFil: "Tingnan ang panahon bago pumalaot",
        bodyFil: "Tingnan ang taya ng panahon at ang opisyal na abiso ng PAGASA at ng Philippine Coast Guard bago mangisda o maglakbay sa dagat. Panlaan lamang ang taya sa LAMBAT at hindi ito opisyal na babala.",
        severity: "INFO", audience: null, status: "PUBLISHED", publishedAt: now, reviewedById: boss.id, reviewedAt: now,
        source: "MANUAL", createdById: boss.id,
      },
    });
    await prisma.notification.createMany({
      data: [fisher.id, buyerOk.id, buyerBiz.id].map((userId) => ({ userId, type: "ADVISORY" as const, title: adv.title, body: adv.body, advisoryId: adv.id })),
    });
  } else {
    console.warn("No Super Admin found, so the demo advisory was skipped.");
  }

  console.log("Demo accounts ready. All of them use the password you gave:");
  console.table([
    { who: "Fisherfolk, approved (Mang Ramon)", mobile: "09181000001" },
    { who: "Fisherfolk, waiting for approval (Kuya Dodong)", mobile: "09181000006" },
    { who: "Buyer, approved, market vendor (Tonyo)", mobile: "09181000002" },
    { who: "Buyer, approved, restaurant (Nena)", mobile: "09181000005" },
    { who: "Buyer, waiting, documents sent (Berto)", mobile: "09181000003" },
    { who: "Buyer, asked to fix something (Liza)", mobile: "09181000007" },
    { who: "Buyer, not approved (Noel)", mobile: "09181000004" },
  ]);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());