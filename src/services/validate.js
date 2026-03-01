export function normalizeChain(chain) {
  return String(chain || "").trim().toLowerCase();
}

export function normalizeAddress(address) {
  return String(address || "").trim().toLowerCase();
}

export function isValidEvmAddress(address) {
  const a = normalizeAddress(address);
  return /^0x[a-f0-9]{40}$/.test(a);
}

export function parseNumberMaybe(s) {
  const n = Number(String(s || "").trim());
  if (!Number.isFinite(n)) return null;
  return n;
}
