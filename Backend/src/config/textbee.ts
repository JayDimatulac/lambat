import "dotenv/config";
import { z } from "zod";
import { normalizePhPhone } from "../lib/phone";

// TextBee settings. Read on every call (not once at start-up) so a test or a restart-free
// edit of the environment is picked up, and so a missing key never stops the whole API from booting.
const schema = z.object({
  // Safe default: nothing is sent and nothing counts toward the plan. Set to "false" for real sends.
  TEXTBEE_DRY_RUN: z.enum(["true", "false"]).default("true"),
  TEXTBEE_API_KEY: z.string().optional(),
  TEXTBEE_DEVICE_ID: z.string().optional(),
  TEXTBEE_BASE_URL: z.string().url().default("https://api.textbee.dev/api/v1"),
  // 0 = SIM 1, 1 = SIM 2. Leave empty to use the phone's default SIM.
  TEXTBEE_SIM_SLOT: z.string().optional(),
  // Comma-separated numbers. When set, ONLY these numbers can receive a text; every other
  // recipient is skipped. Leave empty in production.
  TEXTBEE_TEST_NUMBERS: z.string().optional(),
  // Free plan: 50 a day and 300 a month. Received messages count too, so keep a little room.
  TEXTBEE_DAILY_LIMIT: z.coerce.number().int().positive().default(45),
  TEXTBEE_MONTHLY_LIMIT: z.coerce.number().int().positive().default(280),
  // Texts that are not urgent (advisories, welcome) can't use the last N sends of the day,
  // so approvals and catch alerts still get through.
  TEXTBEE_URGENT_RESERVE: z.coerce.number().int().min(0).default(10),
  TEXTBEE_WEBHOOK_SECRET: z.string().optional(),
  TEXTBEE_REQUEST_TIMEOUT_MS: z.coerce.number().int().min(1000).default(15000),
});

export type TextbeeConfig = {
  dryRun: boolean;
  apiKey: string | null;
  deviceId: string | null;
  baseUrl: string;
  simSlot: number | null;
  testNumbers: string[]; // +639... form
  dailyLimit: number;
  monthlyLimit: number;
  urgentReserve: number;
  webhookSecret: string | null;
  timeoutMs: number;
};

export function textbeeConfig(env: NodeJS.ProcessEnv = process.env): TextbeeConfig {
  const e = schema.parse(env);
  const slot = e.TEXTBEE_SIM_SLOT?.trim();
  return {
    dryRun: e.TEXTBEE_DRY_RUN === "true",
    apiKey: e.TEXTBEE_API_KEY?.trim() || null,
    deviceId: e.TEXTBEE_DEVICE_ID?.trim() || null,
    baseUrl: e.TEXTBEE_BASE_URL.replace(/\/+$/, ""),
    simSlot: slot && /^\d$/.test(slot) ? Number(slot) : null,
    // fail closed: a typo must block every send, not switch test mode off
    testNumbers: (e.TEXTBEE_TEST_NUMBERS ?? "")
      .split(",")
      .map((n) => n.trim())
      .filter(Boolean)
      .map((n) => normalizePhPhone(n) ?? `invalid:${n}`),
    dailyLimit: e.TEXTBEE_DAILY_LIMIT,
    monthlyLimit: e.TEXTBEE_MONTHLY_LIMIT,
    urgentReserve: e.TEXTBEE_URGENT_RESERVE,
    webhookSecret: e.TEXTBEE_WEBHOOK_SECRET?.trim() || null,
    timeoutMs: e.TEXTBEE_REQUEST_TIMEOUT_MS,
  };
}

// A live send needs both of these. Without them the queue just waits (nothing is lost).
export const liveSendReady = (c: TextbeeConfig) => c.dryRun || (!!c.apiKey && !!c.deviceId);
