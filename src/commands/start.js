import { cfg } from "../lib/config.js";

export default function register(bot, { log, botProfile }) {
  bot.command("start", async (ctx) => {
    const interval = cfg.WALLET_POLL_INTERVAL_MS;
    const max = cfg.MAX_WALLETS_PER_CHAT;

    const msg = [
      "Bot ini memantau aktivitas wallet (mis. yang kamu labeli sebagai BlackRock) dan mengirim notifikasi ke chat.",
      "",
      "Contoh cepat:",
      "/watch eth 0xABCDEF0123456789abcdef0123456789ABCDEF01 BlackRock",
      "/list",
      "/filter inbound on",
      "",
      "Catatan:",
      "1) Bot berbasis polling (interval saat ini: " + String(interval) + " ms).",
      "2) Untuk cakupan penuh, tiap chain butuh API key explorer (mis. ETHERSCAN_API_KEY untuk eth).",
      "3) Maks wallet per chat: " + String(max) + "."
    ].join("\n");

    log?.info("cmd start", { chatId: String(ctx.chat?.id ?? ""), hasMongo: !!cfg.MONGODB_URI });

    await ctx.reply(msg);
  });
}
