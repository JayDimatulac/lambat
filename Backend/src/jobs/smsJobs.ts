import { prisma } from "../db";
import { raiseExpiryAlerts } from "../services/expiryAlerts";
import { dispatchDue, reconcileStuck, syncDeliveryStatus } from "../services/smsQueue.service";
import type { TextbeeClient } from "../services/textbee.client";
import type { TextbeeConfig } from "../config/textbee";

const LEASE_KEY = "sms-job-lease";
const LEASE_MS = 5 * 60 * 1000;

// A lease row instead of a database lock: it also works through Supabase's transaction pooler.
// Two job runs (a restart, a slow run, two servers) can never work at the same time.
async function acquireLease(now: Date): Promise<boolean> {
  // createMany + skipDuplicates (ON CONFLICT DO NOTHING): two runs creating the row at once cannot collide
  await prisma.smsGatewayState.createMany({ data: [{ key: LEASE_KEY, leaseUntil: new Date(0) }], skipDuplicates: true });
  const r = await prisma.smsGatewayState.updateMany({
    where: { key: LEASE_KEY, OR: [{ leaseUntil: null }, { leaseUntil: { lte: now } }] },
    data: { leaseUntil: new Date(now.getTime() + LEASE_MS) },
  });
  return r.count === 1;
}
const releaseLease = () => prisma.smsGatewayState.updateMany({ where: { key: LEASE_KEY }, data: { leaseUntil: new Date(0) } });

export type JobReport =
  | { ran: false; reason: "already_running" }
  | {
      ran: true;
      expiry: { checked: number; alerted: number };
      reconciled: { adopted: number; requeued: number; failed: number };
      dispatch: Awaited<ReturnType<typeof dispatchDue>>;
      statusUpdates: number;
    };

// The whole SMS job, in this order:
//   1. find catches whose estimated window ended (in-app notice + queued text)
//   2. settle texts left in doubt by a timeout or restart (look them up, never resend blindly)
//   3. send what is waiting, within the TextBee plan limits
//   4. follow delivery status
export async function runSmsJobs(opts: { now?: Date; client?: TextbeeClient; cfg?: TextbeeConfig } = {}): Promise<JobReport> {
  const now = opts.now ?? new Date();
  if (!(await acquireLease(now))) return { ran: false, reason: "already_running" };
  try {
    const expiry = await raiseExpiryAlerts(now);
    const reconciled = await reconcileStuck(opts);
    const dispatch = await dispatchDue({ ...opts, limit: 50 });
    const statusUpdates = await syncDeliveryStatus(opts);
    return { ran: true, expiry, reconciled, dispatch, statusUpdates };
  } finally {
    await releaseLease().catch(() => undefined);
  }
}

// Optional timer inside the API process (local development, or any server that stays awake).
// The cron endpoint /api/internal/sms-run does the same job for hosts that sleep.
export function startSmsScheduler(): void {
  if (process.env.SMS_SCHEDULER === "off" || process.env.NODE_ENV === "test") return;
  const every = Math.max(30, Number(process.env.SMS_JOB_INTERVAL_SECONDS) || 120) * 1000;
  const tick = () =>
    runSmsJobs()
      .then((r) => {
        if (r.ran && (r.expiry.alerted || r.dispatch.sent || r.dispatch.failed)) console.log("[sms job]", JSON.stringify(r));
      })
      .catch((e) => console.error("[sms job] failed:", e instanceof Error ? e.message : e));
  setTimeout(tick, 10_000).unref();
  setInterval(tick, every).unref();
  console.log(`SMS job scheduled every ${every / 1000}s`);
}
