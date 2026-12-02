import { Router } from "express";
import { createHmac, timingSafeEqual } from "crypto";
import { textbeeConfig } from "../config/textbee";
import { applyWebhookEvent } from "../services/smsQueue.service";

export const textbeeRouter = Router();

const TOLERANCE_SECONDS = 300;

const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

// TextBee signs each delivery: X-Textbee-Signature: t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<raw body>">.
// Older setups only send X-Signature (HMAC of the raw body). Either one is accepted.
export function signatureValid(raw: Buffer, headers: Record<string, unknown>, secret: string, nowMs = Date.now()): boolean {
  const modern = String(headers["x-textbee-signature"] ?? "");
  if (modern) {
    const parts = Object.fromEntries(modern.split(",").map((p) => p.trim().split("=")));
    const t = Number(parts.t);
    if (!Number.isInteger(t) || Math.abs(nowMs / 1000 - t) > TOLERANCE_SECONDS) return false;
    const expected = createHmac("sha256", secret).update(`${t}.`).update(raw).digest("hex");
    return safeEqual(String(parts.v1 ?? ""), expected);
  }
  const legacy = String(headers["x-signature"] ?? "");
  if (!legacy) return false;
  return safeEqual(legacy, createHmac("sha256", secret).update(raw).digest("hex"));
}

// Delivery reports from TextBee. Set the webhook's delivery URL to  https://<your-api>/api/textbee/webhook
textbeeRouter.post("/webhook", async (req, res) => {
  const secret = textbeeConfig().webhookSecret;
  if (!secret) {
    res.status(503).json({ error: "Webhook is not set up on this server" });
    return;
  }
  const raw: Buffer | undefined = (req as any).rawBody;
  if (!raw || !signatureValid(raw, req.headers, secret)) {
    res.status(401).json({ error: "Bad signature" });
    return;
  }
  const outcome = await applyWebhookEvent(req.body ?? {});
  res.json({ ok: true, outcome });
});
