import { cfg } from "./config.js";

export function getBotProfile() {
  const supported = ["eth", "polygon", "arbitrum", "base"].join(", ");
  const max = cfg.MAX_WALLETS_PER_CHAT;
  return [
    "Purpose: Monitor wallet activity (e.g., a wallet you label as BlackRock) on EVM chains via explorer APIs and send Telegram notifications.",
    "Public commands: /start /help /watch /unwatch /list /filter /status /last.",
    "Rules: Max wallets per chat is " + String(max) + ". Supported chains: " + supported + ". Some chains require API keys; missing keys disable that chain.",
    "Notes: This bot is polling-based; alerts may be delayed by the polling interval and provider rate limits."
  ].join("\n");
}
