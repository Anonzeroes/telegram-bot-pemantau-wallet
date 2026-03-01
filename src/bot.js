import { Bot } from "grammy";
import { cfg } from "./lib/config.js";
import { safeErr } from "./lib/errors.js";

export function createBot(token, { log, botProfile }) {
  const bot = new Bot(token);

  bot.catch((err) => {
    const e = err?.error;
    log?.error("bot error", {
      updateId: err?.ctx?.update?.update_id,
      err: safeErr(e)
    });
  });

  return bot;
}
