import { cfg } from "../lib/config.js";
import { getChatSettings, updateChatSettings } from "../services/state.js";
import { parseNumberMaybe } from "../services/validate.js";
import { formatFilterSummary } from "../services/format.js";

function onOff(v) {
  const s = String(v || "").toLowerCase();
  if (s === "on") return true;
  if (s === "off") return false;
  return null;
}

export default function register(bot, { log }) {
  bot.command("filter", async (ctx) => {
    const chatId = String(ctx.chat?.id ?? "");
    const raw = String(ctx.match || "").trim();

    if (!cfg.MONGODB_URI) return ctx.reply("MONGODB_URI belum diset.");

    const current = await getChatSettings({ mongoUri: cfg.MONGODB_URI, log, chatId });

    if (!raw) {
      return ctx.reply("Filter saat ini: " + formatFilterSummary(current));
    }

    const parts = raw.split(/\s+/).filter(Boolean);
    const cmd = String(parts[0] || "").toLowerCase();

    let next = { ...current };

    if (cmd === "inbound") {
      const v = onOff(parts[1]);
      if (v === null) return ctx.reply("Format: /filter inbound on|off");
      next.inbound = v;
    } else if (cmd === "outbound") {
      const v = onOff(parts[1]);
      if (v === null) return ctx.reply("Format: /filter outbound on|off");
      next.outbound = v;
    } else if (cmd === "min") {
      const n = parseNumberMaybe(parts[1]);
      if (n === null) return ctx.reply("Format: /filter min <number>");
      next.minAmount = n;
    } else if (cmd === "token") {
      const sub = String(parts[1] || "").toLowerCase();
      if (sub === "add") {
        const tok = String(parts[2] || "").trim();
        if (!tok) return ctx.reply("Format: /filter token add <symbolOrAddress>");
        const wl = Array.isArray(next.tokenWhitelist) ? next.tokenWhitelist.slice(0) : [];
        if (!wl.includes(tok)) wl.push(tok);
        next.tokenWhitelist = wl;
      } else if (sub === "clear") {
        next.tokenWhitelist = [];
      } else {
        return ctx.reply("Format: /filter token add <symbolOrAddress> atau /filter token clear");
      }
    } else {
      return ctx.reply("Opsi filter tidak dikenal. Coba /help");
    }

    const r = await updateChatSettings({ mongoUri: cfg.MONGODB_URI, log, chatId, patch: next });
    if (!r.ok) return ctx.reply("Gagal menyimpan filter.");

    log?.info("cmd filter", { chatId, patch: cmd });
    return ctx.reply("OK. Filter sekarang: " + formatFilterSummary(r.settings));
  });
}
