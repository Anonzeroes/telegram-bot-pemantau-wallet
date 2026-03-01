export const cfg = {
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
  MONGODB_URI: process.env.MONGODB_URI || "",

  WALLET_POLL_INTERVAL_MS: (() => {
    const v = Number(process.env.WALLET_POLL_INTERVAL_MS || 60000);
    return Number.isFinite(v) && v > 5_000 ? v : 60_000;
  })(),

  MAX_WALLETS_PER_CHAT: (() => {
    const v = Number(process.env.MAX_WALLETS_PER_CHAT || 10);
    return Number.isFinite(v) && v > 0 ? Math.floor(v) : 10;
  })(),

  LOG_LEVEL: String(process.env.LOG_LEVEL || "info"),

  ETHERSCAN_API_KEY: process.env.ETHERSCAN_API_KEY || "",
  POLYGONSCAN_API_KEY: process.env.POLYGONSCAN_API_KEY || "",
  ARBISCAN_API_KEY: process.env.ARBISCAN_API_KEY || "",
  BASESCAN_API_KEY: process.env.BASESCAN_API_KEY || ""
};
