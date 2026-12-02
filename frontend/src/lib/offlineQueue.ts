import { openDB } from 'idb';
import { BASE } from './api';

// Catches logged with no signal wait here (in this phone's browser) until the app is online again.
export type QueuedCatch = {
  ref: string; speciesId: string; speciesCode: string;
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

export async function listPending(): Promise<QueuedCatch[]> {
  return (await (await dbp).getAll('catches')).filter((c) => c.status === 'pending');
}

let syncing = false;

// Sends the waiting catches to the server. Returns how many were saved.
// Call it with the login token, once the person is signed in and online.
export async function syncPending(token: string): Promise<number> {
  if (syncing) return 0;
  syncing = true;
  try {
    const pending = await listPending();
    if (!pending.length) return 0;

    let res: Response;
    try {
      res = await fetch(`${BASE}/catches/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(
          pending.map(({ ref, speciesId, kilos, iceKg, place, caughtAt }) => ({ ref, speciesId, kilos, iceKg, place, caughtAt })),
        ),
      });
    } catch {
      return 0; // still no connection: try again on the next online event
    }
    if (!res.ok) return 0;

    const { synced, rejected } = (await res.json()) as { synced: string[]; rejected: { ref: string; reason: string }[] };
    const db = await dbp;
    for (const ref of synced) await db.delete('catches', ref);
    // a catch the server will never accept (too old, unknown species) is dropped; "server error" is kept to retry
    for (const r of rejected) if (r.reason !== 'server error') await db.delete('catches', r.ref);
    return synced.length;
  } finally {
    syncing = false;
  }
}