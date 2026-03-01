import { cfg } from "../lib/config.js";
import { normalizeAddress, isValidEvmAddress } from "../services/validate.js";
import { getLastEvents } from "../services/events.js";

function shortAddr(a) {
  const s = String(a || "");
  if (s.length < 12) return s;
  return s.slice(0, 6) + "…" + s.slice(-4);
}

export default function register(bot, { log }) {
  bot.command("last", async (ctx) => {
    const chatId = String(ctx.chat?.id ?? "");

    if (!cfg.MONGODB_URI) return ctx.reply("MONGODB_URI belum diset.");

    const parts = String(ctx.match || "").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return ctx.reply("Format: /last <address> [n]");

    const address = normalizeAddress(parts[0]);
    if (!isValidEvmAddress(address)) return ctx.reply("Address tidak valid.");

    const n = parts[1] ? Number(parts[1]) : 5;
    const rows = await getLastEvents({ mongoUri: cfg.MONGODB_URI, log, chatId, address, n });

    if (!rows.length) return ctx.reply("Belum ada event tersimpan untuk address itu.");

    const lines = [];
    lines.push("Last events for " + shortAddr(address));
    lines.push("");

    for (const r of rows) {
      const dir = r.direction === "in" ? "IN" : r.direction === "out" ? "OUT" : "UNKNOWN";
      const asset = r.asset === "native" ? "native" : (r.tokenSymbol || "token");
      const when = r.timestamp ? new Date(Number(r.timestamp) * 1000).toISOString() : "";
      lines.push(String(r.chain) + " | " + dir + " | " + asset + " | " + String(r.amount) + (when ? (" | " + when) : ""));
      if (r.explorerUrl) lines.push(String(r.explorerUrl));
      lines.push("");
    }

    return ctx.reply(lines.join("\n").trim());
  });
}
