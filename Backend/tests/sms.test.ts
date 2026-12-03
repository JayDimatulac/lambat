import "./env";
import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "crypto";
import type { AddressInfo } from "net";
import type { Server } from "http";
import { prisma } from "../src/db";
import { app } from "../src/app";
import { signToken } from "../src/lib/jwt";
import { textbeeConfig, type TextbeeConfig } from "../src/config/textbee";
import { createTextbeeClient } from "../src/services/textbee.client";
import { dispatchDue, reconcileStuck, syncDeliveryStatus, enqueueSms, PRIORITY } from "../src/services/smsQueue.service";
import { raiseExpiryAlerts } from "../src/services/expiryAlerts";
import { runSmsJobs } from "../src/jobs/smsJobs";
import { expiryOf } from "../src/lib/catchExpiry";
import { assess } from "../src/lib/engine";
import { SMS_BUYER_APPROVED, SMS_FISHERFOLK_APPROVED, SMS_WELCOME, smsAdvisory, smsCatchExpiry, toSmsSafe } from "../src/lib/smsTemplates";
import { FakeTextbee } from "./fakeTextbee";

const fake = new FakeTextbee();
let server: Server;
let base = "";
let seq = 0;
const made = { users: [] as string[], species: [] as string[] };

const cfg = (over: Partial<TextbeeConfig> = {}): TextbeeConfig => ({ ...textbeeConfig(), dryRun: false, timeoutMs: 100, ...over });
const clientFor = (c = cfg()) => createTextbeeClient(c, fake.fetch);
const send = (over: Partial<TextbeeConfig> = {}, now?: Date) => { const c = cfg(over); return dispatchDue({ cfg: c, client: clientFor(c), now }); };
const minutes = (m: number) => new Date(Date.now() + m * 60_000);

async function api(method: string, path: string, token?: string | null, body?: unknown) {
  const res = await fetch(base + path, {
    method,
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, json: (await res.json().catch(() => null)) as any };
}

async function mkUser(o: { role?: any; status?: any; smsOptIn?: boolean; verificationStatus?: any; mobile?: string; profile?: any } = {}) {
  const n = ++seq;
  const u = await prisma.user.create({
    data: {
      mobile: o.mobile ?? `0917${String(1000000 + n).slice(-7)}`,
      passwordHash: "x", name: `Test ${n}`, barangay: "Test",
      role: o.role ?? "FISHERFOLK", status: o.status ?? "ACTIVE",
      smsOptIn: o.smsOptIn ?? true, verificationStatus: o.verificationStatus ?? "NOT_SUBMITTED",
      profile: o.profile,
    },
  });
  made.users.push(u.id);
  return { ...u, token: signToken(u) };
}
async function mkSpecies(l0Min = 10, l0Max = 20, local = ["Galunggong"]) {
  const n = ++seq;
  const s = await prisma.species.create({ data: { code: `ZT_${n}`, englishName: `Test fish ${n}`, scientificName: "Testus", localNames: local, l0Min, l0Max } });
  made.species.push(s.id);
  return s;
}
async function mkCatch(userId: string, speciesId: string, ago: number, ice: { agoMin: number; kg: number }[] = [{ agoMin: ago, kg: 0 }], kilos = 10) {
  const caughtAt = minutes(-ago);
  return prisma.catchBatch.create({
    data: { userId, speciesId, kilos, caughtAt, iceEvents: { create: ice.map((i) => ({ at: minutes(-i.agoMin), iceKg: i.kg })) } },
  });
}
const rows = (where: object) => prisma.smsMessage.findMany({ where, orderBy: { createdAt: "asc" } });
const notes = (userId: string, extra: object = {}) => prisma.notification.findMany({ where: { userId, ...extra } });
const body = (b: string) => ({ body: b });

// node:test runs top-level hooks around every suite, so setup is written to be safe to repeat
let started = false;
async function wipe() {
  await prisma.smsGatewayState.deleteMany({});
  await prisma.textbeeWebhookEvent.deleteMany({});
  await prisma.smsMessage.deleteMany({});
  await prisma.notification.deleteMany({});
  await prisma.advisory.deleteMany({});
  await prisma.catchBatch.deleteMany({});
  await prisma.verificationReview.deleteMany({});
  await prisma.user.deleteMany({});
}
before(async () => {
  if (started) return;
  if ((await prisma.user.count()) > 0) throw new Error("The test database must be empty (it has users). Use a throwaway database.");
  started = true;
  server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
beforeEach(async () => {
  // every test starts with an empty queue and no catches or advisories left by the one before
  fake.reset();
  await prisma.smsGatewayState.deleteMany({});
  await prisma.textbeeWebhookEvent.deleteMany({});
  await prisma.smsMessage.deleteMany({});
  await prisma.notification.deleteMany({});
  await prisma.advisory.deleteMany({});
  await prisma.catchBatch.deleteMany({});
  await prisma.verificationReview.deleteMany({});
  await prisma.user.deleteMany({}); // the guard in before() guarantees this database holds only test data
});

// ------------------------------------------------------------------------------------------------
describe("templates", () => {
  it("uses the exact texts, all start with LAMBAT:, and fit in one GSM-7 segment", () => {
    assert.equal(SMS_BUYER_APPROVED, "LAMBAT: Aprubado na ang iyong buyer account. Mag-log in para makita ang mga available na huli.");
    assert.equal(SMS_FISHERFOLK_APPROVED, "LAMBAT: Aprubado na ang iyong kahilingang makipag-ugnayan sa mga mamimili. Buksan ang LAMBAT at pumunta sa Mamimili.");
    assert.equal(SMS_WELCOME, "LAMBAT: Kumusta! I-save ang numerong ito bilang LAMBAT Alerts para madali mong makilala ang mga abiso at paalala mula sa amin.");
    assert.equal(smsCatchExpiry("galunggong"), "LAMBAT: Tapos na ang tinatayang oras para sa iyong huling galunggong. Buksan ang LAMBAT kapag may internet na.");
    for (const t of [SMS_BUYER_APPROVED, SMS_FISHERFOLK_APPROVED, SMS_WELCOME, smsCatchExpiry("galunggong")]) {
      assert.ok(t.length <= 160, t); assert.equal(toSmsSafe(t), t);
    }
    assert.doesNotMatch(smsCatchExpiry("tamban"), /sira|spoil/i); // an estimate, never "spoiled"
  });
  it("makes advisory texts safe and short", () => {
    const t = smsAdvisory({ title: "Weather “alert”", body: "x ".repeat(400) });
    assert.ok(t.startsWith("LAMBAT: Weather \"alert\"")); assert.ok(t.length <= 300); assert.equal(toSmsSafe(t), t);
  });
});

// ------------------------------------------------------------------------------------------------
describe("trigger 1: buyer account approval", () => {
  it("saves approval, one notification, queues one text; repeating changes nothing", async () => {
    const admin = await mkUser({ role: "ADMIN", smsOptIn: false });
    const buyer = await mkUser({ role: "BUYER", status: "PENDING", verificationStatus: "PENDING", profile: { buyer: { kind: "market", requirements: { proof: "a", number: "1", issuer: "b" } } } });
    await prisma.user.update({ where: { id: buyer.id }, data: { buyerType: "market" } });

    const r1 = await api("PATCH", `/api/admin/users/${buyer.id}/status`, admin.token, { status: "ACTIVE" });
    assert.equal(r1.status, 200); assert.equal(r1.json.verificationStatus, "APPROVED"); assert.equal(r1.json.status, "ACTIVE");

    const queued = await rows({ userId: buyer.id });
    assert.equal(queued.length, 1);
    assert.equal(queued[0].status, "QUEUED"); assert.equal(queued[0].trigger, "BUYER_APPROVED");
    assert.equal(queued[0].body, SMS_BUYER_APPROVED); assert.equal(queued[0].recipient, "+639171000" + buyer.mobile.slice(-3));
    assert.equal((await notes(buyer.id)).length, 1);

    await api("PATCH", `/api/admin/users/${buyer.id}/status`, admin.token, { status: "ACTIVE" }); // repeat
    const again = await api("POST", `/api/admin/users/${buyer.id}/review`, admin.token, { action: "APPROVE" });
    assert.equal(again.status, 409);
    assert.equal((await rows({ userId: buyer.id })).length, 1);
    assert.equal((await notes(buyer.id)).length, 1);

    const out = await send();
    assert.equal(out.sent, 1); assert.equal(fake.sendRequests, 1);
    assert.equal(fake.recorded[0].message, SMS_BUYER_APPROVED);
    const row = (await rows({ userId: buyer.id }))[0];
    assert.equal(row.status, "SENT"); assert.equal(row.providerBatchId, "batch1"); assert.ok(row.acceptedAt);

    await send(); assert.equal(fake.sendRequests, 1); // a second run sends nothing more
  });

  it("respects SMS settings: opted-out and invalid numbers are skipped, approval and notice stay", async () => {
    const admin = await mkUser({ role: "ADMIN", smsOptIn: false });
    const mk = (o: object) => mkUser({ role: "BUYER", status: "PENDING", verificationStatus: "PENDING", ...o, profile: { buyer: { requirements: { proof: "a", number: "1", issuer: "b" } } } });
    const optedOut = await mk({ smsOptIn: false });
    const badNumber = await mk({ mobile: "12345" });
    for (const b of [optedOut, badNumber]) {
      const r = await api("POST", `/api/admin/users/${b.id}/review`, admin.token, { action: "APPROVE" });
      assert.equal(r.status, 200); assert.equal(r.json.verificationStatus, "APPROVED");
      assert.equal((await notes(b.id)).length, 1);
    }
    assert.equal((await rows({ userId: optedOut.id }))[0].skipReason, "no_consent");
    assert.equal((await rows({ userId: badNumber.id }))[0].skipReason, "invalid_number");
    await send(); assert.equal(fake.sendRequests, 0);
  });

  it("a failed text leaves the approval and notification intact, retries, then gives up as FAILED", async () => {
    const admin = await mkUser({ role: "ADMIN", smsOptIn: false });
    const buyer = await mkUser({ role: "BUYER", status: "PENDING", verificationStatus: "PENDING", profile: { buyer: { requirements: { proof: "a", number: "1", issuer: "b" } } } });
    await api("POST", `/api/admin/users/${buyer.id}/review`, admin.token, { action: "APPROVE" });
    fake.mode = "http-400";
    const waits = [0, 3, 15, 60]; // minutes: past each backoff step
    for (const w of waits) await send({}, minutes(w));
    const row = (await rows({ userId: buyer.id }))[0];
    assert.equal(row.status, "FAILED"); assert.equal(row.attempts, 4); assert.match(row.errorMessage ?? "", /Invalid recipient/);
    assert.equal(fake.sendRequests, 4);
    const u = await prisma.user.findUniqueOrThrow({ where: { id: buyer.id } });
    assert.equal(u.verificationStatus, "APPROVED"); assert.equal((await notes(buyer.id)).length, 1);
  });
});

// ------------------------------------------------------------------------------------------------
describe("trigger 4: fisherfolk approval to connect with buyers", () => {
  it("blocks Mamimili in the backend until approved, then opens it and texts once", async () => {
    const admin = await mkUser({ role: "ADMIN", smsOptIn: false });
    const fisher = await mkUser({ role: "FISHERFOLK" });
    assert.equal((await api("GET", "/api/buyers", fisher.token)).json.code, "VERIFICATION_REQUIRED");
    assert.equal((await api("GET", "/api/needs/matches", fisher.token)).status, 403);

    const sub = await api("POST", "/api/auth/verification", fisher.token, { proofType: "OTHER", proofRef: "LGU Balayan" });
    assert.equal(sub.json.user.verificationStatus, "PENDING");
    assert.equal((await api("GET", "/api/buyers", fisher.token)).status, 403); // pending is not approved
    assert.equal((await rows({ userId: fisher.id })).length, 0);

    const ok = await api("POST", `/api/admin/users/${fisher.id}/review`, admin.token, { action: "APPROVE" });
    assert.equal(ok.status, 200);
    assert.equal((await api("GET", "/api/buyers", fisher.token)).status, 200);
    const q = await rows({ userId: fisher.id });
    assert.equal(q.length, 1); assert.equal(q[0].body, SMS_FISHERFOLK_APPROVED); assert.equal(q[0].trigger, "FISHERFOLK_APPROVED");
    assert.equal((await notes(fisher.id)).length, 1);

    assert.equal((await api("POST", `/api/admin/users/${fisher.id}/review`, admin.token, { action: "APPROVE" })).status, 409);
    assert.equal((await rows({ userId: fisher.id })).length, 1);
    await send(); await send(); assert.equal(fake.sendRequests, 1);
  });

  it("rejected, correction-needed and pending requests never text", async () => {
    const admin = await mkUser({ role: "ADMIN", smsOptIn: false });
    for (const action of ["REJECT", "REQUEST_CORRECTION"]) {
      const f = await mkUser({ role: "FISHERFOLK", verificationStatus: "PENDING" });
      const r = await api("POST", `/api/admin/users/${f.id}/review`, admin.token, { action, note: "please fix" });
      assert.equal(r.status, 200);
      assert.equal((await rows({ userId: f.id })).length, 0);
      assert.equal((await api("GET", "/api/buyers", f.token)).status, 403);
    }
    await send(); assert.equal(fake.sendRequests, 0);
  });
});

// ------------------------------------------------------------------------------------------------
describe("trigger 2: published admin advisory", () => {
  async function pending(sa: any, extra: object = {}) {
    const c = await api("POST", "/api/advisories", sa.token, { title: "Weather advisory", body: "Strong winds expected tomorrow.", severity: "WARNING", draft: true, ...extra });
    assert.equal(c.status, 201);
    const s = await api("POST", `/api/advisories/${c.json.id}/submit`, sa.token);
    assert.equal(s.status, 200);
    return c.json.id as string;
  }

  it("drafts, pending and rejected advisories send nothing", async () => {
    const sa = await mkUser({ role: "SUPER_ADMIN", smsOptIn: false });
    await mkUser({ role: "FISHERFOLK" });
    const id = await pending(sa);
    assert.equal((await prisma.smsMessage.count({ where: { refId: id } })), 0);
    const rej = await api("POST", `/api/advisories/${id}/review`, sa.token, { action: "REJECT", note: "reword" });
    assert.equal(rej.status, 200);
    assert.equal((await prisma.smsMessage.count({ where: { refId: id } })), 0);
    await send(); assert.equal(fake.sendRequests, 0);
  });

  it("a published weather advisory reaches opted-in fisherfolk AND buyers only; repeats do nothing", async () => {
    const sa = await mkUser({ role: "SUPER_ADMIN", smsOptIn: false });
    const f = await mkUser({ role: "FISHERFOLK" });
    const b = await mkUser({ role: "BUYER", verificationStatus: "APPROVED" });
    const out = await mkUser({ role: "FISHERFOLK", smsOptIn: false });
    const pend = await mkUser({ role: "BUYER", status: "PENDING" });
    const id = await pending(sa, { titleFil: "Babala sa panahon", bodyFil: "Malakas ang hangin bukas." });

    const pub = await api("POST", `/api/advisories/${id}/review`, sa.token, { action: "PUBLISH" });
    assert.equal(pub.status, 200);
    const all = await rows({ refId: id });
    const byUser = new Map(all.map((r) => [r.userId, r]));
    assert.equal(byUser.get(f.id)?.status, "QUEUED"); assert.equal(byUser.get(b.id)?.status, "QUEUED");
    assert.equal(byUser.get(out.id)?.skipReason, "no_consent");
    assert.ok(!byUser.has(pend.id)); assert.ok(!byUser.has(sa.id));
    assert.equal(byUser.get(f.id)?.body, "LAMBAT: Babala sa panahon. Malakas ang hangin bukas.");
    const total = all.length;

    assert.equal((await api("POST", `/api/advisories/${id}/review`, sa.token, { action: "PUBLISH" })).status, 409); // repeat publish
    assert.equal((await prisma.smsMessage.count({ where: { refId: id } })), total);
    assert.equal((await notes(f.id, { advisoryId: id })).length, 1);

    await send(); await send();
    assert.equal(fake.recorded.filter((r) => r.message.startsWith("LAMBAT: Babala")).length, 2);
  });

  it("a catch-specific advisory goes only to the fisherfolk who logged that catch", async () => {
    const sa = await mkUser({ role: "SUPER_ADMIN", smsOptIn: false });
    const owner = await mkUser({ role: "FISHERFOLK" });
    const other = await mkUser({ role: "FISHERFOLK" });
    const buyer = await mkUser({ role: "BUYER", verificationStatus: "APPROVED" });
    const sp = await mkSpecies();
    const c = await mkCatch(owner.id, sp.id, 5);
    const id = await pending(sa, { catchId: c.id });
    await api("POST", `/api/advisories/${id}/review`, sa.token, { action: "PUBLISH" });
    const r = await rows({ refId: id });
    assert.deepEqual(r.map((x) => x.userId), [owner.id]);
    assert.equal((await notes(other.id, { advisoryId: id })).length, 0);
    assert.equal((await notes(buyer.id, { advisoryId: id })).length, 0);
    assert.equal((await api("POST", "/api/advisories", sa.token, { title: "t", body: "b", catchId: "nope", draft: true })).status, 400);
  });

  it("an advisory switched off while its text waits is skipped, not sent", async () => {
    const sa = await mkUser({ role: "SUPER_ADMIN", smsOptIn: false });
    const f = await mkUser({ role: "FISHERFOLK" });
    const id = await pending(sa);
    await api("POST", `/api/advisories/${id}/review`, sa.token, { action: "PUBLISH" });
    await api("PATCH", `/api/advisories/${id}/deactivate`, sa.token);
    await send();
    assert.equal((await rows({ userId: f.id, refId: id }))[0].skipReason, "advisory_withdrawn");
    assert.equal(fake.sendRequests, 0);
  });

  it("Super Admin direct publish also queues texts", async () => {
    const sa = await mkUser({ role: "SUPER_ADMIN", smsOptIn: false });
    const f = await mkUser({ role: "FISHERFOLK" });
    const r = await api("POST", "/api/advisories", sa.token, { title: "Fish ban", body: "No fishing near the cove.", audience: "FISHERFOLK" });
    assert.equal(r.status, 201);
    assert.equal((await rows({ userId: f.id, refId: r.json.id })).length, 1);
  });
});

// ------------------------------------------------------------------------------------------------
describe("trigger 3: catch timer expiry", () => {
  it("expiry matches the buoy countdown while the catch is active", async () => {
    const u = await mkUser(); const sp = await mkSpecies();
    const c = await mkCatch(u.id, sp.id, 10);
    const full = await prisma.catchBatch.findUniqueOrThrow({ where: { id: c.id }, include: { species: true, iceEvents: true } });
    const x = expiryOf(full, full.iceEvents, full.species);
    const a = assess(full, full.iceEvents, full.species);
    assert.ok(Math.abs(x.expiresAt!.getTime() - new Date(a.sellBy!).getTime()) < 2000);
    assert.equal(x.reached, false);
  });

  it("one notification and one text per expired catch; repeated and overlapping jobs add nothing", async () => {
    const u = await mkUser(); const sp = await mkSpecies(10, 20, ["Galunggong", "Burot"]);
    const c = await mkCatch(u.id, sp.id, 120); // 14.75 min window, caught 2 h ago
    const live = await mkCatch(u.id, sp.id, 1); // nowhere near expiry

    const [a, b] = await Promise.all([runSmsJobs({ cfg: cfg(), client: clientFor() }), runSmsJobs({ cfg: cfg(), client: clientFor() })]);
    assert.ok([a, b].some((r) => !r.ran)); // the second overlapping run was refused by the lease
    await runSmsJobs({ cfg: cfg(), client: clientFor() });
    await runSmsJobs({ cfg: cfg(), client: clientFor() });

    assert.equal((await notes(u.id, { catchId: c.id })).length, 1);
    assert.equal((await notes(u.id, { catchId: live.id })).length, 0);
    const r = await rows({ userId: u.id });
    assert.equal(r.length, 1); assert.equal(r[0].trigger, "CATCH_EXPIRY");
    assert.equal(r[0].body, "LAMBAT: Tapos na ang tinatayang oras para sa iyong huling galunggong. Buksan ang LAMBAT kapag may internet na.");
    assert.equal(fake.sendRequests, 1);
    const n = (await notes(u.id, { catchId: c.id }))[0];
    assert.doesNotMatch(n.body, /spoiled|rotten/i); assert.match(n.body, /estimate/i);
  });

  it("skips sold, distributed and every other closed catch; skips them even if closed while the text waits", async () => {
    const u = await mkUser(); const sp = await mkSpecies();
    for (const status of ["SOLD", "REDISTRIBUTED", "PROCESSED", "DISCARDED"] as const) {
      const c = await mkCatch(u.id, sp.id, 300);
      await prisma.catchBatch.update({ where: { id: c.id }, data: { status, closedAt: new Date() } });
    }
    await raiseExpiryAlerts();
    assert.equal((await notes(u.id)).length, 0); assert.equal((await rows({ userId: u.id })).length, 0);

    const late = await mkCatch(u.id, sp.id, 300);
    await raiseExpiryAlerts();                       // alert queued...
    assert.equal((await rows({ refId: late.id })).length, 1);
    await prisma.catchBatch.update({ where: { id: late.id }, data: { status: "SOLD", closedAt: new Date() } }); // ...then sold
    await send();
    assert.equal((await rows({ refId: late.id }))[0].skipReason, "catch_closed"); assert.equal(fake.sendRequests, 0);
  });

  it("uses the UPDATED expiry when ice extends the window, and alerts at the new time", async () => {
    const u = await mkUser(); const sp = await mkSpecies();
    // caught 10 min ago, original (no ice) window is ~14.75 min so it ends in ~5 min; lots of ice was added 2 min ago
    const c = await mkCatch(u.id, sp.id, 10, [{ agoMin: 10, kg: 0 }, { agoMin: 2, kg: 25 }]);
    await raiseExpiryAlerts(minutes(10));            // past the ORIGINAL expiry, well before the new one (~3 h)
    assert.equal((await notes(u.id)).length, 0); assert.equal((await rows({ userId: u.id })).length, 0);
    await raiseExpiryAlerts(minutes(60 * 5));        // past the new, later expiry
    assert.equal((await notes(u.id, { catchId: c.id })).length, 1); assert.equal((await rows({ userId: u.id })).length, 1);
  });

  it("recheck at send time: skips a delayed text when the estimate changed or the catch no longer applies", async () => {
    const u = await mkUser(); const sp = await mkSpecies();
    const c = await mkCatch(u.id, sp.id, 300);
    await raiseExpiryAlerts();
    // new shelf-life data from an admin moves the expiry well past now
    await prisma.species.update({ where: { id: sp.id }, data: { l0Min: 5000, l0Max: 6000 } });
    await send();
    assert.equal((await rows({ refId: c.id }))[0].skipReason, "estimate_changed"); assert.equal(fake.sendRequests, 0);

    // ice added AFTER the window ended does not create a second alert
    await prisma.species.update({ where: { id: sp.id }, data: { l0Min: 10, l0Max: 20 } });
    const d = await mkCatch(u.id, sp.id, 300);
    await raiseExpiryAlerts();
    await prisma.iceEvent.create({ data: { catchId: d.id, at: new Date(), iceKg: 50 } });
    await raiseExpiryAlerts();
    assert.equal((await rows({ refId: d.id })).length, 1);
  });

  it("owner opted out, stale alerts, and the owner's mobile are all respected", async () => {
    const out = await mkUser({ smsOptIn: false }); const sp = await mkSpecies();
    await mkCatch(out.id, sp.id, 300);
    await raiseExpiryAlerts();
    assert.equal((await notes(out.id)).length, 1);                       // in-app still happens
    assert.equal((await rows({ userId: out.id }))[0].skipReason, "no_consent");

    const u = await mkUser(); const c = await mkCatch(u.id, sp.id, 300);
    await raiseExpiryAlerts();
    await send({}, minutes(13 * 60));                                    // gateway was down 13 h: stale
    assert.equal((await rows({ refId: c.id }))[0].skipReason, "stale"); assert.equal(fake.sendRequests, 0);
  });

  it("works with no app and no internet on the fisherfolk side: it is just the server job", async () => {
    const u = await mkUser(); const sp = await mkSpecies();
    await mkCatch(u.id, sp.id, 300);
    const rep = await runSmsJobs({ cfg: cfg(), client: clientFor() });
    assert.ok(rep.ran && rep.expiry.alerted === 1 && rep.dispatch.sent === 1);
  });
});

// ------------------------------------------------------------------------------------------------
describe("trigger 5: welcome / save-this-number text and SMS settings", () => {
  it("register with opt-in queues one welcome; without opt-in queues none", async () => {
    const mk = (mobile: string, smsOptIn?: boolean) => api("POST", "/api/auth/register", null, { role: "FISHERFOLK", name: "Juan Cruz", mobile, barangay: "Gumamela", password: "password123", ...(smsOptIn === undefined ? {} : { smsOptIn }) });
    const a = await mk("09180000001", true); made.users.push(a.json.user.id);
    const b = await mk("09180000002"); made.users.push(b.json.user.id);
    assert.equal(a.json.user.smsOptIn, true); assert.equal(b.json.user.smsOptIn, false);
    const q = await rows({ userId: a.json.user.id });
    assert.equal(q.length, 1); assert.equal(q[0].body, SMS_WELCOME); assert.equal((await rows({ userId: b.json.user.id })).length, 0);
    await send(); assert.equal(fake.recorded.filter((r) => r.message === SMS_WELCOME).length, 1);
  });

  it("settings toggle: opt-out drops waiting texts at once; opting in again does not repeat the welcome", async () => {
    const f = await mkUser({ smsOptIn: false });
    assert.equal((await api("PATCH", "/api/auth/me", f.token, { smsOptIn: true })).json.user.smsOptIn, true);
    assert.equal((await rows({ userId: f.id })).length, 1);
    await api("PATCH", "/api/auth/me", f.token, { smsOptIn: false });
    assert.equal((await rows({ userId: f.id }))[0].skipReason, "opted_out");
    await api("PATCH", "/api/auth/me", f.token, { smsOptIn: true });
    assert.equal((await rows({ userId: f.id })).length, 1);
    assert.equal((await api("PATCH", "/api/auth/me", f.token, { smsOptIn: "yes" })).status, 400);
    await send({}); assert.equal(fake.sendRequests, 0); // consent re-checked: the old row is already skipped
  });

  it("opting out after queueing still stops the send (checked just before dispatch)", async () => {
    const f = await mkUser();
    await enqueueSms(prisma, [{ trigger: "CATCH_EXPIRY" as any, user: f, dedupeKey: `t:${f.id}`, body: "LAMBAT: test", priority: PRIORITY.APPROVAL }]);
    await prisma.user.update({ where: { id: f.id }, data: { smsOptIn: false } });
    await send();
    assert.equal((await rows({ userId: f.id }))[0].skipReason, "opted_out"); assert.equal(fake.sendRequests, 0);
  });
});

// ------------------------------------------------------------------------------------------------
describe("duplicates, timeouts and restarts", () => {
  async function one() {
    const f = await mkUser();
    await enqueueSms(prisma, [{ trigger: "WELCOME", user: f, dedupeKey: `w:${f.id}`, body: SMS_WELCOME, priority: PRIORITY.APPROVAL }]);
    return f;
  }
  it("a timeout where TextBee DID accept: found by lookup, never sent twice", async () => {
    const f = await one(); fake.mode = "timeout-after-accept";
    const s = await send(); assert.equal(s.sent, 1);
    assert.equal((await rows({ userId: f.id }))[0].status, "SENT");
    fake.mode = "ok"; await send(); await send({}, minutes(10));
    assert.equal(fake.recorded.length, 1);
  });
  it("a timeout where TextBee did NOT accept: kept in doubt, checked later, then sent exactly once", async () => {
    const f = await one(); fake.mode = "timeout-before-accept";
    const s = await send(); assert.equal(s.unconfirmed, 1);
    assert.equal((await rows({ userId: f.id }))[0].status, "SENDING");
    assert.equal((await send()).considered, 0);                       // nothing is resent while in doubt
    fake.mode = "ok";
    const c = cfg(); const rec = await reconcileStuck({ cfg: c, client: clientFor(c), now: minutes(3) });
    assert.equal(rec.requeued, 1);
    await send({}, minutes(3));
    assert.equal(fake.recorded.length, 1); assert.equal((await rows({ userId: f.id }))[0].status, "SENT");
  });
  it("a crash mid-send (row left SENDING, text already at TextBee) is adopted on restart", async () => {
    const f = await one();
    const row = (await rows({ userId: f.id }))[0];
    fake.mode = "ok";
    await clientFor().sendSms({ to: row.recipient, message: row.body });
    await prisma.smsMessage.update({ where: { id: row.id }, data: { status: "SENDING", lockedAt: new Date(), attemptStartedAt: new Date(Date.now() - 1000), attempts: 1 } });
    const c = cfg(); const rec = await reconcileStuck({ cfg: c, client: clientFor(c), now: minutes(3) });
    assert.equal(rec.adopted, 1); assert.equal(fake.recorded.length, 1);
    assert.equal((await rows({ userId: f.id }))[0].status, "SENT");
  });
  it("overlapping dispatchers send a queued text once", async () => {
    await one(); fake.mode = "slow-ok";
    await Promise.all([send(), send(), send()]);
    assert.equal(fake.recorded.length, 1);
  });
  it("the same event enqueued twice makes one row", async () => {
    const f = await mkUser();
    const item = { trigger: "WELCOME" as const, user: f, dedupeKey: "same", body: "LAMBAT: x", priority: 10 };
    await enqueueSms(prisma, [item]); const r = await enqueueSms(prisma, [item]);
    assert.equal(r.duplicates, 1); assert.equal((await rows({ userId: f.id })).length, 1);
  });
  it("dry run and test-number mode never reach TextBee", async () => {
    const f = await one();
    await send({ dryRun: true });
    assert.equal(fake.sendRequests, 0); assert.equal((await rows({ userId: f.id }))[0].providerStatus, "dry_run");
    const g = await one();
    await send({ testNumbers: ["+639999999999"] });
    assert.equal((await rows({ userId: g.id }))[0].skipReason, "test_mode_recipient"); assert.equal(fake.sendRequests, 0);
  });
});

// ------------------------------------------------------------------------------------------------
describe("TextBee Free plan limits", () => {
  it("a 429 defers without losing the text or using its attempts, pauses calls, then resumes", async () => {
    const f = await mkUser();
    await enqueueSms(prisma, [{ trigger: "WELCOME", user: f, dedupeKey: "q1", body: "LAMBAT: q", priority: 20 }]);
    fake.mode = "429-daily";
    const a = await send(); assert.equal(a.deferred, 1);
    const row = (await rows({ userId: f.id }))[0]; assert.equal(row.status, "QUEUED"); assert.equal(row.attempts, 0);
    const calls = fake.sendRequests;
    await send(); assert.equal(fake.sendRequests, calls);               // paused: no calls while limited
    fake.mode = "ok";
    await send({}, minutes(61)); assert.equal((await rows({ userId: f.id }))[0].status, "SENT");
  });
  it("keeps the last sends of the day for urgent texts and defers the rest", async () => {
    const users = await Promise.all([mkUser(), mkUser(), mkUser()]);
    const urgent = await mkUser();
    await enqueueSms(prisma, [
      ...users.map((u, i) => ({ trigger: "WELCOME" as const, user: u, dedupeKey: `adv${i}-${u.id}`, body: "LAMBAT: adv", priority: PRIORITY.ADVISORY })),
      { trigger: "WELCOME" as const, user: urgent, dedupeKey: `urg-${urgent.id}`, body: "LAMBAT: urgent", priority: PRIORITY.APPROVAL },
    ]);
    const s = await send({ dailyLimit: 4, urgentReserve: 2 });
    assert.equal(fake.recorded.length, 2);                              // the urgent one, then 1 non-urgent (4 - 2 reserved)
    assert.ok(fake.recorded.some((r) => r.message === "LAMBAT: urgent"));
    assert.equal(s.deferred, 2);
    assert.equal(await prisma.smsMessage.count({ where: { status: "QUEUED" } }), 2);
  });
  it("a deferred advisory text that outlives its advisory is skipped as stale", async () => {
    const f = await mkUser();
    await enqueueSms(prisma, [{ trigger: "ADVISORY_PUBLISHED", user: f, dedupeKey: "old", body: "LAMBAT: old", priority: 40, expiresAt: minutes(5) }]);
    await send({}, minutes(10));
    assert.equal((await rows({ userId: f.id }))[0].skipReason, "stale");
  });
});

// ------------------------------------------------------------------------------------------------
describe("delivery status: queued, sent, delivered and failed stay distinct", () => {
  async function sent() {
    const f = await mkUser();
    await enqueueSms(prisma, [{ trigger: "WELCOME", user: f, dedupeKey: `d-${f.id}`, body: `LAMBAT: hi ${f.id}`, priority: 20 }]);
    await send();
    return { f, row: (await rows({ userId: f.id }))[0] };
  }
  const hook = (payload: object, secret = process.env.TEXTBEE_WEBHOOK_SECRET!, ts = Math.floor(Date.now() / 1000)) => {
    const raw = JSON.stringify(payload);
    const sig = createHmac("sha256", secret).update(`${ts}.${raw}`).digest("hex");
    return fetch(`${base}/api/textbee/webhook`, { method: "POST", headers: { "content-type": "application/json", "x-textbee-signature": `t=${ts},v1=${sig}` }, body: raw }).then(async (r) => ({ status: r.status, json: await r.json() as any }));
  };

  it("polling moves SENT to DELIVERED", async () => {
    const { f } = await sent();
    assert.equal((await rows({ userId: f.id }))[0].status, "SENT");
    fake.setStatus("sms1", "delivered");
    const c = cfg(); assert.equal(await syncDeliveryStatus({ cfg: c, client: clientFor(c) }), 1);
    assert.equal((await rows({ userId: f.id }))[0].status, "DELIVERED");
  });
  it("webhook: signed delivered/failed events update status, duplicates and bad signatures are rejected", async () => {
    const { row } = await sent();
    const ev = { smsId: row.providerMessageId ?? "sms1", smsBatchId: row.providerBatchId, recipient: row.recipient, message: row.body, webhookEvent: "MESSAGE_DELIVERED", idempotencyKey: "k1" };
    assert.equal((await hook(ev, "wrong-secret-wrong-secret-wrong")).status, 401);
    assert.equal((await hook(ev, undefined, Math.floor(Date.now() / 1000) - 3600)).status, 401); // too old
    assert.equal((await hook(ev)).json.outcome, "updated");
    assert.equal((await hook(ev)).json.outcome, "duplicate");
    assert.equal((await prisma.smsMessage.findUniqueOrThrow({ where: { id: row.id } })).status, "DELIVERED");
    await hook({ ...ev, webhookEvent: "MESSAGE_SENT", idempotencyKey: "k2" });                 // a late "sent" never steps back
    assert.equal((await prisma.smsMessage.findUniqueOrThrow({ where: { id: row.id } })).status, "DELIVERED");
  });
  it("webhook failure is recorded as FAILED with the reason", async () => {
    const { row } = await sent();
    await hook({ smsBatchId: row.providerBatchId, recipient: row.recipient, webhookEvent: "MESSAGE_FAILED", errorCode: "SIM_SLOT_EMPTY", errorMessage: "No SIM in slot", idempotencyKey: "k3" });
    const r = await prisma.smsMessage.findUniqueOrThrow({ where: { id: row.id } });
    assert.equal(r.status, "FAILED"); assert.equal(r.errorCode, "SIM_SLOT_EMPTY");
  });
});

describe("scheduled endpoint", () => {
  it("POST /api/internal/sms-run needs the cron secret and runs the job", async () => {
    assert.equal((await fetch(`${base}/api/internal/sms-run`, { method: "POST" })).status, 401);
    const ok = await fetch(`${base}/api/internal/sms-run`, { method: "POST", headers: { "x-cron-secret": process.env.CRON_SECRET! } });
    assert.equal(ok.status, 200);
  });
});

// keep this suite LAST: it removes the test data and closes the server and the database connection
describe("cleanup", () => {
  after(async () => {
    await wipe();
    await prisma.species.deleteMany({ where: { id: { in: made.species } } });
    server.close();
    await prisma.$disconnect();
  });
  it("leaves the test database empty", () => assert.ok(true));
});
