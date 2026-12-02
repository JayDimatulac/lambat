import type { TextbeeConfig } from "../config/textbee";

// A thin wrapper over the official TextBee REST API (https://textbee.dev/docs/api-reference).
// It never decides anything: it sends, it looks messages up, and it says clearly what went wrong.

export type TextbeeFailure =
  | { kind: "http"; status: number; body: unknown; message: string } // TextBee answered with an error
  | { kind: "timeout"; message: string }                              // no answer in time: it MAY have been accepted
  | { kind: "network"; message: string };                             // the connection broke: it MAY have been accepted

export class TextbeeError extends Error {
  constructor(public failure: TextbeeFailure) {
    super(failure.message);
    this.name = "TextbeeError";
  }
  get status(): number | null { return this.failure.kind === "http" ? this.failure.status : null; }
  /** True when the request may have reached TextBee, so sending again could make a double text. */
  get ambiguous(): boolean {
    return this.failure.kind !== "http" || this.failure.status >= 500;
  }
}

export type SendAccepted = {
  batchId: string | null;
  messageId: string | null;
  warning: string | null;
  raw: unknown;
};

export type RemoteMessage = {
  id: string;
  batchId: string | null;
  recipient: string | null;
  message: string | null;
  status: string | null; // pending | dispatched | sent | delivered | failed | unknown
  errorCode: string | null;
  errorMessage: string | null;
  createdAt: string | null;
  sentAt: string | null;
  deliveredAt: string | null;
  failedAt: string | null;
};

export type TextbeeClient = {
  sendSms(p: { to: string; message: string }): Promise<SendAccepted>;
  listMessages(p: { batchId?: string; since?: Date; search?: string; limit?: number }): Promise<RemoteMessage[]>;
};

type FetchFn = typeof fetch;

export function createTextbeeClient(cfg: TextbeeConfig, fetchImpl: FetchFn = (...a) => fetch(...a)): TextbeeClient {
  async function call(path: string, init: RequestInit): Promise<any> {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), cfg.timeoutMs);
    let res: Response;
    try {
      res = await fetchImpl(`${cfg.baseUrl}${path}`, {
        ...init,
        redirect: "error", // never follow a redirect: the API key must only go to this host
        signal: ctrl.signal,
        headers: { "x-api-key": cfg.apiKey ?? "", "Content-Type": "application/json", Accept: "application/json" },
      });
    } catch (e: any) {
      if (e?.name === "AbortError") throw new TextbeeError({ kind: "timeout", message: `TextBee did not answer within ${cfg.timeoutMs} ms` });
      throw new TextbeeError({ kind: "network", message: `Could not reach TextBee: ${e?.message ?? e}` });
    } finally {
      clearTimeout(timer);
    }
    const text = await res.text().catch(() => "");
    let body: any = null;
    try { body = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
    if (!res.ok) {
      const msg = typeof body?.message === "string" ? body.message : Array.isArray(body?.message) ? body.message.join("; ") : text.slice(0, 200);
      throw new TextbeeError({ kind: "http", status: res.status, body: body ?? text, message: `TextBee ${res.status}: ${msg || res.statusText}` });
    }
    return body;
  }

  return {
    async sendSms({ to, message }) {
      const body: Record<string, unknown> = { recipients: [to], message, deviceId: cfg.deviceId };
      if (cfg.simSlot !== null) body.simSlotIndex = cfg.simSlot;
      const out = await call("/gateway/send-sms", { method: "POST", body: JSON.stringify(body) });
      const d = out?.data ?? out ?? {};
      // a send that came back with a failure count and nothing accepted is a refusal, not an acceptance
      if (d.success === false || (typeof d.failureCount === "number" && d.failureCount > 0 && !d.successCount && !d.smsBatchId)) {
        throw new TextbeeError({ kind: "http", status: 400, body: out, message: `TextBee refused the message: ${d.message ?? "not accepted"}` });
      }
      return {
        batchId: typeof d.smsBatchId === "string" ? d.smsBatchId : null,
        messageId: typeof d.smsId === "string" ? d.smsId : typeof d._id === "string" ? d._id : null,
        warning: d.warning?.message ?? null,
        raw: out,
      };
    },

    async listMessages({ batchId, since, search, limit }) {
      const q = new URLSearchParams({ direction: "sent", order: "desc", limit: String(limit ?? 50) });
      if (batchId) q.set("smsBatchId", batchId);
      if (since) q.set("from", since.toISOString());
      if (search) q.set("search", search);
      const out = await call(`/gateway/messages?${q.toString()}`, { method: "GET" });
      const rows: any[] = Array.isArray(out?.data) ? out.data : Array.isArray(out?.data?.data) ? out.data.data : [];
      return rows.map((m) => ({
        id: String(m._id ?? m.id ?? ""),
        batchId: typeof m.smsBatch === "string" ? m.smsBatch : m.smsBatch?._id ?? null,
        recipient: m.recipient ?? null,
        message: m.message ?? null,
        status: typeof m.status === "string" ? m.status.toLowerCase() : null,
        errorCode: m.errorCode ?? null,
        errorMessage: m.errorMessage ?? null,
        createdAt: m.createdAt ?? null,
        sentAt: m.sentAt ?? null,
        deliveredAt: m.deliveredAt ?? null,
        failedAt: m.failedAt ?? null,
      }));
    },
  };
}
