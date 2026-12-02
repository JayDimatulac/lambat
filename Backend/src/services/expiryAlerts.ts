import { prisma } from "../db";
import { expiryOf } from "../lib/catchExpiry";
import { smsCatchExpiry, speciesLabel } from "../lib/smsTemplates";
import { enqueueSms, PRIORITY } from "./smsQueue.service";

// A catch alert older than this is no longer useful as a text (the in-app notice stays).
export const EXPIRY_ALERT_STALE_HOURS = 12;

const catchInclude = {
  species: { select: { englishName: true, localNames: true, l0Min: true, l0Max: true, histamine: true } },
  iceEvents: { select: { at: true, iceKg: true }, orderBy: { at: "asc" as const } },
  user: { select: { id: true, mobile: true, smsOptIn: true, status: true } },
};

// Runs from the scheduled SMS job, on the server, so it works when the fisherfolk has closed LAMBAT or has no internet.
// For every ACTIVE catch whose estimated window has ended: one in-app notification and one queued text, once.
// The latest catch status and the latest expiry are read fresh, so a sold catch, or one that got more ice, is skipped.
export async function raiseExpiryAlerts(now: Date = new Date()): Promise<{ checked: number; alerted: number }> {
  const catches = await prisma.catchBatch.findMany({ where: { status: "ACTIVE" }, include: catchInclude });
  let alerted = 0;

  for (const c of catches) {
    const x = expiryOf(c, c.iceEvents, c.species, now);
    if (!x.expiresAt || !x.reached) continue;

    const made = await prisma.$transaction(async (tx) => {
      // read it again inside the transaction: it may have been sold or iced a moment ago
      const fresh = await tx.catchBatch.findUnique({ where: { id: c.id }, include: catchInclude });
      if (!fresh || fresh.status !== "ACTIVE") return false;
      const fx = expiryOf(fresh, fresh.iceEvents, fresh.species, now);
      if (!fx.expiresAt || !fx.reached) return false;

      // One alert per catch and expiry instant. Ice added before the instant moves it (a new, later alert);
      // ice added after it changes nothing, so it can never cause a second alert.
      const expiryKey = Math.floor(fx.expiresAt.getTime() / 1000);
      const key = `expiry:${fresh.id}:${expiryKey}`;
      const n = await tx.notification.createMany({
        skipDuplicates: true,
        data: [{
          userId: fresh.userId,
          type: "HIGH_RISK",
          catchId: fresh.id,
          dedupeKey: key,
          title: "Estimated time window ended",
          body: `${fresh.species.englishName}, ${fresh.kilos} kg: the estimated time window for this catch has ended. This is an estimate only, not a spoilage result. Open the catch to choose what to do next.`,
        }],
      });
      if (n.count === 0) return false; // already alerted

      await enqueueSms(tx, [{
        trigger: "CATCH_EXPIRY",
        user: fresh.user,
        dedupeKey: key,
        body: smsCatchExpiry(speciesLabel(fresh.species)),
        priority: PRIORITY.CATCH_EXPIRY,
        expiresAt: new Date(fx.expiresAt.getTime() + EXPIRY_ALERT_STALE_HOURS * 3_600_000),
        refType: "catch",
        refId: fresh.id,
        refMeta: { expiresAt: expiryKey },
      }]);
      return true;
    }, { maxWait: 15_000, timeout: 30_000 });
    if (made) alerted++;
  }
  return { checked: catches.length, alerted };
}
