import { runReminders } from "./reminders/run.js";
import { syncAllBanks } from "./sync/bank.js";
import { checkAllSpotify } from "./sync/spotify.js";
import { bankEnabled } from "./lib/enablebanking.js";
import { spotifyEnabled } from "./sync/spotify.js";

/**
 * Daily jobs (Vercel Cron, or the worker once a day): refresh real subscription data first
 * (bank charges, Spotify plan) so that reminders and cancellations are based on it.
 */
export async function runDailyJobs() {
  const bank = bankEnabled() ? await syncAllBanks() : null;
  const spotify = spotifyEnabled() ? await checkAllSpotify() : null;
  const reminders = await runReminders();
  return { bank, spotify, reminders };
}
