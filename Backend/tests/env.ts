// Must be imported first: it points the app at the TEST database and switches every real-world side effect off.
if (!process.env.TEST_DATABASE_URL) {
  console.error("\nSet TEST_DATABASE_URL to an EMPTY test database (migrations applied). These tests create and delete rows.\n");
  process.exit(1);
}
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.DIRECT_URL = process.env.TEST_DATABASE_URL;
process.env.JWT_SECRET = "test-secret-test-secret-test-secret-123456";
process.env.NODE_ENV = "test";
process.env.SMS_KICK = "off";          // no background sending: the tests call the dispatcher themselves
process.env.SMS_SCHEDULER = "off";
process.env.TEXTBEE_DRY_RUN = "false"; // tests use a fake TextBee, never the real one
process.env.TEXTBEE_API_KEY = "test-key";
process.env.TEXTBEE_DEVICE_ID = "test-device";
process.env.TEXTBEE_TEST_NUMBERS = "";
process.env.TEXTBEE_WEBHOOK_SECRET = "webhook-secret-for-tests-0123456789";
process.env.OTP_PEPPER = "x".repeat(40);
process.env.SMS_WEBHOOK_SECRET = "y".repeat(40);
process.env.CRON_SECRET = "z".repeat(40);
