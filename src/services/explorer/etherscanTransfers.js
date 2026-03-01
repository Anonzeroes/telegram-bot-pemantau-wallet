import { etherscanGet } from "./etherscanClient.js";

function asNum(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function normalizeAddress(a) {
  return String(a || "").toLowerCase();
}

export async function fetchNativeTxs({ chain, address, startBlock, log }) {
  const res = await etherscanGet({
    apiBase: chain.apiBase,
    apiKey: chain.apiKey,
    params: {
      module: "account",
      action: "txlist",
      address,
      startblock: startBlock ?? 0,
      endblock: 99999999,
      sort: "asc"
    },
    timeoutMs: 15_000,
    retries: 2,
    log,
    meta: { chain: chain.key, feature: "txlist" }
  });

  if (!res.ok) return { ok: false, items: [], error: res.error || "EXPLORER_ERROR" };
  const json = res.json || {};
  const status = String(json.status || "");
  const message = String(json.message || "");
  const result = Array.isArray(json.result) ? json.result : [];

  if (status === "0" && message.toLowerCase().includes("no transactions")) return { ok: true, items: [] };
  if (!Array.isArray(result)) return { ok: true, items: [] };

  const items = result.map((r) => {
    const ts = asNum(r.timeStamp);
    return {
      kind: "native",
      txHash: String(r.hash || "").toLowerCase(),
      blockNumber: asNum(r.blockNumber),
      timestamp: ts,
      from: normalizeAddress(r.from),
      to: normalizeAddress(r.to),
      value: String(r.value || "0"),
      isError: String(r.isError || "0") === "1"
    };
  });

  return { ok: true, items };
}

export async function fetchTokenTransfers({ chain, address, startBlock, log }) {
  const res = await etherscanGet({
    apiBase: chain.apiBase,
    apiKey: chain.apiKey,
    params: {
      module: "account",
      action: "tokentx",
      address,
      startblock: startBlock ?? 0,
      endblock: 99999999,
      sort: "asc"
    },
    timeoutMs: 15_000,
    retries: 2,
    log,
    meta: { chain: chain.key, feature: "tokentx" }
  });

  if (!res.ok) return { ok: false, items: [], error: res.error || "EXPLORER_ERROR" };
  const json = res.json || {};
  const status = String(json.status || "");
  const message = String(json.message || "");
  const result = Array.isArray(json.result) ? json.result : [];

  if (status === "0" && message.toLowerCase().includes("no transactions")) return { ok: true, items: [] };
  if (!Array.isArray(result)) return { ok: true, items: [] };

  const items = result.map((r) => {
    const ts = asNum(r.timeStamp);
    return {
      kind: "token",
      txHash: String(r.hash || "").toLowerCase(),
      blockNumber: asNum(r.blockNumber),
      timestamp: ts,
      from: normalizeAddress(r.from),
      to: normalizeAddress(r.to),
      tokenSymbol: String(r.tokenSymbol || "").trim(),
      tokenAddress: normalizeAddress(r.contractAddress),
      tokenDecimal: asNum(r.tokenDecimal) ?? 0,
      value: String(r.value || "0")
    };
  });

  return { ok: true, items };
}
