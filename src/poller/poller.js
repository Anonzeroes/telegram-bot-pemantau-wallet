import { cfg } from "../lib/config.js";
import { safeErr } from "../lib/errors.js";
import { enabledChains, getChain } from "../services/chains.js";
import { listAllWatches, updateWatchCursor } from "../services/watches.js";
import { getChatSettings } from "../services/state.js";
import { fetchNativeTxs, fetchTokenTransfers } from "../services/explorer/etherscanTransfers.js";
import { buildExplorerTxUrl, formatNotification } from "../services/format.js";
import { insertEvent } from "../services/events.js";
import { pollerState } from "./state.js";

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function directionFor(address, from, to) {
  const a = String(address || "").toLowerCase();
  const f = String(from || "").toLowerCase();
  const t = String(to || "").toLowerCase();
  if (t === a && f !== a) return "in";
  if (f === a && t !== a) return "out";
  return "unknown";
}

function passesFilters({ settings, ev }) {
  const inboundOn = settings?.inbound !== false;
  const outboundOn = settings?.outbound !== false;
  if (ev.direction === "in" && !inboundOn) return false;
  if (ev.direction === "out" && !outboundOn) return false;

  const min = settings?.minAmount;
  if (min !== null && min !== undefined) {
    const a = Number(ev.amount);
    if (Number.isFinite(a)) {
      if (a < Number(min)) return false;
    }
  }

  const wl = Array.isArray(settings?.tokenWhitelist) ? settings.tokenWhitelist : [];
  if (wl.length && ev.asset === "token") {
    const sym = String(ev.tokenSymbol || "").toLowerCase();
    const addr = String(ev.tokenAddress || "").toLowerCase();
    const ok = wl.some((x) => {
      const t = String(x || "").toLowerCase();
      return t === sym || t === addr;
    });
    if (!ok) return false;
  }

  return true;
}

function weiToEthApprox(weiStr) {
  // Simple approximation for notifications and filtering.
  // Not for accounting accuracy.
  const s = String(weiStr || "0");
  if (!/^\d+$/.test(s)) return null;
  if (s.length <= 18) {
    const padded = s.padStart(19, "0");
    const intPart = padded.slice(0, padded.length - 18).replace(/^0+/, "") || "0";
    const frac = padded.slice(-18).replace(/0+$/, "");
    const out = frac ? (intPart + "." + frac.slice(0, 6)) : intPart;
    return Number(out);
  }
  const intPart = s.slice(0, s.length - 18);
  const frac = s.slice(-18).replace(/0+$/, "");
  const out = frac ? (intPart + "." + frac.slice(0, 6)) : intPart;
  return Number(out);
}

function tokenValueToAmount(valueStr, decimals) {
  const s = String(valueStr || "0");
  const d = Number(decimals || 0);
  if (!/^\d+$/.test(s)) return null;
  if (!Number.isFinite(d) || d < 0 || d > 36) return null;

  if (d === 0) return Number(s);

  if (s.length <= d) {
    const padded = s.padStart(d + 1, "0");
    const intPart = padded.slice(0, padded.length - d).replace(/^0+/, "") || "0";
    const frac = padded.slice(-d).replace(/0+$/, "");
    const out = frac ? (intPart + "." + frac.slice(0, 6)) : intPart;
    return Number(out);
  }

  const intPart = s.slice(0, s.length - d);
  const frac = s.slice(-d).replace(/0+$/, "");
  const out = frac ? (intPart + "." + frac.slice(0, 6)) : intPart;
  return Number(out);
}

async function processWatch({ bot, log, mongoUri, watch }) {
  const chain = getChain(watch.chain);
  if (!chain || !chain.apiKey) return { processed: 0, skipped: true };

  const startBlock = watch?.lastCursor?.lastSeenBlock ?? 0;

  const [nativeRes, tokenRes] = await Promise.all([
    fetchNativeTxs({ chain, address: watch.address, startBlock, log }),
    fetchTokenTransfers({ chain, address: watch.address, startBlock, log })
  ]);

  if (!nativeRes.ok && !tokenRes.ok) {
    const err = nativeRes.error || tokenRes.error || "EXPLORER_FAILED";
    return { processed: 0, error: err };
  }

  const nativeItems = nativeRes.ok ? nativeRes.items : [];
  const tokenItems = tokenRes.ok ? tokenRes.items : [];

  // Merge and sort
  const merged = [];
  for (const it of nativeItems) merged.push(it);
  for (const it of tokenItems) merged.push(it);

  merged.sort((a, b) => {
    const ab = Number(a.blockNumber || 0);
    const bb = Number(b.blockNumber || 0);
    if (ab !== bb) return ab - bb;
    const at = Number(a.timestamp || 0);
    const bt = Number(b.timestamp || 0);
    if (at !== bt) return at - bt;
    return String(a.txHash).localeCompare(String(b.txHash));
  });

  let maxBlock = startBlock || 0;
  let processed = 0;

  const settings = await getChatSettings({ mongoUri, log, chatId: watch.chatId });

  for (const it of merged) {
    if (it.isError) continue;

    const blockNum = Number(it.blockNumber || 0);
    if (Number.isFinite(blockNum) && blockNum > maxBlock) maxBlock = blockNum;

    const dir = directionFor(watch.address, it.from, it.to);

    let ev = null;
    if (it.kind === "native") {
      const amt = weiToEthApprox(it.value);
      if (amt === null) continue;

      ev = {
        chatId: String(watch.chatId),
        chain: chain.key,
        address: String(watch.address),
        txHash: String(it.txHash),
        direction: dir,
        asset: "native",
        amount: String(amt),
        blockNumber: blockNum || null,
        timestamp: Number(it.timestamp || 0) || null,
        explorerUrl: buildExplorerTxUrl(chain, it.txHash),
        createdAt: new Date()
      };
    } else {
      const amt = tokenValueToAmount(it.value, it.tokenDecimal);
      if (amt === null) continue;

      ev = {
        chatId: String(watch.chatId),
        chain: chain.key,
        address: String(watch.address),
        txHash: String(it.txHash),
        direction: dir,
        asset: "token",
        tokenSymbol: it.tokenSymbol || "",
        tokenAddress: it.tokenAddress || "",
        amount: String(amt),
        blockNumber: blockNum || null,
        timestamp: Number(it.timestamp || 0) || null,
        explorerUrl: buildExplorerTxUrl(chain, it.txHash),
        createdAt: new Date()
      };
    }

    if (!passesFilters({ settings, ev })) continue;

    const ins = await insertEvent({ mongoUri, log, event: ev });
    if (!ins.ok) continue;
    if (!ins.inserted) continue;

    processed++;

    const text = formatNotification({ chain, watch, ev });
    try {
      await bot.api.sendMessage(Number(watch.chatId), text);
    } catch (e) {
      log.warn("telegram send failed", { chatId: String(watch.chatId), err: safeErr(e) });
      try {
        await bot.api.sendMessage(Number(watch.chatId), "New event detected but failed to format/send fully. Tx: " + String(ev.explorerUrl || ""));
      } catch (e2) {
        log.error("telegram fallback send failed", { chatId: String(watch.chatId), err: safeErr(e2) });
      }
    }
  }

  if (maxBlock && maxBlock !== startBlock) {
    await updateWatchCursor({ mongoUri, log, chatId: watch.chatId, chain: watch.chain, address: watch.address, lastSeenBlock: maxBlock });
  }

  return { processed };
}

let _running = false;

export async function startPoller({ bot, log, mongoUri }) {
  if (_running) return;
  _running = true;

  log.info("poller started", { intervalMs: cfg.WALLET_POLL_INTERVAL_MS });

  let cycle = 0;
  while (_running) {
    cycle++;
    pollerState.lastPollAt = new Date();
    pollerState.lastPollError = "";

    const enabled = enabledChains();
    try {
      const watches = await listAllWatches({ mongoUri, log });
      const activeWatches = watches.filter((w) => {
        const c = getChain(w.chain);
        return !!(c && c.apiKey);
      });

      log.info("poller cycle", { cycle, watchesTotal: watches.length, watchesActive: activeWatches.length, enabledChains: enabled.map((c) => c.key).join(",") });

      let processedTotal = 0;
      for (const w of activeWatches) {
        const r = await processWatch({ bot, log, mongoUri, watch: w });
        processedTotal += r.processed || 0;
      }

      pollerState.lastCycleProcessed = processedTotal;
    } catch (e) {
      const msg = safeErr(e);
      pollerState.lastPollError = msg;
      log.error("poller cycle failed", { err: msg });
    }

    await sleep(cfg.WALLET_POLL_INTERVAL_MS);
  }
}
