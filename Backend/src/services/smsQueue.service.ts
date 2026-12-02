import type { AccountStatus, Prisma, PrismaClient, SmsStatus, SmsTrigger } from "@prisma/client";
import { prisma } from "../db";
import { liveSendReady, textbeeConfig, type TextbeeConfig } from "../config/textbee";
import { normalizePhPhone } from "../lib/phone";
import { expiryOf } from "../lib/catchExpiry";
import { SMS_WELCOME } from "../lib/smsTemplates";
import {
  createTextbeeClient,
  TextbeeError,
  type RemoteMessage,
  type TextbeeClient,
} from "./textbee.client";

// ONE shared service for every LAMBAT text: buyer approval, fisherfolk approval, published advisories,
// catch-timer alerts and the "save this number" welcome. Callers only ever call enqueueSms(). Nothing here
// is allowed to throw into a caller's approval, advisory or notification: sending happens later, in the SMS job.

type Db = PrismaClient | Prisma.TransactionClient;

// lower number = sent first
export const PRIORITY = {
  CATCH_EXPIRY: 10,
  APPROVAL: 20,
  ADVISORY_DANGER: 25,
  ADVISORY: 40,
  WELCOME: 60,
} as const;
const URGENT_BELOW = 30; // texts under this number may use the last sends of the day

const MAX_ATTEMPTS = 4;
const BACKOFF_MIN = [2, 10, 30]; // minutes before attempt 2, 3, 4
const STUCK_AFTER_MS = 2 * 60 * 1000; // a send that has not been confirmed after this is checked, never blindly repeated
const GATEWAY_DOWN_PAUSE_MIN = 30;
const QUOTA_PROBE_MIN = { daily: 60, monthly: 360 };
const SYNC_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;

const log = (...a: unknown[]) => console.log("[sms]", ...a);

// ---------------------------------------------------------------------------------------------
// 1. Queue a text
// ---------------------------------------------------------------------------------------------

export type SmsTarget = { id: string; mobile: string; smsOptIn: boolean; status: AccountStatus };

export type EnqueueItem = {
  trigger: SmsTrigger;
  user: SmsTarget;
  /** Unique for the event. The same event can never make two texts, however often it is retried. */
  dedupeKey: string;
  body: string;
  priority: number;
  /** After this moment the text is stale and is skipped instead of sent. */
  expiresAt?: Date | null;
  refType?: "catch" | "advisory" | "user";
  refId?: string;
  refMeta?: Prisma.InputJsonValue;
};

export type EnqueueResult = { queued: number; skipped: Record<string, number>; duplicates: number };

function eligibility(item: EnqueueItem): { ok: true; recipient: string } | { ok: false; reason: string; recipient: string } {
  const { user } = item;
  const recipient = normalizePhPhone(user.mobile);
  if (!user.smsOptIn) return { ok: false, reason: "no_consent", recipient: recipient ?? user.mobile };
  if (!recipient) return { ok: false, reason: "invalid_number", recipient: user.mobile };
  const allowed: AccountStatus[] = item.trigger === "WELCOME" ? ["ACTIVE", "PENDING"] : ["ACTIVE"];
  if (!allowed.includes(user.status)) return { ok: false, reason: "account_inactive", recipient };
  return { ok: true, recipient };
}

// Safe to call inside the same transaction as the approval / advisory / notification: it only inserts rows
// (ON CONFLICT DO NOTHING), it never calls TextBee and it never throws for a business reason.
export async function enqueueSms(db: Db, items: EnqueueItem[]): Promise<EnqueueResult> {
  const result: EnqueueResult = { queued: 0, skipped: {}, duplicates: 0 };
  const rows: Prisma.SmsMessageCreateManyInput[] = [];

  for (const item of items) {
    const e = eligibility(item);
    if (!e.ok) {
      result.skipped[e.reason] = (result.skipped[e.reason] ?? 0) + 1;
      // The welcome text is only ever tried once consent exists, so a skip leaves no row (a later opt-in must still work).
      if (item.trigger === "WELCOME") continue;
      rows.push({
        trigger: item.trigger, userId: item.user.id, recipient: e.recipient, body: item.body, dedupeKey: item.dedupeKey,
        priority: item.priority, status: "SKIPPED", skipReason: e.reason, refType: item.refType, refId: item.refId,
      });
      continue;
    }
    rows.push({
      trigger: item.trigger, userId: item.user.id, recipient: e.recipient, body: item.body, dedupeKey: item.dedupeKey,
      priority: item.priority, status: "QUEUED", expiresAt: item.expiresAt ?? null, refType: item.refType,
      refId: item.refId, refMeta: item.refMeta,
    });
  }
  if (rows.length === 0) return result;

  const created = await db.smsMessage.createMany({ data: rows, skipDuplicates: true });
  const queuedRows = rows.filter((r) => r.status === "QUEUED").length;
  // createMany only reports a total, so attribute what was inserted to queued texts first
  result.queued = Math.min(created.count, queuedRows);
  result.duplicates = rows.length - created.count;
  return result;
}

// The one-time "save this number as LAMBAT Alerts" text, sent when someone first turns SMS alerts on.
export function welcomeItem(user: SmsTarget): EnqueueItem {
  return {
    trigger: "WELCOME",
    user,
    dedupeKey: `welcome:${user.id}`,
    body: SMS_WELCOME,
    priority: PRIORITY.WELCOME,
    expiresAt: new Date(Date.now() + 7 * 24 * 3_600_000),
    refType: "user",
    refId: user.id,
  };
}

// Opt-out takes effect immediately: anything still waiting is dropped.
export async function cancelQueuedForUser(db: Db, userId: string, reason = "opted_out"): Promise<number> {
  const r = await db.smsMessage.updateMany({
    where: { userId, status: { in: ["QUEUED"] } },
    data: { status: "SKIPPED", skipReason: reason },
  });
  return r.count;
}

// Send soon after the request, without making the request wait. If it fails the next job run retries.
export function kickDispatch(): void {
  if (process.env.SMS_KICK === "off") return;
  setImmediate(() => {
    dispatchDue({ limit: 10 }).catch((e) => console.error("[sms] kick failed:", e instanceof Error ? e.message : e));
  });
}

// ---------------------------------------------------------------------------------------------
// 2. Check again just before sending
// ---------------------------------------------------------------------------------------------

type Queued = Awaited<ReturnType<typeof prisma.smsMessage.findFirstOrThrow>>;

// Returns null when the text should still go out, otherwise why it no longer applies.
async function stillApplies(m: Queued, now: Date, cfg: TextbeeConfig): Promise<string | null> {
  if (m.expiresAt && m.expiresAt.getTime() <= now.getTime()) return "stale";

  const user = m.userId
    ? await prisma.user.findUnique({
        where: { id: m.userId },
        select: { id: true, mobile: true, smsOptIn: true, status: true, verificationStatus: true },
      })
    : null;
  if (!user) return "user_missing";
  if (!user.smsOptIn) return "opted_out";
  const ok: AccountStatus[] = m.trigger === "WELCOME" ? ["ACTIVE", "PENDING"] : ["ACTIVE"];
  if (!ok.includes(user.status)) return "account_inactive";
  if (normalizePhPhone(user.mobile) !== m.recipient) return "number_changed";
  if (cfg.testNumbers.length > 0 && !cfg.testNumbers.includes(m.recipient)) return "test_mode_recipient";

  switch (m.trigger) {
    case "BUYER_APPROVED":
    case "FISHERFOLK_APPROVED":
      return user.verificationStatus === "APPROVED" ? null : "no_longer_approved";

    case "ADVISORY_PUBLISHED": {
      const a = m.refId ? await prisma.advisory.findUnique({ where: { id: m.refId } }) : null;
      if (!a || a.status !== "PUBLISHED" || !a.active) return "advisory_withdrawn";
      if (a.expiresAt && a.expiresAt.getTime() <= now.getTime()) return "advisory_expired";
      return null;
    }

    case "CATCH_EXPIRY": {
      const c = m.refId
        ? await prisma.catchBatch.findUnique({
            where: { id: m.refId },
            include: {
              species: { select: { l0Min: true, l0Max: true, histamine: true } },
              iceEvents: { select: { at: true, iceKg: true }, orderBy: { at: "asc" } },
            },
          })
        : null;
      if (!c) return "catch_missing";
      if (c.userId !== m.userId) return "not_owner";
      if (c.status !== "ACTIVE") return "catch_closed"; // sold, distributed, processed, discarded
      const x = expiryOf(c, c.iceEvents, c.species, now);
      if (!x.expiresAt) return "no_estimate";
      // the expiry this text was made for must still be the catch's expiry (more ice, or new shelf-life data, moves it)
      const meta = (m.refMeta ?? {}) as { expiresAt?: number };
      if (meta.expiresAt !== undefined && Math.floor(x.expiresAt.getTime() / 1000) !== meta.expiresAt) return "estimate_changed";
      if (!x.reached) return "estimate_changed";
      return null;
    }

    default:
      return null;
  }
}

// ---------------------------------------------------------------------------------------------
// 3. Plan limits (TextBee Free: 50 a day, 300 a month; sent and received both count)
// ---------------------------------------------------------------------------------------------

const startOfUtcDay = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
const startOfUtcMonth = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));

export async function quotaUsage(now: Date = new Date()) {
  const [day, month] = await Promise.all([
    prisma.smsMessage.count({ where: { acceptedAt: { gte: startOfUtcDay(now) } } }),
    prisma.smsMessage.count({ where: { acceptedAt: { gte: startOfUtcMonth(now) } } }),
  ]);
  return { day, month };
}

const QUOTA_KEY = "quota-block";

async function activeQuotaBlock(now: Date): Promise<{ scope: string; until: Date } | null> {
  const row = await prisma.smsGatewayState.findUnique({ where: { key: QUOTA_KEY } });
  const v = row?.value as { scope?: string; until?: string } | null;
  if (!v?.until) return null;
  const until = new Date(v.until);
  return until.getTime() > now.getTime() ? { scope: v.scope ?? "daily", until } : null;
}

async function setQuotaBlock(scope: "daily" | "monthly", until: Date) {
  const value = { scope, until: until.toISOString() };
  await prisma.smsGatewayState.createMany({ data: [{ key: QUOTA_KEY, value }], skipDuplicates: true });
  await prisma.smsGatewayState.updateMany({ where: { key: QUOTA_KEY }, data: { value } });
}

async function clearQuotaBlock() {
  await prisma.smsGatewayState.deleteMany({ where: { key: QUOTA_KEY } });
}

// ---------------------------------------------------------------------------------------------
// 4. Send what is waiting
// ---------------------------------------------------------------------------------------------

export type DispatchStats = {
  considered: number;
  sent: number;
  skipped: number;
  deferred: number;
  failed: number;
  unconfirmed: number;
  paused: string | null; // why nothing was sent at all, when that is the case
};

type DispatchOpts = { now?: Date; limit?: number; client?: TextbeeClient; cfg?: TextbeeConfig };

const backoff = (attempts: number, now: Date) =>
  new Date(now.getTime() + (BACKOFF_MIN[Math.min(attempts, BACKOFF_MIN.length) - 1] ?? 30) * 60_000);

function applyRemote(m: Queued, r: RemoteMessage, now: Date): Prisma.SmsMessageUpdateManyMutationInput & { providerMessageId?: string } {
  const base = { providerMessageId: r.id || m.providerMessageId || undefined, providerStatus: r.status ?? m.providerStatus };
  const date = (s: string | null) => (s ? new Date(s) : now);
  switch (r.status) {
    case "delivered":
      return { ...base, status: "DELIVERED", deliveredAt: date(r.deliveredAt), sentAt: m.sentAt ?? date(r.sentAt), errorCode: null, errorMessage: null, failedAt: null };
    case "failed":
      return { ...base, status: "FAILED", failedAt: date(r.failedAt), errorCode: r.errorCode ?? "FAILED", errorMessage: (r.errorMessage ?? "TextBee reported a failure").slice(0, 300) };
    case "sent":
      return { ...base, status: "SENT", sentAt: date(r.sentAt), errorCode: null, errorMessage: null, failedAt: null };
    default: // pending, dispatched, unknown: TextBee has it, the phone has not confirmed yet
      return { ...base, status: "SENT" };
  }
}

// Did a send that timed out actually reach TextBee? Look for it before ever sending again.
async function findRemote(client: TextbeeClient, m: Queued): Promise<RemoteMessage | null> {
  const since = new Date((m.attemptStartedAt ?? m.createdAt).getTime() - 60_000);
  const rows = await client.listMessages({ since, search: m.recipient, limit: 50 });
  return (
    rows.find(
      (r) =>
        (r.message ?? "").trim() === m.body.trim() &&
        normalizePhPhone(r.recipient ?? "") === m.recipient &&
        (!r.createdAt || new Date(r.createdAt).getTime() >= since.getTime()),
    ) ?? null
  );
}

async function adopt(m: Queued, r: RemoteMessage, now: Date) {
  const patch = applyRemote(m, r, now);
  await prisma.smsMessage.update({
    where: { id: m.id },
    data: {
      ...patch,
      providerBatchId: r.batchId ?? m.providerBatchId,
      acceptedAt: m.acceptedAt ?? now,
      lockedAt: null,
    } as Prisma.SmsMessageUpdateInput,
  });
}

export async function dispatchDue(opts: DispatchOpts = {}): Promise<DispatchStats> {
  const now = opts.now ?? new Date();
  const cfg = opts.cfg ?? textbeeConfig();
  const stats: DispatchStats = { considered: 0, sent: 0, skipped: 0, deferred: 0, failed: 0, unconfirmed: 0, paused: null };

  if (!liveSendReady(cfg)) {
    stats.paused = "TEXTBEE_API_KEY and TEXTBEE_DEVICE_ID are not set";
    log("live sending is on but the TextBee key or device is missing: texts wait in the queue");
    return stats;
  }
  const client = opts.client ?? createTextbeeClient(cfg);

  if (!cfg.dryRun) {
    const block = await activeQuotaBlock(now);
    if (block) {
      stats.paused = `TextBee ${block.scope} limit reached, retrying after ${block.until.toISOString()}`;
      return stats;
    }
  }

  const due = await prisma.smsMessage.findMany({
    where: { status: "QUEUED", nextAttemptAt: { lte: now } },
    orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
    take: opts.limit ?? 20,
  });
  const used = cfg.dryRun ? { day: 0, month: 0 } : await quotaUsage(now);

  for (const m of due) {
    stats.considered++;

    // a. does it still apply?
    const why = await stillApplies(m, now, cfg);
    if (why) {
      const r = await prisma.smsMessage.updateMany({ where: { id: m.id, status: "QUEUED" }, data: { status: "SKIPPED", skipReason: why } });
      if (r.count) stats.skipped++;
      continue;
    }

    // b. is there room in the plan? Urgent texts may use the reserve, the rest may not.
    if (!cfg.dryRun) {
      const reserve = m.priority < URGENT_BELOW ? 0 : cfg.urgentReserve;
      if (used.day >= cfg.dailyLimit - reserve || used.month >= cfg.monthlyLimit - reserve) {
        stats.deferred++;
        stats.paused = used.month >= cfg.monthlyLimit - reserve ? "monthly limit" : "daily limit";
        if (m.priority < URGENT_BELOW) break; // urgent text blocked: everything behind it is blocked too
        continue;
      }
    }

    // c. claim it. Only one worker can win this update, so overlapping jobs never send the same text twice.
    const claimed = await prisma.smsMessage.updateMany({
      where: { id: m.id, status: "QUEUED", nextAttemptAt: { lte: now } },
      data: { status: "SENDING", lockedAt: now, attemptStartedAt: now, attempts: { increment: 1 } },
    });
    if (claimed.count === 0) continue;
    const attempts = m.attempts + 1;

    // d. dry run: log it and stop (nothing is sent, nothing counts toward the plan)
    if (cfg.dryRun) {
      log(`DRY RUN ${m.trigger} to ${m.recipient}: ${m.body}`);
      await prisma.smsMessage.update({ where: { id: m.id }, data: { status: "SENT", sentAt: now, providerStatus: "dry_run", lockedAt: null } });
      stats.sent++;
      continue;
    }

    // e. send
    try {
      const out = await client.sendSms({ to: m.recipient, message: m.body });
      await prisma.smsMessage.update({
        where: { id: m.id },
        data: {
          status: "SENT",
          acceptedAt: now,
          providerBatchId: out.batchId,
          providerMessageId: out.messageId,
          providerStatus: "accepted",
          errorCode: out.warning ? "WARNING" : null,
          errorMessage: out.warning,
          lockedAt: null,
        },
      });
      used.day++;
      used.month++;
      stats.sent++;
      await clearQuotaBlock();
    } catch (e) {
      if (!(e instanceof TextbeeError)) throw e;

      if (e.status === 429) {
        // Plan limit. Not the message's fault: put it back, do not count the attempt, pause until the next probe.
        const body = JSON.stringify((e.failure.kind === "http" ? e.failure.body : "") ?? "");
        const scope = /month/i.test(body) ? "monthly" : "daily";
        const until = new Date(now.getTime() + QUOTA_PROBE_MIN[scope] * 60_000);
        await setQuotaBlock(scope, until);
        await prisma.smsMessage.update({
          where: { id: m.id },
          data: { status: "QUEUED", attempts: { decrement: 1 }, nextAttemptAt: until, lockedAt: null, errorCode: "QUOTA", errorMessage: e.message.slice(0, 300) },
        });
        stats.deferred++;
        stats.paused = `${scope} limit`;
        log(`TextBee ${scope} limit reached: pausing until ${until.toISOString()}`);
        break;
      }

      if (e.ambiguous) {
        // Timeout, broken connection or a 5xx: TextBee MAY have accepted it. Check, and never just send again.
        let remote: RemoteMessage | null = null;
        try { remote = await findRemote(client, m); } catch { /* TextBee is not answering either: leave it for the next run */ }
        if (remote) {
          await adopt(m, remote, now);
          stats.sent++;
        } else {
          await prisma.smsMessage.update({
            where: { id: m.id },
            data: { errorCode: e.failure.kind.toUpperCase(), errorMessage: e.message.slice(0, 300) },
          });
          stats.unconfirmed++;
        }
        continue;
      }

      // TextBee answered with a clear refusal
      const status = e.status ?? 0;
      const gatewayProblem = status === 401 || status === 403 || /device|api key|email|verify/i.test(e.message);
      if (gatewayProblem) {
        // The gateway is not set up or the phone is off: the text is fine. Wait, without using up its attempts.
        await prisma.smsMessage.update({
          where: { id: m.id },
          data: {
            status: "QUEUED", attempts: { decrement: 1 }, lockedAt: null,
            nextAttemptAt: new Date(now.getTime() + GATEWAY_DOWN_PAUSE_MIN * 60_000),
            errorCode: `HTTP_${status}`, errorMessage: e.message.slice(0, 300),
          },
        });
        stats.deferred++;
        stats.paused = "gateway problem";
        log("TextBee gateway problem:", e.message);
        break;
      }
      if (attempts >= MAX_ATTEMPTS) {
        await prisma.smsMessage.update({
          where: { id: m.id },
          data: { status: "FAILED", failedAt: now, lockedAt: null, errorCode: `HTTP_${status}`, errorMessage: e.message.slice(0, 300) },
        });
        stats.failed++;
      } else {
        await prisma.smsMessage.update({
          where: { id: m.id },
          data: { status: "QUEUED", lockedAt: null, nextAttemptAt: backoff(attempts, now), errorCode: `HTTP_${status}`, errorMessage: e.message.slice(0, 300) },
        });
        stats.deferred++;
      }
    }
  }
  return stats;
}

// ---------------------------------------------------------------------------------------------
// 5. Sends that were never confirmed (timeout, crash, restart)
// ---------------------------------------------------------------------------------------------

// A text left in SENDING means we asked TextBee and never saw the answer. Ask TextBee about it.
// Found -> keep it as sent (no second text). Not found after a couple of minutes -> it never arrived, so queue it again.
export async function reconcileStuck(opts: { now?: Date; client?: TextbeeClient; cfg?: TextbeeConfig } = {}): Promise<{ adopted: number; requeued: number; failed: number }> {
  const now = opts.now ?? new Date();
  const cfg = opts.cfg ?? textbeeConfig();
  const out = { adopted: 0, requeued: 0, failed: 0 };
  if (cfg.dryRun || !liveSendReady(cfg)) return out;
  const client = opts.client ?? createTextbeeClient(cfg);

  const stuck = await prisma.smsMessage.findMany({
    where: { status: "SENDING", lockedAt: { lte: new Date(now.getTime() - STUCK_AFTER_MS) } },
    take: 50,
  });
  for (const m of stuck) {
    let remote: RemoteMessage | null;
    try {
      remote = await findRemote(client, m);
    } catch {
      continue; // cannot tell: do not guess, do not resend
    }
    if (remote) {
      await adopt(m, remote, now);
      out.adopted++;
    } else if (m.attempts >= MAX_ATTEMPTS) {
      await prisma.smsMessage.update({
        where: { id: m.id },
        data: { status: "FAILED", failedAt: now, lockedAt: null, errorCode: "UNCONFIRMED", errorMessage: "TextBee never confirmed this text" },
      });
      out.failed++;
    } else {
      await prisma.smsMessage.update({ where: { id: m.id }, data: { status: "QUEUED", lockedAt: null, nextAttemptAt: now } });
      out.requeued++;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// 6. Follow delivery (polling, as a backup to the webhook)
// ---------------------------------------------------------------------------------------------

export async function syncDeliveryStatus(opts: { now?: Date; client?: TextbeeClient; cfg?: TextbeeConfig } = {}): Promise<number> {
  const now = opts.now ?? new Date();
  const cfg = opts.cfg ?? textbeeConfig();
  if (cfg.dryRun || !liveSendReady(cfg)) return 0;
  const client = opts.client ?? createTextbeeClient(cfg);

  const open = await prisma.smsMessage.findMany({
    where: { status: "SENT", acceptedAt: { gte: new Date(now.getTime() - SYNC_WINDOW_MS) }, NOT: { providerStatus: "dry_run" } },
    orderBy: { updatedAt: "asc" },
    take: 60,
  });
  let changed = 0;
  const batches = new Map<string, Queued[]>();
  for (const m of open) {
    if (m.providerBatchId) batches.set(m.providerBatchId, [...(batches.get(m.providerBatchId) ?? []), m]);
  }
  for (const [batchId, rows] of [...batches].slice(0, 30)) {
    let remote: RemoteMessage[];
    try {
      remote = await client.listMessages({ batchId });
    } catch {
      continue;
    }
    for (const m of rows) {
      const r = remote.find((x) => normalizePhPhone(x.recipient ?? "") === m.recipient);
      if (!r) continue;
      const patch = applyRemote(m, r, now);
      if (patch.status !== m.status || patch.providerStatus !== m.providerStatus) {
        await prisma.smsMessage.update({ where: { id: m.id }, data: patch as Prisma.SmsMessageUpdateInput });
        changed++;
      }
    }
  }
  return changed;
}

// ---------------------------------------------------------------------------------------------
// 7. TextBee webhooks (MESSAGE_SENT / MESSAGE_DELIVERED / MESSAGE_FAILED)
// ---------------------------------------------------------------------------------------------

const EVENT_STATUS: Record<string, string> = {
  MESSAGE_SENT: "sent",
  MESSAGE_DELIVERED: "delivered",
  MESSAGE_FAILED: "failed",
};

export type WebhookOutcome = "duplicate" | "ignored" | "updated" | "unmatched";

export async function applyWebhookEvent(p: Record<string, any>, now: Date = new Date()): Promise<WebhookOutcome> {
  const key = typeof p.idempotencyKey === "string" ? p.idempotencyKey : null;
  if (key) {
    try {
      await prisma.textbeeWebhookEvent.create({ data: { idempotencyKey: key } });
    } catch (e: any) {
      if (e?.code === "P2002") return "duplicate"; // TextBee retried a delivery we already handled
      throw e;
    }
  }
  const status = EVENT_STATUS[String(p.webhookEvent ?? "")];
  if (!status) return "ignored";

  const smsId = typeof p.smsId === "string" ? p.smsId : null;
  const batchId = typeof p.smsBatchId === "string" ? p.smsBatchId : null;
  const recipient = normalizePhPhone(String(p.recipient ?? ""));

  let m: Queued | null = null;
  if (smsId) m = await prisma.smsMessage.findFirst({ where: { providerMessageId: smsId } });
  if (!m && batchId) m = await prisma.smsMessage.findFirst({ where: { providerBatchId: batchId, ...(recipient ? { recipient } : {}) } });
  if (!m && recipient && typeof p.message === "string") {
    m = await prisma.smsMessage.findFirst({
      where: { recipient, body: p.message, status: { in: ["SENT", "SENDING", "FAILED"] } },
      orderBy: { createdAt: "desc" },
    });
  }
  if (!m) return "unmatched";
  if (m.status === "DELIVERED") return "ignored"; // never step back from delivered

  const patch = applyRemote(
    m,
    {
      id: smsId ?? "",
      batchId,
      recipient: recipient,
      message: null,
      status,
      errorCode: p.errorCode ?? null,
      errorMessage: p.errorMessage ?? null,
      createdAt: null,
      sentAt: p.sentAt ?? null,
      deliveredAt: p.deliveredAt ?? null,
      failedAt: p.failedAt ?? null,
    },
    now,
  );
  await prisma.smsMessage.update({
    where: { id: m.id },
    data: { ...patch, providerBatchId: batchId ?? m.providerBatchId, acceptedAt: m.acceptedAt ?? now, lockedAt: null } as Prisma.SmsMessageUpdateInput,
  });
  return "updated";
}

// ---------------------------------------------------------------------------------------------
// 8. For the admin screen
// ---------------------------------------------------------------------------------------------

export async function smsOverview(now: Date = new Date()) {
  const cfg = textbeeConfig();
  const [byStatus, usage, recent, block] = await Promise.all([
    prisma.smsMessage.groupBy({ by: ["status"], _count: { _all: true } }),
    quotaUsage(now),
    prisma.smsMessage.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true, trigger: true, recipient: true, body: true, status: true, skipReason: true, providerStatus: true,
        providerBatchId: true, providerMessageId: true, errorCode: true, errorMessage: true, attempts: true,
        createdAt: true, acceptedAt: true, sentAt: true, deliveredAt: true, failedAt: true,
      },
    }),
    activeQuotaBlock(now),
  ]);
  return {
    mode: cfg.dryRun ? "dry-run" : cfg.testNumbers.length ? "live-test" : "live",
    configured: liveSendReady(cfg),
    limits: { daily: cfg.dailyLimit, monthly: cfg.monthlyLimit, reserve: cfg.urgentReserve },
    usage,
    pausedUntil: block?.until ?? null,
    counts: Object.fromEntries(byStatus.map((r) => [r.status as SmsStatus, r._count._all])),
    recent: recent.map((r) => ({ ...r, recipient: r.recipient.replace(/^(\+63\d{3})\d{4}(\d{3})$/, "$1****$2") })),
  };
}
