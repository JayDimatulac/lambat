import { Router } from "express";
import { requireCronSecret } from "../middleware/cronAuth";
import { raiseRiskNotices } from "../services/riskAlerts";
import { runSmsJobs } from "../jobs/smsJobs";

export const internalRouter = Router();

internalRouter.use(requireCronSecret);

// Called on a timer (see .github/workflows/risk-alerts.yml). Checks every active catch
// and raises the high-risk and critical notices, so people are warned without opening the app.
internalRouter.post("/risk-alerts", async (_req, res) => {
  const created = await raiseRiskNotices();
  console.log(`[cron] risk alerts: ${created} new notice(s)`);
  res.json({ ok: true, created });
});

// The SMS job: catch-timer alerts, sending the queue, following delivery (see .github/workflows/sms-job.yml).
// Safe to call as often as you like: a lease stops two runs from overlapping, and every text has a unique key.
internalRouter.post("/sms-run", async (_req, res) => {
  const report = await runSmsJobs();
  console.log("[cron] sms job:", JSON.stringify(report));
  res.json({ ok: true, report });
});
