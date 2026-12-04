import { Router } from "express";
import bcrypt from "bcrypt";
import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import type { Prisma, User } from "@prisma/client";
import { prisma } from "../db";
import { signToken } from "../lib/jwt";
import { requireAuth, requireRole } from "../middleware/auth";
import { cancelQueuedForUser, enqueueSms, kickDispatch, welcomeItem } from "../services/smsQueue.service";

export const authRouter = Router();

// 09171234567, +639171234567 and 639171234567 all become 09171234567
export function normalizeMobile(input: unknown): string | null {
  if (typeof input !== "string") return null;
  let m = input.replace(/[\s\-()]/g, "");
  if (m.startsWith("+63")) m = "0" + m.slice(3);
  else if (m.startsWith("63") && m.length === 12) m = "0" + m.slice(2);
  return /^09\d{9}$/.test(m) ? m : null;
}

function optional(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

// role-specific details the app sends (boat, gear, address...). Must be a small plain object.
function readProfile(
  v: unknown
): { ok: true; value: Prisma.InputJsonObject | undefined } | { ok: false } {
  if (v === undefined || v === null) return { ok: true, value: undefined };
  if (typeof v !== "object" || Array.isArray(v)) return { ok: false };
  if (JSON.stringify(v).length > 2000) return { ok: false };
  return { ok: true, value: v as Prisma.InputJsonObject };
}

// never send the password hash to the browser
function publicUser(user: User) {
  const { passwordHash, ...rest } = user;
  return rest;
}

authRouter.post("/register", async (req, res) => {
  const body = req.body ?? {};
  const { role, name, mobile, barangay, password } = body;

  if (role !== "FISHERFOLK" && role !== "BUYER") {
    res.status(400).json({ error: "Role must be FISHERFOLK or BUYER" });
    return;
  }
  const cleanMobile = normalizeMobile(mobile);
  if (!cleanMobile) {
    res.status(400).json({ error: "Enter a valid mobile number, like 09171234567" });
    return;
  }
  if (typeof name !== "string" || name.trim().length < 2) {
    res.status(400).json({ error: "Enter your name" });
    return;
  }
  if (typeof barangay !== "string" || !barangay.trim()) {
    res.status(400).json({ error: "Enter your barangay" });
    return;
  }
  if (typeof password !== "string" || password.length < 8 || password.length > 72) {
    res.status(400).json({ error: "Password must be 8 to 72 characters" });
    return;
  }
  const businessName = optional(body.businessName);
  if (role === "BUYER" && !businessName) {
    res.status(400).json({ error: "Enter your business name" });
    return;
  }
  const profile = readProfile(body.profile);
  if (!profile.ok) {
    res.status(400).json({ error: "Invalid profile details" });
    return;
  }

  const email = optional(body.email);
  // SMS alerts are opt-in: off unless the person ticked the box
  const smsOptIn = body.smsOptIn === true;

  const mobileTaken = await prisma.user.findUnique({ where: { mobile: cleanMobile } });
  if (mobileTaken) {
    res.status(409).json({ error: "This mobile number is already registered" });
    return;
  }
  if (email) {
    const emailTaken = await prisma.user.findUnique({ where: { email } });
    if (emailTaken) {
      res.status(409).json({ error: "This email is already registered" });
      return;
    }
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      role,
      status: role === "BUYER" ? "PENDING" : "ACTIVE",
      // buyers are reviewed straight away; fisherfolk can log catches now and send proof later
      verificationStatus: role === "BUYER" ? "PENDING" : "NOT_SUBMITTED",
      name: name.trim(),
      mobile: cleanMobile,
      email,
      barangay: barangay.trim(),
      passwordHash,
      boatOrGear: role === "FISHERFOLK" ? optional(body.boatOrGear) : null,
      fishingArea: role === "FISHERFOLK" ? optional(body.fishingArea) : null,
      businessName: role === "BUYER" ? businessName : null,
      buyerType: role === "BUYER" ? optional(body.buyerType) : null,
      profile: profile.value,
      smsOptIn,
      smsOptInAt: smsOptIn ? new Date() : null,
    },
  });

  // the one-time "save this number as LAMBAT Alerts" text. It must never get in the way of registering.
  if (smsOptIn) {
    try {
      await enqueueSms(prisma, [welcomeItem(user)]);
      kickDispatch();
    } catch (e) {
      console.error("Welcome SMS not queued:", e instanceof Error ? e.message : e);
    }
  }

  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

// Failed logins are also counted per mobile number, so guessing one account from many IPs is slowed too.
// Only failures count: a correct login is never held against the person.
const loginByMobileLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.LOGIN_FAIL_LIMIT) || (process.env.NODE_ENV === "production" ? 10 : 1000),
  skipSuccessfulRequests: true,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: (req) => normalizeMobile(req.body?.mobile) ?? ipKeyGenerator(req.ip ?? ""),
  message: { error: "Too many failed attempts for this number. Please try again in a few minutes." },
});

// A real bcrypt hash to compare against when the number is unknown, so a miss takes as long as a hit.
const DUMMY_HASH = bcrypt.hashSync("lambat-not-a-real-password", 10);

authRouter.post("/login", loginByMobileLimiter, async (req, res) => {
  const { mobile, password } = req.body ?? {};
  const cleanMobile = normalizeMobile(mobile);

  const user = cleanMobile
    ? await prisma.user.findUnique({ where: { mobile: cleanMobile } })
    : null;
  const passwordMatches =
    typeof password === "string"
      ? await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH)
      : false;
  const passwordOk = !!user && passwordMatches;

  if (!user || !passwordOk) {
    res.status(401).json({ error: "Wrong mobile number or password" });
    return;
  }
  if (user.status === "SUSPENDED") {
    res.status(403).json({ error: "This account is suspended" });
    return;
  }

  // a declined buyer can still log in, to read why and to apply again
  res.json({ token: signToken(user), user: publicUser(user) });
});

authRouter.get("/me", requireAuth, async (_req, res) => {
  const { userId } = res.locals.auth as { userId: string };
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.status === "SUSPENDED") {
    res.status(401).json({ error: "Account not available" });
    return;
  }
  res.json({ user: publicUser(user) });
});

// A declined buyer fixes their details and applies again
authRouter.patch("/reapply", requireAuth, requireRole("BUYER"), async (req, res) => {
  const { userId } = res.locals.auth as { userId: string };
  const body = req.body ?? {};

  const me = await prisma.user.findUnique({ where: { id: userId } });
  // a declined buyer, or one an admin asked to fix something
  if (!me || (me.status !== "REJECTED" && me.verificationStatus !== "NEEDS_CORRECTION")) {
    res.status(409).json({ error: "Only a declined application can be sent again" });
    return;
  }
  const businessName = optional(body.businessName);
  if (!businessName) {
    res.status(400).json({ error: "Enter your business name" });
    return;
  }
  const profile = readProfile(body.profile);
  if (!profile.ok) {
    res.status(400).json({ error: "Invalid profile details" });
    return;
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      businessName,
      buyerType: optional(body.buyerType),
      profile: profile.value,
      status: "PENDING",
      verificationStatus: "PENDING",
      statusNote: null,
    },
  });

  res.json({ user: publicUser(updated) });
});
function cleanLine(v: unknown, max: number): string | null {
  return typeof v === "string" && v.trim() && v.trim().length <= max ? v.trim() : null;
}

// Edit my own details. The mobile number can't be changed here because it is how people log in.
authRouter.patch("/me", requireAuth, async (req, res) => {
  const { userId } = res.locals.auth as { userId: string };
  const body = req.body ?? {};

  const me = await prisma.user.findUnique({ where: { id: userId } });
  if (!me) {
    res.status(401).json({ error: "Account not available" });
    return;
  }

  const data: Prisma.UserUpdateInput = {};

  if (body.name !== undefined) {
    const v = cleanLine(body.name, 80);
    if (!v || v.length < 2) {
      res.status(400).json({ error: "Enter your name" });
      return;
    }
    data.name = v;
  }
  if (body.barangay !== undefined) {
    const v = cleanLine(body.barangay, 80);
    if (!v) {
      res.status(400).json({ error: "Enter your barangay" });
      return;
    }
    data.barangay = v;
  }
  if (body.email !== undefined) {
    if (body.email === null || body.email === "") {
      data.email = null;
    } else {
      const v = cleanLine(body.email, 120);
      if (!v || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
        res.status(400).json({ error: "That does not look like an email" });
        return;
      }
      const taken = await prisma.user.findUnique({ where: { email: v } });
      if (taken && taken.id !== userId) {
        res.status(409).json({ error: "This email is already registered" });
        return;
      }
      data.email = v;
    }
  }
  if (me.role === "FISHERFOLK") {
    for (const field of ["boatOrGear", "fishingArea"] as const) {
      if (body[field] === undefined) continue;
      if (body[field] === null || body[field] === "") {
        data[field] = null;
      } else {
        const v = cleanLine(body[field], 80);
        if (!v) {
          res.status(400).json({ error: "That text is too long" });
          return;
        }
        data[field] = v;
      }
    }
  }
  if (me.role === "BUYER") {
    if (body.businessName !== undefined) {
      const v = cleanLine(body.businessName, 80);
      if (!v) {
        res.status(400).json({ error: "Enter your business name" });
        return;
      }
      data.businessName = v;
    }
    if (body.buyerType !== undefined) {
      const v = cleanLine(body.buyerType, 40);
      if (!v) {
        res.status(400).json({ error: "Choose a buyer type" });
        return;
      }
      data.buyerType = v;
    }
  }
  if (body.profile !== undefined) {
    const p = readProfile(body.profile);
    if (!p.ok) {
      res.status(400).json({ error: "Invalid profile details" });
      return;
    }
    if (p.value) data.profile = p.value;
  }

  // SMS alerts on or off (settings screen)
  let smsChange: "on" | "off" | null = null;
  if (body.smsOptIn !== undefined) {
    if (typeof body.smsOptIn !== "boolean") {
      res.status(400).json({ error: "smsOptIn must be true or false" });
      return;
    }
    if (body.smsOptIn !== me.smsOptIn) {
      data.smsOptIn = body.smsOptIn;
      if (body.smsOptIn) { data.smsOptInAt = new Date(); data.smsOptOutAt = null; smsChange = "on"; }
      else { data.smsOptOutAt = new Date(); smsChange = "off"; }
    }
  }

  if (Object.keys(data).length === 0) {
    // asking for the setting it already has is not an error
    if (body.smsOptIn !== undefined) { res.json({ user: publicUser(me) }); return; }
    res.status(400).json({ error: "Nothing to change" });
    return;
  }

  const updated = await prisma.user.update({ where: { id: userId }, data });
  if (smsChange === "off") {
    // an opt-out is respected at once: texts still waiting are dropped
    await cancelQueuedForUser(prisma, userId).catch((e) => console.error("SMS cancel failed:", e));
  } else if (smsChange === "on") {
    try {
      await enqueueSms(prisma, [welcomeItem(updated)]); // once per person (unique key), so switching on again does not repeat it
      kickDispatch();
    } catch (e) {
      console.error("Welcome SMS not queued:", e instanceof Error ? e.message : e);
    }
  }
  res.json({ user: publicUser(updated) });
});

// Change my password. A wrong current password is a 400 on purpose: a 401 would log the person out in the app.
authRouter.post("/change-password", requireAuth, async (req, res) => {
  const { userId } = res.locals.auth as { userId: string };
  const { currentPassword, newPassword } = req.body ?? {};

  if (typeof currentPassword !== "string" || typeof newPassword !== "string") {
    res.status(400).json({ error: "Enter your current and new password" });
    return;
  }
  if (newPassword.length < 8 || newPassword.length > 72) {
    res.status(400).json({ error: "The new password must be 8 to 72 characters" });
    return;
  }
  if (newPassword === currentPassword) {
    res.status(400).json({ error: "Choose a different password from the current one" });
    return;
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    res.status(400).json({ error: "Your current password is wrong" });
    return;
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await bcrypt.hash(newPassword, 10), passwordChangedAt: new Date() },
  });

  // this device gets a fresh token; every older one stops working
  res.json({ token: signToken(updated), user: publicUser(updated) });
});

const PROOF_TYPES = ["FISHR_REGISTRATION", "LGU_CONFIRMATION", "OTHER"];

// Send my application for admin review.
// Fisherfolk give one proof (registration number, or who at the local fisheries office confirms them).
// Buyers fix their details with PATCH /me, then call this again after "needs correction".
authRouter.post("/verification", requireAuth, async (req, res) => {
  const { userId, role } = res.locals.auth as { userId: string; role: string };
  if (role !== "FISHERFOLK" && role !== "BUYER") {
    res.status(403).json({ error: "You don't have access to this" });
    return;
  }
  const me = await prisma.user.findUnique({ where: { id: userId } });
  if (!me || me.status === "SUSPENDED") {
    res.status(401).json({ error: "Account not available" });
    return;
  }

  const allowed = role === "FISHERFOLK" ? ["NOT_SUBMITTED", "NEEDS_CORRECTION", "REJECTED"] : ["NEEDS_CORRECTION"];
  if (!allowed.includes(me.verificationStatus)) {
    res.status(409).json({ error: "Your application is already pending or approved, or must be sent from the apply-again screen" });
    return;
  }

  let profile: Prisma.InputJsonObject | undefined;
  if (role === "FISHERFOLK") {
    const { proofType, proofRef } = req.body ?? {};
    if (typeof proofType !== "string" || !PROOF_TYPES.includes(proofType)) {
      res.status(400).json({ error: "Choose what kind of proof you are sending" });
      return;
    }
    const ref = cleanLine(proofRef, 80);
    if (!ref) {
      res.status(400).json({ error: "Enter your registration number, or the name of the office or person who can confirm you" });
      return;
    }
    const old =
      me.profile && typeof me.profile === "object" && !Array.isArray(me.profile)
        ? (me.profile as Prisma.InputJsonObject)
        : {};
    profile = { ...old, verification: { proofType, proofRef: ref, submittedAt: new Date().toISOString() } };
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { verificationStatus: "PENDING", statusNote: null, ...(profile ? { profile } : {}) },
  });
  res.json({ user: publicUser(updated) });
});