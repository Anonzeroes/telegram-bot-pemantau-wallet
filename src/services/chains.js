import { cfg } from "../lib/config.js";

export const CHAINS = {
  eth: {
    key: "eth",
    name: "Ethereum",
    apiBase: "https://api.etherscan.io/api",
    explorerBase: "https://etherscan.io",
    apiKey: cfg.ETHERSCAN_API_KEY
  },
  polygon: {
    key: "polygon",
    name: "Polygon",
    apiBase: "https://api.polygonscan.com/api",
    explorerBase: "https://polygonscan.com",
    apiKey: cfg.POLYGONSCAN_API_KEY
  },
  arbitrum: {
    key: "arbitrum",
    name: "Arbitrum",
    apiBase: "https://api.arbiscan.io/api",
    explorerBase: "https://arbiscan.io",
    apiKey: cfg.ARBISCAN_API_KEY
  },
  base: {
    key: "base",
    name: "Base",
    apiBase: "https://api.basescan.org/api",
    explorerBase: "https://basescan.org",
    apiKey: cfg.BASESCAN_API_KEY
  }
};

export function isChainSupported(chain) {
  return !!CHAINS[String(chain || "").toLowerCase()];
}

export function getChain(chain) {
  return CHAINS[String(chain || "").toLowerCase()] || null;
}

export function isChainEnabled(chain) {
  const c = getChain(chain);
  return !!(c && c.apiKey);
}

export function enabledChains() {
  return Object.values(CHAINS).filter((c) => !!c.apiKey);
}
