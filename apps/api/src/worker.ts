import { captureError } from "./lib/sentry.js";
import { runReminders } from "./reminders/run.js";
import { pushEnabled } from "./reminders/senders.js";

/**
 * Reminder worker: runs at start, then at the top of every hour.
 * Each user is reminded once their local time reaches 09:00 (see SEND_FROM_HOUR), whatever their timezone.
 * Run it as its own process (`pnpm worker`), separate from the API.
 */
const HOUR = 60 * 60 * 1000;
let running = false;

async function tick() {
  if (running) return;
  running = true;
  const started = Date.now();
  try {
    const s = await runReminders();
    console.log(
      `[worker] ${new Date().toISOString()} users=${s.users} advanced=${s.advanced} reminders=${s.reminders} push=${s.pushDelivered} email=${s.emailsSent} (${Date.now() - started} ms)`,
    );
  } catch (err) {
    console.error("[worker] run failed", err);
    captureError(err, { job: "reminders" });
  } finally {
    running = false;
  }
}

function scheduleNext() {
  const now = Date.now();
  const delay = HOUR - (now % HOUR) + 5_000; // a few seconds past the hour
  setTimeout(() => {
    void tick().finally(scheduleNext);
  }, delay);
}

console.log(`[worker] started (push ${pushEnabled ? "on" : "off: set VAPID keys"})`);
void tick().finally(scheduleNext);
