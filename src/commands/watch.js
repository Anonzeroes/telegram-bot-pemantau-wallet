import { cfg } from "../lib/config.js";
import { getChain } from "../services/chains.js";
import { normalizeAddress, isValidEvmAddress, normalizeChain } from "../services/validate.js";
import { upsertChat, getChatSettings } from "../services/state.js";
import { addWatch, countWatchesForChat } from "../services/watches.js";
import { formatFilterSummary } from "../services/format.js";

export default function register(bot, { log }) {
  bot.command("watch", async (ctx) => {
    const chatId = String(ctx.chat?.id ?? "");
    const parts = String(ctx.match || "").trim().split(/\s+/).filter(Boolean);

    if (parts.length < 2) {
      return ctx.reply("Format: /watch <chain> <address> [label...]");
    }

    const chainKey = normalizeChain(parts[0]);
    const address = normalizeAddress(parts[1]);
    const label = parts.slice(2).join(" ").trim();

    const chain = getChain(chainKey);
    if (!chain) return ctx.reply("Chain tidak dikenal. Pilih: eth | polygon | arbitrum | base");
    if (!chain.apiKey) return ctx.reply("Chain " + chainKey + " nonaktif karena API key belum diset.");

    if (!isValidEvmAddress(address)) return ctx.reply("Address tidak valid. Harus format 0x + 40 hex.");

    if (!cfg.MONGODB_URI) {
      return ctx.reply("MONGODB_URI belum diset. Bot tetap bisa jalan, tapi watchlist/cursor tidak akan persisten. Set MONGODB_URI lalu coba lagi.");
    }

    await upsertChat({ mongoUri: cfg.MONGODB_URI, log, chat: ctx.chat });

    const count = await countWatchesForChat({ mongoUri: cfg.MONGODB_URI, log, chatId });
    if (count >= cfg.MAX_WALLETS_PER_CHAT) {
      return ctx.reply("Maksimal wallet per chat adalah " + String(cfg.MAX_WALLETS_PER_CHAT) + ". Hapus dulu dengan /unwatch.");
    }

    const defaultLabel = "Wallet " + String(count + 1);
    const finalLabel = label || defaultLabel;

    const r = await addWatch({ mongoUri: cfg.MONGODB_URI, log, chatId, chain: chainKey, address, label: finalLabel });
    if (!r.ok) return ctx.reply("Gagal menyimpan watch. Coba lagi nanti.");

    const settings = await getChatSettings({ mongoUri: cfg.MONGODB_URI, log, chatId });

    const msg = [
      "Watch ditambahkan:",
      "Chain: " + chainKey,
      "Address: " + address,
      "Label: " + finalLabel,
      "Filter: " + formatFilterSummary(settings)
    ].join("\n");

    log?.info("cmd watch", { chatId, chain: chainKey, address });
    return ctx.reply(msg);
  });
}
