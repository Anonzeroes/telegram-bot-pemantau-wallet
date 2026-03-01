function shortAddr(a) {
  const s = String(a || "");
  if (s.length < 12) return s;
  return s.slice(0, 6) + "…" + s.slice(-4);
}

function fmtTs(unixSeconds) {
  const n = Number(unixSeconds);
  if (!Number.isFinite(n) || n <= 0) return "";
  return new Date(n * 1000).toISOString();
}

export function buildExplorerTxUrl(chain, txHash) {
  return String(chain.explorerBase || "").replace(/\/+$/, "") + "/tx/" + String(txHash);
}

export function buildExplorerAddrUrl(chain, address) {
  return String(chain.explorerBase || "").replace(/\/+$/, "") + "/address/" + String(address);
}

export function formatNotification({ chain, watch, ev }) {
  const dir = ev.direction === "in" ? "IN" : ev.direction === "out" ? "OUT" : "UNKNOWN";
  const assetLine = ev.asset === "native"
    ? "Asset: native"
    : ("Asset: " + (ev.tokenSymbol ? ev.tokenSymbol : "token") + (ev.tokenAddress ? (" (" + shortAddr(ev.tokenAddress) + ")") : ""));

  const when = fmtTs(ev.timestamp);
  const txUrl = ev.explorerUrl || "";

  const lines = [
    "Wallet: " + String(watch.label || shortAddr(watch.address)) + " (" + chain.key + ")",
    "Direction: " + dir,
    assetLine,
    "Amount: " + String(ev.amount || ""),
    "Tx: " + shortAddr(ev.txHash),
    when ? ("Time: " + when) : "",
    txUrl ? ("Link: " + txUrl) : ""
  ].filter(Boolean);

  return lines.join("\n");
}

export function formatFilterSummary(settings) {
  const inbound = settings?.inbound !== false;
  const outbound = settings?.outbound !== false;
  const min = settings?.minAmount ?? null;
  const wl = Array.isArray(settings?.tokenWhitelist) ? settings.tokenWhitelist : [];

  const parts = [
    "inbound=" + (inbound ? "on" : "off"),
    "outbound=" + (outbound ? "on" : "off"),
    "min=" + (min === null ? "(none)" : String(min)),
    "tokenWhitelist=" + (wl.length ? wl.join(",") : "(all)")
  ];

  return parts.join(" | ");
}
