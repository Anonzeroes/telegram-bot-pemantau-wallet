import { cfg } from "../lib/config.js";
import { enabledChains } from "../services/chains.js";
import { listWatches } from "../services/watches.js";
import { pollerState } from "../poller/state.js";

export default function register(bot, { log }) {
  bot.command("status", async (ctx) => {
    const chatId = String(ctx.chat?.id ?? "");

    const enabled = enabledChains().map((c) => c.key);
    const interval = cfg.WALLET_POLL_INTERVAL_MS;

    let watchCount = 0;
    if (cfg.MONGODB_URI) {
      const ws = await listWatches({ mongoUri: cfg.MONGODB_URI, log, chatId });
      watchCount = ws.length;
    }

    const msg = [
      "Status:",
      "Watched wallets (this chat): " + String(watchCount),
      "Polling interval ms: " + String(interval),
      "Last poll time: " + (pollerState.lastPollAt ? pollerState.lastPollAt.toISOString() : "(never)"),
      "Last poll error: " + (pollerState.lastPollError ? pollerState.lastPollError : "(none)"),
      "Chains enabled: " + (enabled.length ? enabled.join(", ") : "(none)"),
      "Mongo configured: " + (cfg.MONGODB_URI ? "true" : "false")
    ].join("\n");

    return ctx.reply(msg);
  });
}
