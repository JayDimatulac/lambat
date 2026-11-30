import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import type { Prisma, Role } from "@prisma/client";
import { prisma } from "../db";
import { requireAuth, requireRole } from "../middleware/auth";
import { MANUAL_TOPICS, TOPICS, draftAdvisory, type TopicId } from "../lib/advisoryDraft";
import { runDetectors } from "../lib/advisoryDetectors";

export const advisoryAiRouter = Router();

advisoryAiRouter.use(requireAuth, requireRole("ADMIN", "SUPER_ADMIN"));

// Admins need the Super Admin's permission to write advisories (same rule as POST /advisories)
async function mayWrite(userId: string, role: Role): Promise<boolean> {
  if (role === "SUPER_ADMIN") return true;
  const me = await prisma.user.findUnique({ where: { id: userId }, select: { canDraftAdvisories: true } });
  return !!me?.canDraftAdvisories;
}

// 15 AI calls per hour per person, so the AI bill can't run away
const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 15,
  keyGenerator: (_req, res) => (res.locals.auth as { userId: string }).userId,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many AI requests for now. Please try again later." },
});

// The topics an admin can pick from
advisoryAiRouter.get("/topics", (_req, res) => {
  res.json(MANUAL_TOPICS.map((t) => ({ id: t.id, label: t.label, hint: t.hint, audience: t.audience, severity: t.severity })));
});

// Manual AI help: the admin picks a topic (and may add a short note); the AI drafts the wording.
// The draft is saved as a DRAFT advisory that the admin can edit. Nothing is sent to anyone.
advisoryAiRouter.post("/draft", aiLimiter, async (req, res) => {
  const { userId, role } = res.locals.auth as { userId: string; role: Role };
  if (!(await mayWrite(userId, role))) {
    res.status(403).json({ error: "You don't have permission to write advisories" });
    return;
  }

  const topic = MANUAL_TOPICS.find((t) => t.id === req.body?.topic);
  if (!topic) {
    res.status(400).json({ error: "Choose a topic" });
    return;
  }
  let note: string | null = null;
  if (req.body?.note !== undefined && req.body?.note !== null) {
    if (typeof req.body.note !== "string") {
      res.status(400).json({ error: "Note must be text" });
      return;
    }
    note = req.body.note.replace(/\s+/g, " ").trim().slice(0, 200) || null;
  }
  if (topic.id === "GENERAL_REMINDER" && !note) {
    res.status(400).json({ error: "Write a short note about what the announcement is for" });
    return;
  }

  const draft = await draftAdvisory(topic, {}, note);
  const advisory = await prisma.advisory.create({
    data: {
      title: draft.title.en.slice(0, 120),
      body: draft.body.en.slice(0, 1000),
      titleFil: draft.title.fil.slice(0, 120),
      bodyFil: draft.body.fil.slice(0, 1000),
      severity: topic.severity,
      audience: topic.audience,
      status: "DRAFT",
      source: "AI",
      category: topic.id,
      reasoning: draft.why,
      createdById: userId,
    },
  });
  res.status(201).json({ ...advisory, draftSource: draft.source });
});

// Automatic suggestions: LAMBAT's own rules look at the data. Where something is found, the AI writes
// the wording and it is saved as a DRAFT for the admin to review. Where nothing is found, the reason is shown.
advisoryAiRouter.post("/suggestions", aiLimiter, async (_req, res) => {
  const { userId, role } = res.locals.auth as { userId: string; role: Role };
  if (!(await mayWrite(userId, role))) {
    res.status(403).json({ error: "You don't have permission to write advisories" });
    return;
  }

  const findings = await runDetectors();

  // do not suggest the same thing twice in a day
  const found = findings.filter((f) => f.found).map((f) => f.topic);
  const recent = found.length
    ? await prisma.advisory.findMany({
        where: {
          source: "AI",
          category: { in: found },
          createdAt: { gt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
          status: { in: ["DRAFT", "PENDING_REVIEW", "PUBLISHED"] },
        },
        select: { category: true },
      })
    : [];
  const already = new Set(recent.map((r) => r.category));

  const todo = findings.filter((f) => f.found && !already.has(f.topic));
  const created = await Promise.all(
    todo.map(async (f) => {
      const topic = TOPICS[f.topic];
      const draft = await draftAdvisory(topic, f.facts, null);
      return prisma.advisory.create({
        data: {
          title: draft.title.en.slice(0, 120),
          body: draft.body.en.slice(0, 1000),
          titleFil: draft.title.fil.slice(0, 120),
          bodyFil: draft.body.fil.slice(0, 1000),
          severity: topic.severity,
          audience: topic.audience,
          status: "DRAFT",
          source: "AI",
          category: topic.id as TopicId,
          reasoning: draft.why,
          facts: f.facts as Prisma.InputJsonObject,
          createdById: userId,
        },
      });
    }),
  );
  const madeFor = new Set(created.map((c) => c.category));

  res.json({
    created,
    findings: findings.map((f) => ({
      topic: f.topic,
      label: TOPICS[f.topic].label,
      found: f.found,
      created: madeFor.has(f.topic),
      message: f.found && already.has(f.topic) ? "Already suggested in the last 24 hours. Check your drafts." : f.message,
      facts: f.facts,
    })),
  });
});