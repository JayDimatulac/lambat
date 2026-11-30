import { Router } from "express";
import { prisma } from "../db";
import { requireAuth, requireRole } from "../middleware/auth";
import { marketplaceBlock } from "../lib/access";

export const buyersRouter = Router();

// Approved buyers a fisherfolk can send offers to. Replaces the sample buyers in the app.
// Optional ?speciesId=... keeps only buyers with an open need for that fish
// (same species, or a shared local name: the three scads are all "Galunggong").
// No phone number or email is returned: contact opens up after an order is confirmed.
buyersRouter.get("/", requireAuth, requireRole("FISHERFOLK"), async (req, res) => {
  const { userId } = res.locals.auth as { userId: string };
  const me = await prisma.user.findUnique({
    where: { id: userId },
    select: { status: true, verificationStatus: true, barangay: true },
  });
  const block = marketplaceBlock(me);
  if (block || !me) {
    res.status(403).json(block);
    return;
  }

  let needFilter: { speciesId?: string; species?: { localNames: { hasSome: string[] } } }[] | null = null;
  if (typeof req.query.speciesId === "string" && req.query.speciesId) {
    const sp = await prisma.species.findUnique({ where: { id: req.query.speciesId } });
    if (!sp) {
      res.status(400).json({ error: "Unknown species" });
      return;
    }
    needFilter = [{ speciesId: sp.id }, { species: { localNames: { hasSome: sp.localNames } } }];
  }

  // an open need whose "needed by" date has passed is no longer shown
  const liveNeed = {
    status: "OPEN" as const,
    AND: [
      { OR: [{ neededBy: null }, { neededBy: { gt: new Date() } }] },
      ...(needFilter ? [{ OR: needFilter }] : []),
    ],
  };

  const buyers = await prisma.user.findMany({
    where: {
      role: "BUYER",
      status: "ACTIVE",
      verificationStatus: "APPROVED",
      ...(needFilter ? { needs: { some: liveNeed } } : {}),
    },
    select: {
      id: true,
      name: true,
      businessName: true,
      buyerType: true,
      barangay: true,
      needs: {
        where: liveNeed,
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          kilos: true,
          pricePerKg: true,
          neededBy: true,
          barangay: true,
          note: true,
          species: { select: { id: true, englishName: true, localNames: true } },
        },
      },
    },
    orderBy: { businessName: "asc" },
    take: 100,
  });

  const mine = me.barangay.toLowerCase();
  const rows = buyers.map((b) => ({ ...b, sameBarangay: b.barangay.toLowerCase() === mine }));
  rows.sort((a, b) => Number(b.sameBarangay) - Number(a.sameBarangay));

  res.json(rows);
});