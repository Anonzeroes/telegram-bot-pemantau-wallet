import { cfg } from "../lib/config.js";
import { normalizeAddress, isValidEvmAddress } from "../services/validate.js";
import { removeWatch } from "../services/watches.js";

export default function register(bot, { log }) {
  bot.command("unwatch", async (ctx) => {
    const chatId = String(ctx.chat?.id ?? "");
    const arg = String(ctx.match || "").trim();
    if (!arg) return ctx.reply("Format: /unwatch <address>");

    const address = normalizeAddress(arg);
    if (!isValidEvmAddress(address)) return ctx.reply("Address tidak valid.");

    if (!cfg.MONGODB_URI) return ctx.reply("MONGODB_URI belum diset.");

    const r = await removeWatch({ mongoUri: cfg.MONGODB_URI, log, chatId, address });
    if (!r.ok) return ctx.reply("Gagal menghapus watch.");

    if (!r.deleted) return ctx.reply("Address itu tidak ada di watchlist chat ini.");

    log?.info("cmd unwatch", { chatId, address, deleted: r.deleted });
    return ctx.reply("OK. Dihapus: " + String(r.deleted));
  });
}
