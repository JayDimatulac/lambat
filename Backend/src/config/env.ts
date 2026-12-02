import "dotenv/config";
import { z } from "zod";

export const smsEnv = z
  .object({
    // only needed when real SMS is switched on (SMS_DRY_RUN=false)
    TEXTBEE_API_KEY: z.string().optional(),
    TEXTBEE_DEVICE_ID: z.string().optional(),
    // optional: comma-separated numbers. When set, ONLY these numbers get real texts
    TEXTBEE_TEST_NUMBERS: z.string().optional(),
    // optional: only for phones with 2 SIMs (the subscription id, e.g. 1 or 2)
    TEXTBEE_SIM_SUBSCRIPTION_ID: z.coerce.number().int().optional(),
    OTP_PEPPER: z.string().min(32),
    SMS_WEBHOOK_SECRET: z.string().min(24),
    // safe default: if the variable is forgotten, nothing is sent
    SMS_DRY_RUN: z.enum(["true", "false"]).default("true"),
  })
  .refine(
    (e) => e.SMS_DRY_RUN === "true" || (!!e.TEXTBEE_API_KEY && !!e.TEXTBEE_DEVICE_ID),
    {
      message: "TEXTBEE_API_KEY and TEXTBEE_DEVICE_ID are required when SMS_DRY_RUN=false",
      path: ["TEXTBEE_API_KEY"],
    }
  )
  .parse(process.env);