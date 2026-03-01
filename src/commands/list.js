import { cfg } from "../lib/config.js";
import { listWatches } from "../services/watches.js";
import { getChatSettings } from "../services/state.js";
import { formatFilterSummary } from "../services/format.js";

function shortAddr(a) {
  const s = String(a || "");
  if (s.length < 12) return s;
  return s.slice(0, 6) + "…" + s.slice(-4);
}

export default function register(bot, { log }) {
  bot.command("list", async (ctx) => {
    const chatId = String(ctx.chat?.id ?? "");

    if (!cfg.MONGODB_URI) return ctx.reply("MONGODB_URI belum diset.");

    const watches = await listWatches({ mongoUri: cfg.MONGODB_URI, log, chatId });
    const settings = await getChatSettings({ mongoUri: cfg.MONGODB_URI, log, chatId });

    if (!watches.length) {
      return ctx.reply("Belum ada wallet yang dipantau. Tambah dengan /watch.");
    }

    const lines = [];
    lines.push("Wallet dipantau (" + String(watches.length) + ")");
    lines.push("Filter chat: " + formatFilterSummary(settings));
    lines.push("");

    for (const w of watches) {
      lines.push(String(w.chain) + " | " + shortAddr(w.address) + " | " + String(w.label || ""));
    }

    return ctx.reply(lines.join("\n"));
  });
}
