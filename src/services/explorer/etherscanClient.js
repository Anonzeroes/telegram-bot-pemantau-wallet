import { safeErr } from "../../lib/errors.js";

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function withTimeout(ms) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  return { signal: ctrl.signal, clear: () => clearTimeout(t) };
}

function qs(obj) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(obj || {})) {
    if (v === undefined || v === null || v === "") continue;
    p.set(k, String(v));
  }
  return p.toString();
}

export async function etherscanGet({ apiBase, apiKey, params, timeoutMs = 15_000, retries = 2, log, meta = {} }) {
  const url = apiBase + "?" + qs({ ...params, apikey: apiKey });

  let attempt = 0;
  while (true) {
    attempt++;
    const t = withTimeout(timeoutMs);
    try {
      const r = await fetch(url, { signal: t.signal, headers: { "User-Agent": "WalletWatchBot/1.0" } });
      const text = await r.text();
      let json = null;
      try { json = JSON.parse(text); } catch {}

      if (!r.ok) {
        const err = json?.message || json?.error || text || "HTTP_ERROR";
        throw new Error("explorer http " + r.status + ": " + String(err));
      }

      // Etherscan-family: { status:"1"|"0", message:"OK"|"No transactions found"|"NOTOK", result:[]|... }
      return { ok: true, json, text };
    } catch (e) {
      const err = safeErr(e);
      if (log) log.warn("explorer request failed", { ...meta, attempt, err });

      const retryable = err.includes("429") || err.includes("timeout") || err.includes("ECONN") || err.includes("network") || err.includes("AbortError");
      if (attempt <= retries && retryable) {
        await sleep(400 * attempt);
        continue;
      }

      return { ok: false, json: null, text: "", error: err };
    } finally {
      t.clear();
    }
  }
}
