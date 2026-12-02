import "dotenv/config";
import { prisma } from "../db";
import { runSmsJobs } from "./smsJobs";

// npm run job:sms          -> run the SMS job once and exit
// npm run job:sms -- --loop -> keep running (every SMS_JOB_INTERVAL_SECONDS, default 60)
async function main() {
  const loop = process.argv.includes("--loop");
  const every = Math.max(15, Number(process.env.SMS_JOB_INTERVAL_SECONDS) || 60) * 1000;
  do {
    const report = await runSmsJobs();
    console.log(new Date().toISOString(), JSON.stringify(report));
    if (loop) await new Promise((r) => setTimeout(r, every));
  } while (loop);
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
