// A pretend TextBee: the same URLs and response shapes as the real API, plus switches for the things that go wrong.
export type Mode =
  | "ok"
  | "429-daily"
  | "429-monthly"
  | "http-400"
  | "http-401"
  | "timeout-after-accept"   // TextBee got the text, but the answer never came back
  | "timeout-before-accept"  // the text never reached TextBee
  | "slow-ok";               // accepts, but slowly (for overlapping runs)

export type Recorded = { id: string; batchId: string; recipient: string; message: string; createdAt: string; status: string };

export class FakeTextbee {
  mode: Mode = "ok";
  sendRequests = 0;
  lookups = 0;
  recorded: Recorded[] = [];
  private n = 0;

  reset(mode: Mode = "ok") { this.mode = mode; this.sendRequests = 0; this.lookups = 0; this.recorded = []; this.n = 0; }

  private json(status: number, body: unknown) {
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  }
  private record(recipient: string, message: string): Recorded {
    const i = ++this.n;
    const r = { id: `sms${i}`, batchId: `batch${i}`, recipient, message, createdAt: new Date().toISOString(), status: "pending" };
    this.recorded.push(r);
    return r;
  }
  private hang(signal?: AbortSignal | null): Promise<Response> {
    return new Promise((_, reject) => {
      signal?.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })));
    });
  }

  fetch: typeof fetch = async (input, init) => {
    const url = new URL(String(input));
    const headers = init?.headers as Record<string, string>;
    if (headers?.["x-api-key"] !== "test-key") return this.json(401, { message: "Invalid API key" });

    if (url.pathname.endsWith("/gateway/send-sms") && init?.method === "POST") {
      this.sendRequests++;
      const body = JSON.parse(String(init.body));
      switch (this.mode) {
        case "429-daily": return this.json(429, { message: "Daily message limit reached for your plan" });
        case "429-monthly": return this.json(429, { message: "Monthly message limit reached for your plan" });
        case "http-400": return this.json(400, { message: "Invalid recipient" });
        case "http-401": return this.json(401, { message: "Invalid API key" });
        case "timeout-before-accept": return this.hang(init.signal);
        case "timeout-after-accept": this.record(body.recipients[0], body.message); return this.hang(init.signal);
        case "slow-ok": await new Promise((r) => setTimeout(r, 150)); // falls through
        default: {
          const r = this.record(body.recipients[0], body.message);
          return this.json(200, { data: { success: true, message: "SMS added to queue for processing", smsBatchId: r.batchId, recipientCount: 1 } });
        }
      }
    }

    if (url.pathname.endsWith("/gateway/messages") && (init?.method ?? "GET") === "GET") {
      this.lookups++;
      const batch = url.searchParams.get("smsBatchId");
      const from = url.searchParams.get("from");
      const rows = this.recorded
        .filter((r) => (!batch || r.batchId === batch) && (!from || r.createdAt >= from))
        .map((r) => ({ _id: r.id, smsBatch: r.batchId, recipient: r.recipient, message: r.message, status: r.status, createdAt: r.createdAt }));
      return this.json(200, { data: rows });
    }
    return this.json(404, { message: "not found" });
  };

  setStatus(id: string, status: string) { const r = this.recorded.find((x) => x.id === id); if (r) r.status = status; }
}
