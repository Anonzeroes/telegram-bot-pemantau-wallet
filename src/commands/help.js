export default function register(bot) {
  bot.command("help", async (ctx) => {
    const msg = [
      "Perintah:",
      "/start",
      "/help",
      "/watch <chain> <address> [label...]",
      "/unwatch <address>",
      "/list",
      "/filter",
      "/filter inbound on|off",
      "/filter outbound on|off",
      "/filter min <number>",
      "/filter token add <symbolOrAddress>",
      "/filter token clear",
      "/status",
      "/last <address> [n]",
      "",
      "Chain yang dikenal: eth | polygon | arbitrum | base.",
      "Jika API key chain belum diset, chain tersebut akan nonaktif dan /watch akan ditolak."
    ].join("\n");

    await ctx.reply(msg);
  });
}
