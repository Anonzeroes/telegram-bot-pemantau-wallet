Bot Telegram (grammY) untuk memantau aktivitas wallet di beberapa EVM chain (Etherscan-family) dan mengirim notifikasi ke chat.

Fitur utama
1) /watch untuk menambah wallet per chat (private atau group)
2) Polling berkala ke explorer API untuk mendeteksi transfer baru
3) Notifikasi rapi: label wallet, inbound/outbound, asset (native/token), amount, tx hash, timestamp, link explorer
4) State persisten di MongoDB: watchlist, filter per chat, cursor per watch, dedupe events
5) Tetap bisa boot walau MongoDB atau sebagian API key chain belum di-set (fitur chain terkait akan nonaktif)

Arsitektur singkat
1) src/index.js: boot, env sanity logs, runner polling Telegram, start poller
2) src/bot.js: wiring grammY, register commands, bot error handler
3) src/commands/*.js: modul per command
4) src/poller/poller.js: loop polling terpusat, tidak overlap, backoff sederhana
5) src/services/explorer/*.js: provider Etherscan-family per chain
6) src/lib/db.js: koneksi Mongo singleton + ensureIndexes
7) src/lib/log.js + src/lib/errors.js: logging aman dan error extraction

Setup
1) Install
- npm run install:root

2) Konfigurasi env
- Copy .env.sample menjadi .env (lokal) atau set env vars di host
- Wajib: TELEGRAM_BOT_TOKEN
- Direkomendasikan: MONGODB_URI (agar tahan restart)
- API key chain:
  - ETHERSCAN_API_KEY (wajib untuk chain eth)
  - POLYGONSCAN_API_KEY (opsional)
  - ARBISCAN_API_KEY (opsional)
  - BASESCAN_API_KEY (opsional)

3) Run
- Dev: npm run dev
- Prod: npm start

Command ringkas
1) /start
2) /help
3) /watch <chain> <address> [label...]
4) /unwatch <address>
5) /list
6) /filter (lihat dan ubah settings)
7) /status
8) /last <address> [n]

Catatan rate limit
- Explorer API biasanya punya rate limit per API key. Jika limit sering kena, naikkan WALLET_POLL_INTERVAL_MS.

Troubleshooting cepat
1) Bot tidak jalan: pastikan TELEGRAM_BOT_TOKEN ter-set
2) Tidak ada notifikasi: pastikan API key chain ter-set dan /watch memakai chain yang aktif
3) Mongo tidak ter-set: bot tetap jalan tapi state polling tidak persisten (akan warning di log)
