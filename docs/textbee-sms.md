# TextBee SMS alerts

LAMBAT sends five kinds of text through the TextBee Android gateway:

| Trigger | When | Text |
|---|---|---|
| Buyer approved | Admin approves a pending buyer | "LAMBAT: Aprubado na ang iyong buyer account. ..." |
| Fisherfolk approved | Admin approves a request to connect with buyers (opens Mamimili) | "LAMBAT: Aprubado na ang iyong kahilingang makipag-ugnayan sa mga mamimili. ..." |
| Advisory published | Super Admin publishes an advisory | "LAMBAT: <title>. <message>" (Filipino version if the admin wrote one) |
| Catch timer ended | Server job: an ACTIVE catch reaches its estimated expiry | "LAMBAT: Tapos na ang tinatayang oras para sa iyong huling <species>. ..." |
| Welcome | Someone turns SMS alerts on (once) | "LAMBAT: Kumusta! I-save ang numerong ito bilang LAMBAT Alerts ..." |

## How it works

- Callers only call `enqueueSms()` (`Backend/src/services/smsQueue.service.ts`). It inserts a row in `SmsMessage`
  inside the same transaction as the approval / advisory / notification, so a failed text can never undo them.
- Every row has a unique `dedupeKey`, so a retried request, an overlapping job or a restart cannot make a second text.
- The SMS job (`runSmsJobs`) raises expiry alerts, settles texts left in doubt, sends the queue and follows delivery.
  It runs from `POST /api/internal/sms-run` (GitHub Actions every 5 minutes), from a timer inside the API
  (`SMS_SCHEDULER`), or by hand with `npm run job:sms`.
- Before each send the text is checked again: consent, stale, and per trigger (approval still valid, advisory still
  published, catch still ACTIVE with the same expiry).
- Statuses: `QUEUED` (in LAMBAT's queue, also while deferred by the plan limit), `SENDING`, `SENT` (TextBee accepted;
  `providerStatus` keeps pending / dispatched / sent), `DELIVERED`, `FAILED`, `SKIPPED` (with `skipReason`).
- A send that times out is never repeated blindly: TextBee is asked whether it received the text first.
- Plan limits (Free: 50/day, 300/month): LAMBAT counts accepted sends, keeps `TEXTBEE_URGENT_RESERVE` sends of the day
  for approvals and catch alerts, and pauses on a `429` until the next probe.

## Admin view

`GET /api/admin/sms` (admin) shows mode, usage against limits, counts by status and the last 50 texts.
`POST /api/admin/sms/run` (Super Admin) runs the job now.

## Tests

`TEST_DATABASE_URL=<empty test database> npm run test:sms` (fake TextBee, real database).
