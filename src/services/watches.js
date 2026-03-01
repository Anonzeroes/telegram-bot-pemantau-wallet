import { getDb } from "../lib/db.js";
import { safeErr } from "../lib/errors.js";

export async function countWatchesForChat({ mongoUri, log, chatId }) {
  const db = await getDb(mongoUri, log);
  if (!db) return 0;
  try {
    return await db.collection("watches").countDocuments({ chatId: String(chatId) });
  } catch (e) {
    log?.error("db op failed", { col: "watches", op: "countDocuments", err: safeErr(e) });
    return 0;
  }
}

export async function addWatch({ mongoUri, log, chatId, chain, address, label }) {
  const db = await getDb(mongoUri, log);
  if (!db) return { ok: false, error: "DB_NOT_CONFIGURED" };

  try {
    await db.collection("watches").updateOne(
      { chatId: String(chatId), chain: String(chain), address: String(address) },
      {
        $setOnInsert: {
          createdAt: new Date(),
          lastCursor: { lastSeenBlock: null },
          label: String(label || "")
        },
        $set: {
          label: String(label || ""),
          updatedAt: new Date()
        }
      },
      { upsert: true }
    );

    const row = await db.collection("watches").findOne({ chatId: String(chatId), chain: String(chain), address: String(address) });
    return { ok: true, watch: row };
  } catch (e) {
    log?.error("db op failed", { col: "watches", op: "updateOne/findOne", err: safeErr(e) });
    return { ok: false, error: safeErr(e) };
  }
}

export async function removeWatch({ mongoUri, log, chatId, address }) {
  const db = await getDb(mongoUri, log);
  if (!db) return { ok: false, error: "DB_NOT_CONFIGURED" };

  try {
    const r = await db.collection("watches").deleteMany({ chatId: String(chatId), address: String(address) });
    return { ok: true, deleted: r.deletedCount || 0 };
  } catch (e) {
    log?.error("db op failed", { col: "watches", op: "deleteMany", err: safeErr(e) });
    return { ok: false, error: safeErr(e) };
  }
}

export async function listWatches({ mongoUri, log, chatId }) {
  const db = await getDb(mongoUri, log);
  if (!db) return [];

  try {
    return await db.collection("watches").find({ chatId: String(chatId) }).sort({ }).toArray();
  } catch (e) {
    log?.error("db op failed", { col: "watches", op: "find", err: safeErr(e) });
    return [];
  }
}

export async function listAllWatches({ mongoUri, log }) {
  const db = await getDb(mongoUri, log);
  if (!db) return [];

  try {
    return await db.collection("watches").find({}).toArray();
  } catch (e) {
    log?.error("db op failed", { col: "watches", op: "find", err: safeErr(e) });
    return [];
  }
}

export async function updateWatchCursor({ mongoUri, log, chatId, chain, address, lastSeenBlock }) {
  const db = await getDb(mongoUri, log);
  if (!db) return { ok: false };

  try {
    await db.collection("watches").updateOne(
      { chatId: String(chatId), chain: String(chain), address: String(address) },
      {
        $setOnInsert: { createdAt: new Date() },
        $set: { lastCursor: { lastSeenBlock: lastSeenBlock ?? null }, updatedAt: new Date() }
      },
      { upsert: false }
    );
    return { ok: true };
  } catch (e) {
    log?.error("db op failed", { col: "watches", op: "updateOne(cursor)", err: safeErr(e) });
    return { ok: false };
  }
}
