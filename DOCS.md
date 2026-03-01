Bot ini memantau aktivitas alamat wallet (misalnya wallet yang Anda labeli “BlackRock”) di beberapa EVM chain menggunakan API explorer Etherscan-family, lalu mengirim notifikasi ke chat Telegram.

Cara setup cepat
1) Set TELEGRAM_BOT_TOKEN
2) Set minimal satu API key chain (minimal ETHERSCAN_API_KEY untuk eth)
3) (Disarankan) Set MONGODB_URI agar watchlist dan cursor tahan restart
4) Jalankan bot

Env vars
1) TELEGRAM_BOT_TOKEN (wajib)
2) MONGODB_URI (opsional tapi sangat disarankan)
3) WALLET_POLL_INTERVAL_MS (opsional, default 60000)
4) MAX_WALLETS_PER_CHAT (opsional, default 10)
5) LOG_LEVEL (opsional, default info)
6) ETHERSCAN_API_KEY (wajib untuk chain eth)
7) POLYGONSCAN_API_KEY (opsional untuk polygon)
8) ARBISCAN_API_KEY (opsional untuk arbitrum)
9) BASESCAN_API_KEY (opsional untuk base)

Perintah
1) /start
Menampilkan ringkasan fungsi bot dan contoh.

2) /help
Menampilkan daftar perintah dan format.

3) /watch <chain> <address> [label...]
Contoh:
/watch eth 0xABCDEF... BlackRock
/watch eth 0x111111... Wallet Treasury

Catatan:
- chain: eth | polygon | arbitrum | base
- address harus format 0x + 40 hex
- label opsional

4) /unwatch <address>
Menghapus wallet dari watchlist untuk chat ini.

5) /list
Menampilkan semua watch untuk chat ini.

6) /filter
Tanpa argumen: tampilkan setting saat ini.

Sub-perintah:
/filter inbound on|off
/filter outbound on|off
/filter min <number>
/filter token add <symbolOrAddress>
/filter token clear

7) /status
Menampilkan jumlah watch, interval polling, last poll time, last poll error, dan chain yang aktif.

8) /last <address> [n]
Menampilkan N event terakhir yang sudah tersimpan untuk wallet itu (default 5, max 10).

Cara menambah wallet “BlackRock”
Jika Anda punya address yang ingin Anda labeli sebagai BlackRock, cukup tambahkan label saat /watch.
Contoh:
/watch eth 0xABCDEF0123456789abcdef0123456789ABCDEF01 BlackRock

Catatan rate limit
Explorer API sering punya batas request per detik. Kalau notifikasi telat atau sering error 429, naikkan WALLET_POLL_INTERVAL_MS.
