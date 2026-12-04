import { Router } from "express";
import bcrypt from "bcrypt";
import type { AccountStatus, Role, RiskLevel } from "@prisma/client";
import { prisma } from "../db";
import { requireAuth, requireRole } from "../middleware/auth";
import { normalizeMobile } from "./auth";
import type { VerificationStatus } from "@prisma/client";
import { buyerDocsMissing } from "../lib/access";
import { enqueueSms, kickDispatch, PRIORITY, smsOverview, type SmsTarget } from "../services/smsQueue.service";
import { runSmsJobs } from "../jobs/smsJobs";
import { SMS_BUYER_APPROVED, SMS_FISHERFOLK_APPROVED } from "../lib/smsTemplates";
import type { Prisma } from "@prisma/client";
import { assess } from "../lib/engine";
import { PLACEHOLDER, ICE_TEMP_C, lifeAtLevel, type IceLevel } from "../config/shelfLife";
import type { CatchStatus, NeedStatus, OfferStatus, OrderStatus } from "@prisma/client";

export const adminRouter = Router();

// every route in this file is admin-only
adminRouter.use(requireAuth, requireRole("ADMIN", "SUPER_ADMIN"));

const ROLES: Role[] = ["FISHERFOLK", "BUYER", "ADMIN", "SUPER_ADMIN", "ORGANIZATION"];
const STATUSES: AccountStatus[] = ["ACTIVE", "PENDING", "SUSPENDED", "REJECTED"];
const VERIFICATIONS: VerificationStatus[] = ["NOT_SUBMITTED", "PENDING", "NEEDS_CORRECTION", "APPROVED", "REJECTED"];

// List users (optional ?role=BUYER&status=PENDING)
adminRouter.get("/users", async (req, res) => {
  const role = typeof req.query.role === "string" ? req.query.role : undefined;
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  const verification = typeof req.query.verification === "string" ? req.query.verification : undefined;

  if (verification && !VERIFICATIONS.includes(verification as VerificationStatus)) {
    res.status(400).json({ error: "Unknown verification status" });
    return;
  }
  if (role && !ROLES.includes(role as Role)) {
    res.status(400).json({ error: "Unknown role" });
    return;
  }
  if (status && !STATUSES.includes(status as AccountStatus)) {
    res.status(400).json({ error: "Unknown status" });
    return;
  }

  const users = await prisma.user.findMany({
    where: {
      ...(role ? { role: role as Role } : {}),
      ...(status ? { status: status as AccountStatus } : {}),
      ...(verification ? { verificationStatus: verification as VerificationStatus } : {}),
    },
    orderBy: { createdAt: "desc" },
    omit: { passwordHash: true },
  });

  res.json(users);
});

// Approve (ACTIVE) or reject/suspend (SUSPENDED) an account
// Approve (ACTIVE), reject a buyer application (REJECTED, with a note) or suspend
// The in-app notice and the queued text for an approval. Both carry the same key, which includes the
// moment of approval, so the same approval can only ever make one of each (a re-approval after a
// rejection is a new approval and gets its own).
async function announceApproval(
  tx: Prisma.TransactionClient,
  who: { id: string; role: Role },
  approvedAt: Date
): Promise<void> {
  const u = await tx.user.findUniqueOrThrow({ where: { id: who.id }, select: { id: true, mobile: true, smsOptIn: true, status: true } });
  const key = `approved:${who.id}:${approvedAt.getTime()}`;
  const isBuyer = who.role === "BUYER";
  await tx.notification.createMany({
    skipDuplicates: true,
    data: [{
      userId: who.id,
      type: "SYSTEM",
      dedupeKey: key,
      title: "Application approved",
      body: isBuyer ? "You can now post needs and receive offers." : "You can now connect with buyers.",
    }],
  });
  await enqueueSms(tx, [{
    trigger: isBuyer ? "BUYER_APPROVED" : "FISHERFOLK_APPROVED",
    user: u as SmsTarget,
    dedupeKey: key,
    body: isBuyer ? SMS_BUYER_APPROVED : SMS_FISHERFOLK_APPROVED,
    priority: PRIORITY.APPROVAL,
    refType: "user",
    refId: who.id,
  }]);
}

adminRouter.patch("/users/:id/status", async (req, res) => {
  const { userId, role: callerRole } = res.locals.auth as { userId: string; role: Role };
  const { status, note } = req.body ?? {};
  const id = String(req.params.id);

  if (status !== "ACTIVE" && status !== "SUSPENDED" && status !== "REJECTED") {
    res.status(400).json({ error: "Status must be ACTIVE, SUSPENDED or REJECTED" });
    return;
  }
  if (id === userId) {
    res.status(400).json({ error: "You can't change your own account status" });
    return;
  }
  let reason: string | null = null;
  if (note !== undefined && note !== null) {
    if (typeof note !== "string" || note.length > 300) {
      res.status(400).json({ error: "Note must be 300 characters or less" });
      return;
    }
    reason = note.trim() || null;
  }

  const found = await prisma.user.findUnique({ where: { id } });
  if (!found) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  if (found.role === "SUPER_ADMIN") {
    res.status(403).json({ error: "Super Admin accounts can't be changed here" });
    return;
  }
  if (found.role === "ADMIN" && callerRole !== "SUPER_ADMIN") {
    res.status(403).json({ error: "Only a Super Admin can change an Admin account" });
    return;
  }
  if (status === "REJECTED" && found.role !== "BUYER") {
    res.status(400).json({ error: "Only buyer applications can be rejected" });
    return;
  }
  // a buyer is approved for the first time only once their documents are in (re-opening a paused buyer is fine)
  if (found.role === "BUYER" && status === "ACTIVE" && found.verificationStatus !== "APPROVED" && buyerDocsMissing(found)) {
    res.status(409).json({ error: "This buyer has not sent the required documents yet" });
    return;
  }

  // A buyer's first approval: save it, notify them and queue ONE text, all in one transaction.
  // The conditional update means a repeated (or simultaneous) approval changes nothing and sends nothing.
  if (found.role === "BUYER" && status === "ACTIVE" && found.verificationStatus !== "APPROVED") {
    const approvedAt = new Date();
    const approved = await prisma.$transaction(async (tx) => {
      const flipped = await tx.user.updateMany({
        where: { id, verificationStatus: { not: "APPROVED" } },
        data: { status: "ACTIVE", statusNote: null, verificationStatus: "APPROVED", verifiedAt: approvedAt, verifiedById: userId },
      });
      if (flipped.count === 0) return false;
      await tx.verificationReview.create({ data: { userId: id, reviewerId: userId, action: "APPROVE", note: null } });
      await announceApproval(tx, { id, role: "BUYER" }, approvedAt);
      return true;
    });
    if (approved) kickDispatch();
    res.json(await prisma.user.findUnique({ where: { id }, omit: { passwordHash: true } }));
    return;
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      status,
      statusNote: status === "ACTIVE" ? null : reason,
      // keep the older approve/reject buttons in step with the new verification state (buyers only)
      ...(found.role === "BUYER" && status !== "SUSPENDED"
        ? { verificationStatus: status === "ACTIVE" ? ("APPROVED" as const) : ("REJECTED" as const) }
        : {}),
    },
    omit: { passwordHash: true },
  });

  // tell the buyer their application was not approved (an approval is announced above, once)
  if (found.role === "BUYER" && found.status !== status && status === "REJECTED") {
    await prisma.notification.create({
      data: {
        userId: id,
        type: "SYSTEM",
        title: status === "ACTIVE" ? "Application approved" : "Application not approved",
        body: status === "ACTIVE" ? "You can now post needs and receive offers." : reason ?? "Please check your details and apply again.",
      },
    });
  }

  res.json(updated);
});
// Review an application (fisherfolk or buyer): approve, ask for a correction, or reject.
// Every decision is saved in VerificationReview, so there is a history to show.
const REVIEW_ACTIONS = { APPROVE: "APPROVED", REQUEST_CORRECTION: "NEEDS_CORRECTION", REJECT: "REJECTED" } as const;

adminRouter.post("/users/:id/review", async (req, res) => {
  const { userId: reviewerId } = res.locals.auth as { userId: string };
  const id = String(req.params.id);
  const { action, note } = req.body ?? {};

  if (typeof action !== "string" || !(action in REVIEW_ACTIONS)) {
    res.status(400).json({ error: "Action must be APPROVE, REQUEST_CORRECTION or REJECT" });
    return;
  }
  const act = action as keyof typeof REVIEW_ACTIONS;
  let text: string | null = null;
  if (note !== undefined && note !== null) {
    if (typeof note !== "string" || note.length > 300) {
      res.status(400).json({ error: "Note must be 300 characters or less" });
      return;
    }
    text = note.trim() || null;
  }
  if (act !== "APPROVE" && !text) {
    res.status(400).json({ error: "Write a short note so the applicant knows what to fix" });
    return;
  }

  const found = await prisma.user.findUnique({ where: { id } });
  if (!found) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  if (found.role !== "FISHERFOLK" && found.role !== "BUYER") {
    res.status(400).json({ error: "Only fisherfolk and buyer applications are reviewed here" });
    return;
  }
  if (found.status === "SUSPENDED") {
    res.status(409).json({ error: "This account is suspended" });
    return;
  }
  if (act === "APPROVE" && found.role === "BUYER" && buyerDocsMissing(found)) {
    res.status(409).json({ error: "This buyer has not sent the required documents yet" });
    return;
  }

  const next = REVIEW_ACTIONS[act];
  const approvedAt = new Date();
  const result = await prisma.$transaction(async (tx) => {
    // only an application that is waiting can be decided, and only once
    const flipped = await tx.user.updateMany({
      where: { id, verificationStatus: "PENDING" },
      data: {
        verificationStatus: next,
        statusNote: act === "APPROVE" ? null : text,
        verifiedAt: act === "APPROVE" ? approvedAt : null,
        verifiedById: act === "APPROVE" ? reviewerId : null,
        // buyers also move their account status; fisherfolk stay ACTIVE so they can keep logging catches
        ...(found.role === "BUYER"
          ? { status: (act === "APPROVE" ? "ACTIVE" : act === "REJECT" ? "REJECTED" : "PENDING") as AccountStatus }
          : {}),
      },
    });
    if (flipped.count === 0) return null;

    await tx.verificationReview.create({ data: { userId: id, reviewerId, action: act, note: text } });
    if (act === "APPROVE") {
      // fisherfolk: this is what opens Mamimili (the access check reads verificationStatus). Buyers: they can post needs.
      // Notification and text are made here, in the same transaction, and only for an approval. Corrections and
      // rejections get the in-app notice but never a text.
      await announceApproval(tx, { id, role: found.role }, approvedAt);
    } else {
      await tx.notification.create({
        data: {
          userId: id,
          type: "SYSTEM",
          title: act === "REQUEST_CORRECTION" ? "Correction needed" : "Application not approved",
          body: text ?? "",
        },
      });
    }
    return tx.user.findUnique({ where: { id }, omit: { passwordHash: true } });
  });

  if (!result) {
    res.status(409).json({ error: "Only an application waiting for review can be decided" });
    return;
  }
  if (act === "APPROVE") kickDispatch();
  res.json(result);
});

// Review history of one person (newest first)
adminRouter.get("/users/:id/reviews", async (req, res) => {
  const rows = await prisma.verificationReview.findMany({
    where: { userId: String(req.params.id) },
    orderBy: { createdAt: "desc" },
    include: { reviewer: { select: { id: true, name: true } } },
  });
  res.json(rows);
});

// Every review decision across all applicants, newest first. This feeds the admin Review History page.
adminRouter.get("/reviews", async (req, res) => {
  const raw = Number(req.query.limit);
  const take = Number.isFinite(raw) ? Math.min(Math.max(Math.trunc(raw), 1), 500) : 200;
  const rows = await prisma.verificationReview.findMany({
    orderBy: { createdAt: "desc" },
    take,
    include: {
      user: { select: { id: true, name: true, role: true, businessName: true, barangay: true } },
      reviewer: { select: { id: true, name: true } },
    },
  });
  res.json(rows);
});

// Create an ADMIN or ORGANIZATION account
adminRouter.post("/users", async (req, res) => {
  const { role, name, mobile, password, barangay } = req.body ?? {};

  if (role !== "ADMIN" && role !== "ORGANIZATION") {
    res.status(400).json({ error: "Role must be ADMIN or ORGANIZATION" });
    return;
  }
  const { role: callerRole } = res.locals.auth as { role: Role };
  if (role === "ADMIN" && callerRole !== "SUPER_ADMIN") {
    res.status(403).json({ error: "Only a Super Admin can create Admin accounts" });
    return;
  }
  const cleanMobile = normalizeMobile(mobile);
  if (!cleanMobile) {
    res.status(400).json({ error: "Enter a valid mobile number, like 09171234567" });
    return;
  }
  if (typeof name !== "string" || name.trim().length < 2) {
    res.status(400).json({ error: "Enter a name" });
    return;
  }
  if (typeof password !== "string" || password.length < 8) {
    res.status(400).json({ error: "Password must be at least 8 characters" });
    return;
  }

  const taken = await prisma.user.findUnique({ where: { mobile: cleanMobile } });
  if (taken) {
    res.status(409).json({ error: "This mobile number is already registered" });
    return;
  }

  const created = await prisma.user.create({
    data: {
      role,
      status: "ACTIVE",
      name: name.trim(),
      mobile: cleanMobile,
      barangay: typeof barangay === "string" && barangay.trim() ? barangay.trim() : "N/A",
      passwordHash: await bcrypt.hash(password, 10),
    },
    omit: { passwordHash: true },
  });

  res.status(201).json(created);
});

// Counts for the admin dashboard
adminRouter.get("/stats", async (_req, res) => {
  const [users, catches] = await Promise.all([
    prisma.user.groupBy({ by: ["role", "status"], _count: true }),
    prisma.catchBatch.groupBy({ by: ["status"], _count: true }),
  ]);

  res.json({
    users: users.map((u) => ({ role: u.role, status: u.status, count: u._count })),
    catches: catches.map((c) => ({ status: c.status, count: c._count })),
  });
});

// ---- helpers for /overview ----
const DAY = 86_400_000;
const WEEKS = 8;

// Monday 00:00 of the week that contains d
function startOfWeek(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

// Everything the admin dashboard shows, in one call
adminRouter.get("/overview", async (_req, res) => {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * DAY);
  const firstWeek = startOfWeek(new Date(now.getTime() - (WEEKS - 1) * 7 * DAY));

  const [catches, completedOrders, accountsWaiting, recentUsers, recentAdvisories] =
    await Promise.all([
      prisma.catchBatch.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          kilos: true,
          status: true,
          place: true,
          caughtAt: true,
          createdAt: true,
          user: { select: { barangay: true } },
          species: { select: { englishName: true, l0Min: true, l0Max: true, histamine: true } },
          iceEvents: { select: { at: true, iceKg: true }, orderBy: { at: "asc" } },
        },
      }),
      prisma.order.findMany({
        where: { status: "COMPLETED" },
        select: { kilos: true, pricePerKg: true },
      }),
      prisma.user.count({ where: { status: "PENDING", role: { notIn: ["ADMIN", "SUPER_ADMIN"] } } }),
      prisma.user.findMany({
        where: { role: { in: ["FISHERFOLK", "BUYER"] } },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { name: true, role: true, status: true, businessName: true, createdAt: true },
      }),
      prisma.advisory.findMany({
        orderBy: { createdAt: "desc" },
        take: 3,
        select: { title: true, createdAt: true },
      }),
    ]);

  const outcomes = { ACTIVE: 0, SOLD: 0, REDISTRIBUTED: 0, PROCESSED: 0, DISCARDED: 0 };
  const riskNow = { low: 0, moderate: 0, high: 0, critical: 0, unknown: 0 };
  const lostBySpecies = new Map<string, number>();
  const areas = new Map<string, { kg: number; lostKg: number }>();
  const weeks = Array.from({ length: WEEKS }, (_, i) => ({
    weekStart: new Date(firstWeek.getTime() + i * 7 * DAY),
    kg: { ACTIVE: 0, SOLD: 0, REDISTRIBUTED: 0, PROCESSED: 0, DISCARDED: 0 },
  }));
  let atRisk = 0;

  for (const c of catches) {
    outcomes[c.status] += c.kilos;

    const area = (c.place ?? c.user.barangay ?? "").trim() || "Unknown";
    const a = areas.get(area) ?? { kg: 0, lostKg: 0 };
    a.kg += c.kilos;
    if (c.status === "DISCARDED") {
      a.lostKg += c.kilos;
      lostBySpecies.set(c.species.englishName, (lostBySpecies.get(c.species.englishName) ?? 0) + c.kilos);
    }
    areas.set(area, a);

    if (c.status === "ACTIVE") {
      const r = assess(c, c.iceEvents, c.species).risk;
      riskNow[r ?? "unknown"] += 1;
      if (r === "high" || r === "critical") atRisk += 1;
    }

    const w = Math.floor((c.caughtAt.getTime() - firstWeek.getTime()) / (7 * DAY));
    if (w >= 0 && w < WEEKS) weeks[w].kg[c.status] += c.kilos;
  }

  const totalKg = sum(catches.map((c) => c.kilos));

  const activity = [
    ...recentUsers.map((u) => {
      const newBuyer = u.role === "BUYER" && u.status === "PENDING";
      return {
        kind: newBuyer ? ("buyer" as const) : ("user" as const),
        title: newBuyer ? "New buyer for approval" : "New user registered",
        sub: u.role === "BUYER" ? (u.businessName ?? u.name) : `${u.name} (Fisherfolk)`,
        at: u.createdAt,
      };
    }),
    ...recentAdvisories.map((a) => ({
      kind: "advisory" as const,
      title: "Advisory published",
      sub: a.title,
      at: a.createdAt,
    })),
    ...catches.slice(0, 5).map((c) => ({
      kind: "catch" as const,
      title: "Catch logged",
      sub: `${c.species.englishName} · ${Math.round(c.kilos)} kg · ${c.place ?? c.user.barangay}`,
      at: c.createdAt,
    })),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, 6);

  res.json({
    landed: {
      kg: totalKg,
      count: catches.length,
      thisWeek: catches.filter((c) => c.createdAt >= weekAgo).length,
    },
    outcomes,
    lossRatePct: totalKg > 0 ? Math.round((outcomes.DISCARDED / totalKg) * 100) : 0,
    valueRecovered: Math.round(sum(completedOrders.map((o) => o.kilos * o.pricePerKg))),
    accountsWaiting,
    atRisk,
    riskNow,
    weeks: weeks.map((w) => ({ weekStart: w.weekStart.toISOString(), kg: w.kg })),
    lostBySpecies: [...lostBySpecies]
      .map(([name, kg]) => ({ name, kg: Math.round(kg) }))
      .sort((a, b) => b.kg - a.kg)
      .slice(0, 5),
    areas: [...areas]
      .map(([name, v]) => ({
        name,
        kg: Math.round(v.kg),
        lostKg: Math.round(v.lostKg),
        lossPct: v.kg > 0 ? Math.round((v.lostKg / v.kg) * 100) : 0,
      }))
      .sort((a, b) => b.lossPct - a.lossPct || b.kg - a.kg)
      .slice(0, 5),
    lastAdvisory: recentAdvisories[0] ?? null,
    activity,
  });
});

// Shelf life of every species at each ice level, worked out with the same maths the estimator uses
const round1 = (n: number) => Math.round(n * 10) / 10;
const ICE_LEVELS = Object.keys(ICE_TEMP_C) as IceLevel[];

adminRouter.get("/shelf-life", async (_req, res) => {
  const [species, pathways] = await Promise.all([
    prisma.species.findMany({ orderBy: { englishName: "asc" } }),
    prisma.pathway.findMany({
      where: { active: true },
      select: { speciesId: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  res.json({
    placeholder: PLACEHOLDER,
    species: species.map((s) => {
      const { l0Min, l0Max } = s;
      return {
        id: s.id,
        englishName: s.englishName,
        localNames: s.localNames,
        histamine: s.histamine,
        l0Min,
        l0Max,
        products: pathways.filter((p) => p.speciesId === s.id).map((p) => p.name),
        levels:
          l0Min === null || l0Max === null
            ? null
            : ICE_LEVELS.map((level) => {
                const life = lifeAtLevel({ l0Min, l0Max, histamine: s.histamine }, level);
                return { level, tempC: ICE_TEMP_C[level], minHours: round1(life.min), maxHours: round1(life.max) };
              }),
      };
    }),
  });
});

// Set a species' shelf life at 0 C (hours). Send l0Min and l0Max together, or both null to clear.
adminRouter.patch("/species/:id", async (req, res) => {
  const { l0Min, l0Max, histamine } = req.body ?? {};
  const id = String(req.params.id);

  const hours = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0 && (v as number) <= 2000;
  const clearing = l0Min === null && l0Max === null;
  if (!clearing && !(hours(l0Min) && hours(l0Max) && l0Max >= l0Min)) {
    res.status(400).json({ error: "Send l0Min and l0Max as whole hours from 1 to 2000 (max not below min), or both null" });
    return;
  }
  if (histamine !== undefined && typeof histamine !== "boolean") {
    res.status(400).json({ error: "histamine must be true or false" });
    return;
  }

  const found = await prisma.species.findUnique({ where: { id } });
  if (!found) {
    res.status(404).json({ error: "Species not found" });
    return;
  }

  const updated = await prisma.species.update({
    where: { id },
    data: { l0Min, l0Max, ...(histamine !== undefined ? { histamine } : {}) },
  });
  res.json(updated);
});

// ---- Pathways (admin) ----

const PATHWAY_RISKS: RiskLevel[] = ["LOW", "MEDIUM"];

function cleanText(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t && t.length <= max ? t : null;
}

// optional text: undefined/null becomes "", too long or wrong type becomes null
function longText(v: unknown, max: number): string | null {
  if (v === undefined || v === null) return "";
  if (typeof v !== "string" || v.length > max) return null;
  return v.trim();
}

function cleanRisks(v: unknown): RiskLevel[] | null {
  if (!Array.isArray(v) || v.length === 0) return null;
  if (!v.every((x) => PATHWAY_RISKS.includes(x))) return null;
  return Array.from(new Set(v)) as RiskLevel[];
}

function isDuplicate(e: unknown): boolean {
  return typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002";
}

// List pathways, including switched-off ones (optional ?speciesId=)
adminRouter.get("/pathways", async (req, res) => {
  const speciesId = typeof req.query.speciesId === "string" ? req.query.speciesId : undefined;
  const rows = await prisma.pathway.findMany({
    where: speciesId ? { speciesId } : {},
    orderBy: [{ speciesId: "asc" }, { name: "asc" }],
    include: { species: { select: { id: true, englishName: true } } },
  });
  res.json(rows);
});

// Add a pathway
adminRouter.post("/pathways", async (req, res) => {
  const b = req.body ?? {};

  if (typeof b.speciesId !== "string" || !(await prisma.species.findUnique({ where: { id: b.speciesId } }))) {
    res.status(400).json({ error: "Choose a species" });
    return;
  }
  const name = cleanText(b.name, 80);
  if (!name) {
    res.status(400).json({ error: "Pathway name is required (up to 80 characters)" });
    return;
  }
  const risks = cleanRisks(b.allowedRisks);
  if (!risks) {
    res.status(400).json({ error: "Allowed risks must be LOW and/or MEDIUM. A pathway can't allow HIGH." });
    return;
  }
  const required = longText(b.requiredConditions, 500);
  const avoid = longText(b.avoidConditions, 500);
  const recommendation = cleanText(b.recommendation, 1000);
  if (required === null || avoid === null) {
    res.status(400).json({ error: "Conditions must be text of 500 characters or less" });
    return;
  }
  if (!recommendation) {
    res.status(400).json({ error: "Recommendation is required (up to 1000 characters)" });
    return;
  }
  const source = b.source === undefined || b.source === null ? null : cleanText(b.source, 300);
  if (b.source !== undefined && b.source !== null && !source) {
    res.status(400).json({ error: "Source must be text of 300 characters or less" });
    return;
  }

  try {
    const created = await prisma.pathway.create({
      data: {
        speciesId: b.speciesId,
        name,
        allowedRisks: risks,
        requiredConditions: required,
        avoidConditions: avoid,
        recommendation,
        source,
      },
    });
    res.status(201).json(created);
  } catch (e) {
    if (isDuplicate(e)) {
      res.status(409).json({ error: "This species already has a pathway with that name" });
      return;
    }
    throw e;
  }
});

// Edit a pathway, or switch it off/on with { "active": false }
adminRouter.patch("/pathways/:id", async (req, res) => {
  const id = String(req.params.id);
  const found = await prisma.pathway.findUnique({ where: { id } });
  if (!found) {
    res.status(404).json({ error: "Pathway not found" });
    return;
  }

  const b = req.body ?? {};
  const data: Record<string, unknown> = {};

  if (b.name !== undefined) {
    const v = cleanText(b.name, 80);
    if (!v) { res.status(400).json({ error: "Pathway name is required (up to 80 characters)" }); return; }
    data.name = v;
  }
  if (b.allowedRisks !== undefined) {
    const v = cleanRisks(b.allowedRisks);
    if (!v) { res.status(400).json({ error: "Allowed risks must be LOW and/or MEDIUM" }); return; }
    data.allowedRisks = v;
  }
  if (b.requiredConditions !== undefined) {
    const v = longText(b.requiredConditions, 500);
    if (v === null) { res.status(400).json({ error: "Conditions must be 500 characters or less" }); return; }
    data.requiredConditions = v;
  }
  if (b.avoidConditions !== undefined) {
    const v = longText(b.avoidConditions, 500);
    if (v === null) { res.status(400).json({ error: "Conditions must be 500 characters or less" }); return; }
    data.avoidConditions = v;
  }
  if (b.recommendation !== undefined) {
    const v = cleanText(b.recommendation, 1000);
    if (!v) { res.status(400).json({ error: "Recommendation is required (up to 1000 characters)" }); return; }
    data.recommendation = v;
  }
  if (b.source !== undefined) {
    if (b.source === null) data.source = null;
    else {
      const v = cleanText(b.source, 300);
      if (!v) { res.status(400).json({ error: "Source must be 300 characters or less" }); return; }
      data.source = v;
    }
  }
  if (b.active !== undefined) {
    if (typeof b.active !== "boolean") { res.status(400).json({ error: "Active must be true or false" }); return; }
    data.active = b.active;
  }
  if (Object.keys(data).length === 0) {
    res.status(400).json({ error: "Nothing to change" });
    return;
  }

  try {
    res.json(await prisma.pathway.update({ where: { id }, data }));
  } catch (e) {
    if (isDuplicate(e)) {
      res.status(409).json({ error: "This species already has a pathway with that name" });
      return;
    }
    throw e;
  }
});

// Reset a forgotten password (SMS is not available yet, so the admin tells the person the new one).
// Admin accounts are reset with the create-admin script, never through the API.
adminRouter.patch("/users/:id/password", async (req, res) => {
  const { password } = req.body ?? {};
  const id = String(req.params.id);

  if (typeof password !== "string" || password.length < 8 || password.length > 72) {
    res.status(400).json({ error: "The password must be 8 to 72 characters" });
    return;
  }
  const found = await prisma.user.findUnique({ where: { id } });
  if (!found) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  const { userId: callerId, role: callerRole } = res.locals.auth as { userId: string; role: Role };
  if (found.role === "SUPER_ADMIN" || (found.role === "ADMIN" && callerRole !== "SUPER_ADMIN")) {
    res.status(403).json({ error: "Only a Super Admin can reset an Admin password" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.$transaction([
    prisma.user.update({ where: { id }, data: { passwordHash, passwordChangedAt: new Date() } }),
    // this signs the person out, so they see the reason when they log in again
    prisma.notification.create({
      data: {
        userId: id,
        type: "SYSTEM",
        title: "Your password was reset",
        body: "An admin reset your password. If you did not ask for this, tell LAMBAT support right away.",
      },
    }),
  ]);
  // audit trail in the server logs: who reset whose password, and when (never log the password itself)
  console.log(`[audit] password reset target=${id} by=${callerId} role=${callerRole} at=${new Date().toISOString()}`);
  res.json({ ok: true });
});

// ---- Moderation views (admin only; the whole router already requires an admin) ----

function limitOf(v: unknown): number {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? Math.min(n, 200) : 100;
}

const CATCH_STATUSES: CatchStatus[] = ["ACTIVE", "SOLD", "REDISTRIBUTED", "PROCESSED", "DISCARDED"];
const NEED_STATUSES: NeedStatus[] = ["OPEN", "FULFILLED", "CANCELLED"];
const OFFER_STATUSES: OfferStatus[] = ["PENDING", "ACCEPTED", "DECLINED", "WITHDRAWN", "EXPIRED"];
const ORDER_STATUSES: OrderStatus[] = ["CONFIRMED", "COMPLETED", "CANCELLED"];

// who a row belongs to, with the contact details an admin needs when checking a complaint
const who = { select: { id: true, name: true, mobile: true, barangay: true, businessName: true } };

// All catches (optional ?status=, ?userId=, ?limit=), newest first
adminRouter.get("/catches", async (req, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  const userId = typeof req.query.userId === "string" ? req.query.userId : undefined;
  if (status && !CATCH_STATUSES.includes(status as CatchStatus)) {
    res.status(400).json({ error: "Unknown status" });
    return;
  }

  const rows = await prisma.catchBatch.findMany({
    where: { ...(status ? { status: status as CatchStatus } : {}), ...(userId ? { userId } : {}) },
    orderBy: { createdAt: "desc" },
    take: limitOf(req.query.limit),
    include: {
      user: who,
      _count: { select: { offers: { where: { status: "PENDING" } } } },
      species: { select: { id: true, code: true, englishName: true, l0Min: true, l0Max: true, histamine: true } },
      iceEvents: { select: { at: true, iceKg: true }, orderBy: { at: "asc" } },
    },
  });

  res.json(
    rows.map((c) => ({
      ...c,
      assessment: c.status === "ACTIVE" ? assess(c, c.iceEvents, c.species) : null,
    }))
  );
});

// All buyer needs (optional ?status=OPEN)
adminRouter.get("/needs", async (req, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  if (status && !NEED_STATUSES.includes(status as NeedStatus)) {
    res.status(400).json({ error: "Unknown status" });
    return;
  }
  const rows = await prisma.buyerNeed.findMany({
    where: status ? { status: status as NeedStatus } : {},
    orderBy: { createdAt: "desc" },
    take: limitOf(req.query.limit),
    include: {
      buyer: who,
      species: { select: { id: true, englishName: true } },
      _count: { select: { offers: true } },
    },
  });
  res.json(rows);
});

// All offers (optional ?status=PENDING)
adminRouter.get("/offers", async (req, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  if (status && !OFFER_STATUSES.includes(status as OfferStatus)) {
    res.status(400).json({ error: "Unknown status" });
    return;
  }
  const rows = await prisma.offer.findMany({
    where: status ? { status: status as OfferStatus } : {},
    orderBy: { createdAt: "desc" },
    take: limitOf(req.query.limit),
    include: {
      fisher: who,
      buyer: who,
      catch: { select: { id: true, kilos: true, status: true, species: { select: { englishName: true } } } },
    },
  });
  res.json(rows);
});

// All orders (optional ?status=CONFIRMED)
adminRouter.get("/orders", async (req, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  if (status && !ORDER_STATUSES.includes(status as OrderStatus)) {
    res.status(400).json({ error: "Unknown status" });
    return;
  }
  const rows = await prisma.order.findMany({
    where: status ? { status: status as OrderStatus } : {},
    orderBy: { createdAt: "desc" },
    take: limitOf(req.query.limit),
    include: {
      fisher: who,
      buyer: who,
      catch: { select: { id: true, kilos: true, status: true, species: { select: { englishName: true } } } },
    },
  });
  res.json(rows);
});

// Take down an open need (a fake or abusive request). The buyer is told, and offers still waiting on it close.
adminRouter.patch("/needs/:id/cancel", async (req, res) => {
  const id = String(req.params.id);
  const { note } = req.body ?? {};

  let reason: string | null = null;
  if (note !== undefined && note !== null) {
    if (typeof note !== "string" || note.length > 300) {
      res.status(400).json({ error: "Note must be 300 characters or less" });
      return;
    }
    reason = note.trim() || null;
  }

  const result = await prisma.$transaction(async (tx) => {
    const need = await tx.buyerNeed.findUnique({ where: { id } });
    if (!need) return { code: 404 as const };
    if (need.status !== "OPEN") return { code: 409 as const };

    const updated = await tx.buyerNeed.update({ where: { id }, data: { status: "CANCELLED" } });

    const pending = await tx.offer.findMany({
      where: { needId: id, status: "PENDING" },
      select: { id: true, fisherId: true },
    });
    if (pending.length > 0) {
      await tx.offer.updateMany({
        where: { id: { in: pending.map((o) => o.id) } },
        data: { status: "EXPIRED", respondedAt: new Date() },
      });
      await tx.notification.createMany({
        data: pending.map((o) => ({
          userId: o.fisherId,
          type: "OFFER" as const,
          title: "Offer closed",
          body: "The buyer's request was removed by an admin.",
        })),
      });
    }
    await tx.notification.create({
      data: {
        userId: need.buyerId,
        type: "SYSTEM",
        title: "Request removed",
        body: reason ?? "An admin removed your request.",
      },
    });
    return { code: 200 as const, need: updated };
  });

  if (result.code === 404) {
    res.status(404).json({ error: "Need not found" });
    return;
  }
  if (result.code === 409) {
    res.status(409).json({ error: "This need is already closed" });
    return;
  }
  res.json(result.need);
});

// ---------- SMS alerts (TextBee) ----------
// What was queued, sent, delivered, failed or skipped, and how much of the plan is used.
adminRouter.get("/sms", async (_req, res) => {
  res.json(await smsOverview());
});

// Run the SMS job now instead of waiting for the timer (Super Admin). Handy for a demo.
adminRouter.post("/sms/run", requireRole("SUPER_ADMIN"), async (_req, res) => {
  res.json(await runSmsJobs());
});
