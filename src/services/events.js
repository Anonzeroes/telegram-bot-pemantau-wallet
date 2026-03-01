import { getDb } from "../lib/db.js";
import { safeErr } from "../lib/errors.js";

export async function insertEvent({ mongoUri, log, event }) {
  const db = await getDb(mongoUri, log);
  if (!db) return { ok: false, inserted: false, error: "DB_NOT_CONFIGURED" };

  const doc = { ...(event || {}) };
  delete doc._id;
  delete doc.createdAt;

  doc.createdAt = new Date();

  try {
    await db.collection("events").insertOne(doc);
    return { ok: true, inserted: true };
  } catch (e) {
    const msg = safeErr(e);
    // Duplicate key = dedupe hit
    if (String(msg).toLowerCase().includes("e11000")) return { ok: true, inserted: false, deduped: true };
    log?.error("db op failed", { col: "events", op: "insertOne", err: msg });
    return { ok: false, inserted: false, error: msg };
  }
}

export async function getLastEvents({ mongoUri, log, chatId, address, n = 5 }) {
  const db = await getDb(mongoUri, log);
  if (!db) return [];

  const lim = Math.max(1, Math.min(Number(n || 5), 10));

  try {
    return await db
      .collection("events")
      .find({ chatId: String(chatId), address: String(address) })
      .sort({ timestamp: -1 })
      .limit(lim)
      .toArray();
  } catch (e) {
    log?.error("db op failed", { col: "events", op: "find", err: safeErr(e) });
    return [];
  }
}
