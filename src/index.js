import "dotenv/config";

import { cfg } from "./lib/config.js";
import { createLogger } from "./lib/log.js";
import { safeErr } from "./lib/errors.js";
import { getBotProfile } from "./lib/botProfile.js";
import { getDb, ensureIndexes } from "./lib/db.js";
import { createBot } from "./bot.js";
import { registerCommands } from "./commands/loader.js";
import { startPoller } from "./poller/poller.js";
import { CHAINS } from "./services/chains.js";

import { run } from "@grammyjs/runner";

process.on("unhandledRejection", (e) => {
  console.error("unhandledRejection", safeErr(e));
  process.exit(1);
});

process.on("uncaughtException", (e) => {
  console.error("uncaughtException", safeErr(e));
  process.exit(1);
});

function envBool(v) {
  return !!(v && String(v).trim());
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function boot() {
  const log = createLogger(cfg.LOG_LEVEL);
  const botProfile = getBotProfile();

  log.info("boot", {
    node: process.version,
    logLevel: cfg.LOG_LEVEL,
    telegramTokenSet: envBool(cfg.TELEGRAM_BOT_TOKEN),
    mongoSet: envBool(cfg.MONGODB_URI),
    chainKeysSet: {
      eth: envBool(cfg.ETHERSCAN_API_KEY),
      polygon: envBool(cfg.POLYGONSCAN_API_KEY),
      arbitrum: envBool(cfg.ARBISCAN_API_KEY),
      base: envBool(cfg.BASESCAN_API_KEY)
    }
  });

  if (!cfg.TELEGRAM_BOT_TOKEN) {
    console.error("TELEGRAM_BOT_TOKEN is required. Set it in env and redeploy.");
    process.exit(1);
  }

  // DB is optional but strongly recommended
  try {
    const db = await getDb(cfg.MONGODB_URI, log);
    if (db) await ensureIndexes(db, log);
    if (!db) log.warn("mongo not configured; running with limited persistence");
  } catch (e) {
    log.error("mongo init failed; continuing without db", { err: safeErr(e) });
  }

  const bot = createBot(cfg.TELEGRAM_BOT_TOKEN, { log, botProfile });

  try {
    await bot.init();
  } catch (e) {
    log.warn("bot init failed", { err: safeErr(e) });
  }

  await registerCommands(bot, { log, botProfile });

  try {
    await bot.api.setMyCommands([
      { command: "start", description: "Welcome & examples" },
      { command: "help", description: "How to use" },
      { command: "watch", description: "Add a wallet to watch" },
      { command: "unwatch", description: "Remove a watched wallet" },
      { command: "list", description: "List watched wallets" },
      { command: "filter", description: "Configure notification filters" },
      { command: "status", description: "Show bot status" },
      { command: "last", description: "Show last detected events" }
    ]);
  } catch (e) {
    log.warn("setMyCommands failed", { err: safeErr(e) });
  }

  // Start poller in-process
  startPoller({ bot, log, mongoUri: cfg.MONGODB_URI }).catch((e) => {
    log.error("poller crashed", { err: safeErr(e) });
  });

  // Polling start safety (delete webhook first)
  try {
    await bot.api.deleteWebhook({ drop_pending_updates: true });
  } catch (e) {
    log.warn("deleteWebhook failed", { err: safeErr(e) });
  }

  // Runner start with 409 conflict backoff
  let backoffMs = 2_000;
  const maxBackoffMs = 20_000;
  let restarting = false;

  async function startRunner() {
    if (restarting) return;
    restarting = true;

    while (true) {
      try {
        log.info("polling start", { concurrency: 1 });
        const runner = run(bot, { concurrency: 1 });
        await runner.task();
        log.warn("polling stopped unexpectedly; restarting", {});
      } catch (e) {
        const msg = safeErr(e);
        if (msg.includes("409") || msg.toLowerCase().includes("conflict")) {
          log.warn("telegram getUpdates conflict; backing off", { backoffMs, err: msg });
          await sleep(backoffMs);
          backoffMs = Math.min(maxBackoffMs, Math.floor(backoffMs * 2.5));
          continue;
        }
        log.error("runner failed", { err: msg });
        await sleep(backoffMs);
        backoffMs = Math.min(maxBackoffMs, Math.floor(backoffMs * 2));
      }
    }
  }

  // Memory log (once per minute)
  setInterval(() => {
    const m = process.memoryUsage();
    log.info("mem", {
      rssMB: Math.round(m.rss / 1e6),
      heapUsedMB: Math.round(m.heapUsed / 1e6)
    });
  }, 60_000).unref();

  // Log enabled chains at boot
  const chainStatus = Object.values(CHAINS).map((c) => ({ chain: c.key, enabled: !!c.apiKey }));
  log.info("chains", { chainStatus });
  log.info("botProfile", { botProfile });

  await startRunner();
}

boot().catch((e) => {
  console.error("boot failed", safeErr(e));
  process.exit(1);
});
