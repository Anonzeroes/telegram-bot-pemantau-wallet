import { MongoClient } from "mongodb";
import { safeErr } from "./errors.js";

let _client = null;
let _db = null;
let _ensured = false;

export async function getDb(mongoUri, log) {
  if (!mongoUri) return null;
  if (_db) return _db;

  _client = new MongoClient(mongoUri, { maxPoolSize: 5, ignoreUndefined: true });
  try {
    await _client.connect();
    _db = _client.db();
    if (log) log.info("db connected", { mongoConfigured: true });
    return _db;
  } catch (e) {
    if (log) log.error("db connect failed", { err: safeErr(e) });
    throw e;
  }
}

export async function ensureIndexes(db, log) {
  if (!db || _ensured) return;
  _ensured = true;

  try {
    await db.collection("chats").createIndex({ chatId: 1 }, { unique: true });
    await db.collection("watches").createIndex({ chatId: 1, chain: 1, address: 1 }, { unique: true });

    // Dedupe key (keep it explicit; do not create any _id index)
    await db.collection("events").createIndex(
      { chatId: 1, chain: 1, address: 1, txHash: 1, tokenAddress: 1, direction: 1 },
      { unique: true, name: "events_dedupe" }
    );

    await db.collection("events").createIndex({ chatId: 1, chain: 1, address: 1, timestamp: -1 });

    if (log) log.info("db indexes ensured");
  } catch (e) {
    if (log) log.error("db ensureIndexes failed", { err: safeErr(e) });
  }
}
