import { openDB } from 'idb';
import { BASE } from './api';

// Catches logged with no signal wait here (in this phone's browser) until the app is online again.
export type QueuedCatch = {
  ref: string; userId: string; speciesId: string; speciesCode: string;
  kilos: number; iceKg: number; place: string; caughtAt: string; // ISO string
  status: 'pending'; createdAt: number;
};

const dbp = openDB('lambat', 1, {
  upgrade(db) { db.createObjectStore('catches', { keyPath: 'ref' }); },
});

// A short code the server accepts: 2 to 12 capital letters and digits
export function newRef(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (b) => (b % 36).toString(36)).join('').toUpperCase();
}

export async function queueCatch(c: Omit<QueuedCatch, 'status' | 'createdAt'>) {
  await (await dbp).put('catches', { ...c, status: 'pending', createdAt: Date.now() });
}

// Only this person's catches: a phone can be shared, and a catch must never be sent under someone else's login
export async function listPending(userId: string): Promise<QueuedCatch[]> {
  const all = await (await dbp).getAll('catches');
  return all.filter((c) => c.status === 'pending' && c.userId === userId).sort((a, b) => a.createdAt - b.createdAt);
}

const BATCH = 50; // the server takes at most 50 catches per call

let syncing = false;

// Sends the waiting catches to the server, 50 at a time. Returns how many were saved.
// Call it with the login token and the id of the person who is signed in, once they are online.
export async function syncPending(token: string, userId: string): Promise<number> {
  if (syncing) return 0;
  syncing = true;
  let sent = 0;
  try {
    const pending = await listPending(userId);
    const db = await dbp;
    for (let i = 0; i < pending.length; i += BATCH) {
      const batch = pending.slice(i, i + BATCH);

      let res: Response;
      try {
        res = await fetch(`${BASE}/catches/sync`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify(
            batch.map(({ ref, speciesId, kilos, iceKg, place, caughtAt }) => ({ ref, speciesId, kilos, iceKg, place, caughtAt })),
          ),
        });
      } catch {
        break; // still no connection: try again on the next online event
      }
      if (!res.ok) break;

      const { synced, rejected } = (await res.json()) as { synced: string[]; rejected: { ref: string; reason: string }[] };
      for (const ref of synced) await db.delete('catches', ref);
      // a catch the server will never accept (too old, unknown species) is dropped; "server error" is kept to retry
      for (const r of rejected) if (r.reason !== 'server error') await db.delete('catches', r.ref);
      sent += synced.length;
    }
    return sent;
  } finally {
    syncing = false;
  }
}