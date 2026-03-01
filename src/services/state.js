import { getDb } from "../lib/db.js";
import { safeErr } from "../lib/errors.js";

export const DEFAULT_SETTINGS = {
  inbound: true,
  outbound: true,
  minAmount: null,
  tokenWhitelist: []
};

export async function upsertChat({ mongoUri, log, chat }) {
  const db = await getDb(mongoUri, log);
  if (!db) return null;

  const chatId = String(chat?.id ?? "");
  const type = String(chat?.type ?? "");
  const title = chat?.title ? String(chat.title) : "";

  try {
    await db.collection("chats").updateOne(
      { chatId },
      {
        $setOnInsert: { createdAt: new Date(), settings: { ...DEFAULT_SETTINGS } },
        $set: {
          type,
          title,
          updatedAt: new Date()
        }
      },
      { upsert: true }
    );

    const row = await db.collection("chats").findOne({ chatId });
    return row;
  } catch (e) {
    log?.error("db op failed", { col: "chats", op: "updateOne/findOne", err: safeErr(e) });
    return null;
  }
}

export async function getChatSettings({ mongoUri, log, chatId }) {
  const db = await getDb(mongoUri, log);
  if (!db) return { ...DEFAULT_SETTINGS };

  try {
    const row = await db.collection("chats").findOne({ chatId: String(chatId) });
    return { ...DEFAULT_SETTINGS, ...(row?.settings || {}) };
  } catch (e) {
    log?.error("db op failed", { col: "chats", op: "findOne", err: safeErr(e) });
    return { ...DEFAULT_SETTINGS };
  }
}

export async function updateChatSettings({ mongoUri, log, chatId, patch }) {
  const db = await getDb(mongoUri, log);
  if (!db) return { ok: false, settings: { ...DEFAULT_SETTINGS } };

  const mutable = { ...(patch || {}) };
  delete mutable._id;
  delete mutable.createdAt;

  try {
    await db.collection("chats").updateOne(
      { chatId: String(chatId) },
      {
        $setOnInsert: { settings: { ...DEFAULT_SETTINGS } },
        $set: { settings: mutable, updatedAt: new Date() }
      },
      { upsert: true }
    );

    const row = await db.collection("chats").findOne({ chatId: String(chatId) });
    return { ok: true, settings: { ...DEFAULT_SETTINGS, ...(row?.settings || {}) } };
  } catch (e) {
    log?.error("db op failed", { col: "chats", op: "updateOne", err: safeErr(e) });
    return { ok: false, settings: { ...DEFAULT_SETTINGS } };
  }
}
