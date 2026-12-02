import { Router } from "express";
import type { AdvisorySeverity, AdvisoryStatus, Prisma, Role } from "@prisma/client";
import { prisma } from "../db";
import { requireAuth, requireRole } from "../middleware/auth";
import { enqueueSms, kickDispatch, PRIORITY, type SmsTarget } from "../services/smsQueue.service";
import { smsAdvisory } from "../lib/smsTemplates";

export const advisoriesRouter = Router();

const SEVERITIES: AdvisorySeverity[] = ["INFO", "WARNING", "DANGER"];
const ROLES: Role[] = ["FISHERFOLK", "BUYER", "ADMIN", "ORGANIZATION"];
const STATUSES: AdvisoryStatus[] = ["DRAFT", "PENDING_REVIEW", "PUBLISHED", "REJECTED"];

type Input = {
  title: string;
  body: string;
  severity: AdvisorySeverity;
  audience: Role | null;
  expiresAt: Date | null;
  titleFil: string | null; // optional Filipino version
  bodyFil: string | null;
  catchId: string | null; // set = about one catch: only the fisherfolk who logged it is told
};

// The same checks for creating and editing an advisory
function readInput(b: any): { ok: true; data: Input } | { ok: false; error: string } {
  const { title, body, severity, audience, expiresAt, titleFil, bodyFil, catchId } = b ?? {};
  if (typeof title !== "string" || !title.trim() || title.trim().length > 120) {
    return { ok: false, error: "Title is required (up to 120 characters)" };
  }
  if (typeof body !== "string" || !body.trim() || body.trim().length > 1000) {
    return { ok: false, error: "Message is required (up to 1000 characters)" };
  }
  const sev: AdvisorySeverity = severity === undefined ? "INFO" : severity;
  if (!SEVERITIES.includes(sev)) return { ok: false, error: "Severity must be INFO, WARNING or DANGER" };

  let aud: Role | null = null;
  if (audience !== undefined && audience !== null) {
    if (!ROLES.includes(audience)) return { ok: false, error: "Unknown audience" };
    aud = audience;
  }
  let expires: Date | null = null;
  if (expiresAt !== undefined && expiresAt !== null) {
    expires = new Date(expiresAt);
    if (Number.isNaN(expires.getTime()) || expires.getTime() <= Date.now()) {
      return { ok: false, error: "Expiry must be a future date" };
    }
  }
  const optional = (v: unknown, max: number): string | null | undefined => {
    if (v === undefined || v === null) return null;
    if (typeof v !== "string" || v.trim().length > max) return undefined; // wrong type or too long
    return v.trim() || null;
  };
  const tf = optional(titleFil, 120);
  const bf = optional(bodyFil, 1000);
  if (tf === undefined || bf === undefined) return { ok: false, error: "The Filipino version is too long" };

  let cid: string | null = null;
  if (catchId !== undefined && catchId !== null && catchId !== "") {
    if (typeof catchId !== "string" || catchId.length > 60) return { ok: false, error: "Unknown catch" };
    cid = catchId;
    aud = "FISHERFOLK"; // a catch belongs to a fisherfolk, so this advisory can only be for one
  }

  return {
    ok: true,
    data: { title: title.trim(), body: body.trim(), severity: sev, audience: aud, expiresAt: expires, titleFil: tf, bodyFil: bf, catchId: cid },
  };
}

async function catchMissing(catchId: string | null): Promise<boolean> {
  if (!catchId) return false;
  return !(await prisma.catchBatch.findUnique({ where: { id: catchId }, select: { id: true } }));
}

const ADVISORY_SMS_LIFETIME_MS = 48 * 3_600_000; // an advisory with no expiry is stale as a text after 2 days

// Tell everyone the advisory is meant for: an in-app notification for each, and a queued text for each who
// opted in. Called ONLY when an advisory is published (never for drafts or rejected ones), inside the same
// transaction as the publish. Both inserts carry unique keys, so even a retried request adds nothing twice.
//   - about one catch (catchId): only the fisherfolk who logged it
//   - otherwise: the selected audience (no audience = everyone, e.g. weather: fisherfolk and buyers)
async function notifyAudience(
  db: Prisma.TransactionClient,
  a: {
    id: string; title: string; body: string; titleFil: string | null; bodyFil: string | null;
    severity: AdvisorySeverity; audience: Role | null; catchId: string | null; expiresAt: Date | null;
  }
): Promise<number> {
  const pick = { id: true, mobile: true, smsOptIn: true, status: true } as const;
  let recipients: SmsTarget[];
  if (a.catchId) {
    const owner = await db.catchBatch.findUnique({ where: { id: a.catchId }, select: { user: { select: { ...pick, role: true } } } });
    recipients = owner && owner.user.role === "FISHERFOLK" && owner.user.status === "ACTIVE" ? [owner.user] : [];
  } else {
    recipients = await db.user.findMany({
      where: {
        status: "ACTIVE",
        ...(a.audience ? { role: a.audience } : { role: { notIn: ["SUPER_ADMIN" as Role] } }),
      },
      select: pick,
    });
  }
  if (recipients.length === 0) return 0;

  await db.notification.createMany({
    skipDuplicates: true,
    data: recipients.map((u) => ({
      userId: u.id,
      type: "ADVISORY" as const,
      title: a.title,
      body: a.body,
      advisoryId: a.id,
      dedupeKey: `advisory:${a.id}`,
    })),
  });

  const body = smsAdvisory(a);
  const staleAt = a.expiresAt ?? new Date(Date.now() + ADVISORY_SMS_LIFETIME_MS);
  await enqueueSms(
    db,
    recipients.map((u) => ({
      trigger: "ADVISORY_PUBLISHED" as const,
      user: u,
      dedupeKey: `advisory:${a.id}:${u.id}`,
      body,
      priority: a.severity === "DANGER" ? PRIORITY.ADVISORY_DANGER : PRIORITY.ADVISORY,
      expiresAt: staleAt,
      refType: "advisory" as const,
      refId: a.id,
    }))
  );
  return recipients.length;
}

// Published advisories meant for me (any logged-in user)
advisoriesRouter.get("/", requireAuth, async (_req, res) => {
  const { role } = res.locals.auth as { role: Role };
  const now = new Date();

  const advisories = await prisma.advisory.findMany({
    where: {
      status: "PUBLISHED",
      active: true,
      AND: [
        { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
        { OR: [{ audience: null }, { audience: role }] },
      ],
    },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true, body: true, titleFil: true, bodyFil: true, severity: true, expiresAt: true, createdAt: true },
  });

  res.json(advisories);
});

// Admin: my own advisories. Super Admin: everyone's (use ?status=PENDING_REVIEW for the review queue)
advisoriesRouter.get("/all", requireAuth, requireRole("ADMIN", "SUPER_ADMIN"), async (req, res) => {
  const { userId, role } = res.locals.auth as { userId: string; role: Role };
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  if (status && !STATUSES.includes(status as AdvisoryStatus)) {
    res.status(400).json({ error: "Unknown status" });
    return;
  }
  const advisories = await prisma.advisory.findMany({
    where: {
      ...(status ? { status: status as AdvisoryStatus } : {}),
      ...(role === "ADMIN" ? { createdById: userId } : {}),
    },
    orderBy: { createdAt: "desc" },
    include: { createdBy: { select: { id: true, name: true } } },
  });
  res.json(advisories);
});

// Create an advisory.
// Admin (with permission): always a DRAFT.
// Super Admin: published straight away, unless the body says { "draft": true }.
advisoriesRouter.post("/", requireAuth, requireRole("ADMIN", "SUPER_ADMIN"), async (req, res) => {
  const { userId, role } = res.locals.auth as { userId: string; role: Role };

  if (role === "ADMIN") {
    const me = await prisma.user.findUnique({ where: { id: userId }, select: { canDraftAdvisories: true } });
    if (!me?.canDraftAdvisories) {
      res.status(403).json({ error: "You don't have permission to write advisories" });
      return;
    }
  }

  const parsed = readInput(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  if (await catchMissing(parsed.data.catchId)) {
    res.status(400).json({ error: "That catch does not exist" });
    return;
  }

  const publishNow = role === "SUPER_ADMIN" && req.body?.draft !== true;
  const now = new Date();
  const { advisory, notified } = await prisma.$transaction(async (tx) => {
    const created = await tx.advisory.create({
      data: {
        ...parsed.data,
        createdById: userId,
        ...(publishNow
          ? { status: "PUBLISHED" as const, publishedAt: now, reviewedById: userId, reviewedAt: now }
          : { status: "DRAFT" as const }),
      },
    });
    return { advisory: created, notified: publishNow ? await notifyAudience(tx, created) : 0 };
  });
  if (publishNow) kickDispatch();
  res.status(201).json({ ...advisory, notified });
});

// Author: change a draft, or one that was sent back
advisoriesRouter.patch("/:id", requireAuth, requireRole("ADMIN", "SUPER_ADMIN"), async (req, res) => {
  const { userId } = res.locals.auth as { userId: string };
  const id = String(req.params.id);

  const found = await prisma.advisory.findUnique({ where: { id } });
  if (!found || found.createdById !== userId) {
    res.status(404).json({ error: "Advisory not found" });
    return;
  }
  const parsed = readInput(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }
  if (await catchMissing(parsed.data.catchId)) {
    res.status(400).json({ error: "That catch does not exist" });
    return;
  }

  const flipped = await prisma.advisory.updateMany({
    where: { id, status: { in: ["DRAFT", "REJECTED"] } },
    data: { ...parsed.data, status: "DRAFT", reviewNote: null },
  });
  if (flipped.count === 0) {
    res.status(409).json({ error: "Only a draft or a returned advisory can be edited" });
    return;
  }
  res.json(await prisma.advisory.findUnique({ where: { id } }));
});

// Author: send my draft to the Super Admin for review
advisoriesRouter.post("/:id/submit", requireAuth, requireRole("ADMIN", "SUPER_ADMIN"), async (req, res) => {
  const { userId } = res.locals.auth as { userId: string };
  const id = String(req.params.id);

  const found = await prisma.advisory.findUnique({ where: { id } });
  if (!found || found.createdById !== userId) {
    res.status(404).json({ error: "Advisory not found" });
    return;
  }
  const flipped = await prisma.advisory.updateMany({
    where: { id, status: { in: ["DRAFT", "REJECTED"] } },
    data: { status: "PENDING_REVIEW", reviewNote: null },
  });
  if (flipped.count === 0) {
    res.status(409).json({ error: "Only a draft or a returned advisory can be sent for review" });
    return;
  }
  res.json(await prisma.advisory.findUnique({ where: { id } }));
});

// Author: throw away my draft (or one that was sent back)
advisoriesRouter.post("/:id/discard", requireAuth, requireRole("ADMIN", "SUPER_ADMIN"), async (req, res) => {
  const { userId } = res.locals.auth as { userId: string };
  const gone = await prisma.advisory.deleteMany({
    where: { id: String(req.params.id), createdById: userId, status: { in: ["DRAFT", "REJECTED"] } },
  });
  if (gone.count === 0) {
    res.status(404).json({ error: "Only your own draft can be discarded" });
    return;
  }
  res.json({ ok: true });
});

// Super Admin: publish or send back. People are notified only when it is published.
advisoriesRouter.post("/:id/review", requireAuth, requireRole("SUPER_ADMIN"), async (req, res) => {
  const { userId: reviewerId } = res.locals.auth as { userId: string };
  const id = String(req.params.id);
  const { action, note } = req.body ?? {};

  if (action !== "PUBLISH" && action !== "REJECT") {
    res.status(400).json({ error: "Action must be PUBLISH or REJECT" });
    return;
  }
  let text: string | null = null;
  if (note !== undefined && note !== null) {
    if (typeof note !== "string" || note.length > 300) {
      res.status(400).json({ error: "Note must be 300 characters or less" });
      return;
    }
    text = note.trim() || null;
  }
  if (action === "REJECT" && !text) {
    res.status(400).json({ error: "Write a short note so the author knows what to change" });
    return;
  }

  const found = await prisma.advisory.findUnique({ where: { id } });
  if (!found) {
    res.status(404).json({ error: "Advisory not found" });
    return;
  }
  if (action === "PUBLISH" && found.expiresAt && found.expiresAt.getTime() <= Date.now()) {
    res.status(409).json({ error: "The expiry date has passed. Send it back so the author can set a new one." });
    return;
  }

  const now = new Date();
  // Publish, notify and queue the texts in ONE transaction. The conditional update is what makes a repeated
  // publish request do nothing: only the first one finds the advisory still waiting for review.
  const decided = await prisma.$transaction(async (tx) => {
    const flipped = await tx.advisory.updateMany({
      where: { id, status: "PENDING_REVIEW" },
      data:
        action === "PUBLISH"
          ? { status: "PUBLISHED", publishedAt: now, reviewedById: reviewerId, reviewedAt: now, reviewNote: text }
          : { status: "REJECTED", reviewedById: reviewerId, reviewedAt: now, reviewNote: text },
    });
    if (flipped.count === 0) return null;
    const row = await tx.advisory.findUniqueOrThrow({ where: { id } });
    return { updated: row, notified: action === "PUBLISH" ? await notifyAudience(tx, row) : 0 };
  });
  if (!decided) {
    res.status(409).json({ error: "Only an advisory waiting for review can be decided" });
    return;
  }
  const { updated, notified } = decided;
  if (action === "PUBLISH") kickDispatch();

  // tell the author what happened (unless the Super Admin wrote it themselves)
  if (updated.createdById !== reviewerId) {
    await prisma.notification.create({
      data: {
        userId: updated.createdById,
        type: "SYSTEM",
        title: action === "PUBLISH" ? "Advisory published" : "Advisory sent back",
        body: action === "PUBLISH" ? `"${updated.title}" is now live.` : text ?? "",
      },
    });
  }

  res.json({ ...updated, notified });
});

// Super Admin: switch a published advisory off (people keep the notification they already got)
advisoriesRouter.patch("/:id/deactivate", requireAuth, requireRole("SUPER_ADMIN"), async (req, res) => {
  const id = String(req.params.id);
  const found = await prisma.advisory.findUnique({ where: { id } });
  if (!found) {
    res.status(404).json({ error: "Advisory not found" });
    return;
  }
  const updated = await prisma.advisory.update({ where: { id }, data: { active: false } });
  res.json(updated);
});