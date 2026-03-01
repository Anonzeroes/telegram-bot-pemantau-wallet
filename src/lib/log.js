const levels = { debug: 10, info: 20, warn: 30, error: 40 };

function nowIso() {
  return new Date().toISOString();
}

export function createLogger(level = "info") {
  const min = levels[String(level || "info").toLowerCase()] ?? levels.info;

  function emit(lvl, msg, meta) {
    const n = levels[lvl] ?? 20;
    if (n < min) return;
    const payload = {
      ts: nowIso(),
      level: lvl,
      msg: String(msg || ""),
      ...(meta && typeof meta === "object" ? meta : {})
    };
    const line = JSON.stringify(payload);
    if (lvl === "error") console.error(line);
    else if (lvl === "warn") console.warn(line);
    else console.log(line);
  }

  return {
    debug: (msg, meta) => emit("debug", msg, meta),
    info: (msg, meta) => emit("info", msg, meta),
    warn: (msg, meta) => emit("warn", msg, meta),
    error: (msg, meta) => emit("error", msg, meta)
  };
}
