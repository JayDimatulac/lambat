import { smsEnv } from "../config/env";
import { prisma } from "../db";

type SmsType = "otp" | "confirmation" | "notification";

// 09171234567 / 639171234567 / +639171234567 -> +639171234567
function toE164(n: string): string {
  const d = n.replace(/\D/g, "");
  if (d.startsWith("63")) return "+" + d;
  if (d.startsWith("0")) return "+63" + d.slice(1);
  if (d.length === 10) return "+63" + d;
  return "+" + d;
}

const testNumbers = (smsEnv.TEXTBEE_TEST_NUMBERS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean)
  .map(toE164);

export async function sendSms(p: { to: string; message: string; type: SmsType }): Promise<boolean> {
  let status: "sent" | "failed" = "sent";
  let providerId: string | undefined;
  const to = toE164(p.to);

  if (smsEnv.SMS_DRY_RUN === "true") {
    console.log(`[SMS DRY RUN] to=${p.to} type=${p.type}\n${p.message}`);
  } else if (testNumbers.length > 0 && !testNumbers.includes(to)) {
    console.log(`[SMS BLOCKED] ${to} is not in TEXTBEE_TEST_NUMBERS, not sent`);
    status = "failed";
  } else {
    try {
      const payload: Record<string, unknown> = { recipients: [to], message: p.message };
      if (smsEnv.TEXTBEE_SIM_SUBSCRIPTION_ID !== undefined) {
        payload.simSubscriptionId = smsEnv.TEXTBEE_SIM_SUBSCRIPTION_ID;
      }
      const res = await fetch(
        `https://api.textbee.dev/api/v1/gateway/devices/${smsEnv.TEXTBEE_DEVICE_ID}/send-sms`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": smsEnv.TEXTBEE_API_KEY ?? "",
          },
          body: JSON.stringify(payload),
        }
      );
      const text = await res.text();
      let data: any = null;
      try { data = JSON.parse(text); } catch { /* not JSON */ }

      if (!res.ok) {
        console.error("[SMS FAILED]", res.status, text);
        status = "failed";
      } else {
        const id = data?.data?.smsBatchId ?? data?.data?._id ?? data?.smsBatchId;
        providerId = id ? String(id) : undefined;
        console.log("[SMS SENT]", p.type, "to", to);
      }
    } catch (e) {
      console.error("[SMS ERROR]", e);
      status = "failed";
    }
  }

  await prisma.smsLog.create({
    data: { recipient: p.to, messageType: p.type, providerMessageId: providerId, status },
  });
  return status === "sent";
}