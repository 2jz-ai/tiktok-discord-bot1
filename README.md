# 🎵 TikTok Live Discord Bot

Bot Discord yang otomatis memantau dan mengirim notifikasi ketika akun TikTok tertentu mulai live.

---

## 📦 Instalasi

### 1. Clone / Download proyek ini

```bash
# Masuk ke folder proyek
cd tiktok-discord-bot
```

### 2. Install dependencies

```bash
npm install
```

### 3. Buat file `.env`

Salin file `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

Lalu isi dengan data kamu:

```env
DISCORD_BOT_TOKEN=token_bot_kamu
DISCORD_CLIENT_ID=client_id_bot_kamu
DISCORD_CHANNEL_ID=id_channel_tujuan
MENTION_ROLE_ID=               # opsional
TIKTOK_USERNAMES=username1,username2
CHECK_INTERVAL_MS=60000
```

---

## ⚙️ Cara Mendapatkan Token Bot Discord

1. Buka https://discord.com/developers/applications
2. Klik **New Application** → beri nama
3. Masuk ke tab **Bot** → klik **Reset Token** → salin tokennya
4. Aktifkan **Message Content Intent** di tab Bot
5. Masuk ke tab **OAuth2 > URL Generator**
   - Centang: `bot`, `applications.commands`
   - Bot Permissions: `Send Messages`, `Embed Links`, `Mention Everyone`
6. Salin URL yang dihasilkan → buka di browser → undang bot ke server

---

## 🚀 Menjalankan Bot

### Register slash commands (lakukan sekali)

```bash
npm run register
```

### Jalankan bot

```bash
npm start
```

### Mode development (auto-restart)

```bash
npm run dev
```

---

## 💬 Slash Commands

| Command | Keterangan |
|---|---|
| `/addtiktok <username>` | Tambah akun TikTok ke pantauan |
| `/removetiktok <username>` | Hapus akun dari pantauan |
| `/listtiktok` | Lihat semua akun yang dipantau |
| `/status` | Cek status bot |

---

## 📂 Struktur File

```
tiktok-discord-bot/
├── index.js              # File utama bot
├── tiktokMonitor.js      # Modul pemantau TikTok Live
├── config.js             # Konfigurasi dari .env
├── registerCommands.js   # Script register slash commands
├── package.json
├── .env.example
└── README.md
```

---

## ⚠️ Catatan Penting

- **Jangan set interval terlalu kecil** (minimal 30 detik) agar tidak kena rate-limit TikTok
- TikTok bisa memblokir request jika terlalu sering — gunakan interval 60 detik atau lebih
- Bot ini menggunakan scraping HTML publik, bukan API resmi TikTok
- Untuk penggunaan production, pertimbangkan menggunakan TikTok API resmi

---

## 🛠️ Troubleshooting

**Bot tidak mengirim notifikasi?**
- Pastikan `DISCORD_CHANNEL_ID` benar
- Pastikan bot memiliki izin `Send Messages` dan `Embed Links` di channel tersebut

**Pesan error "TOKEN_INVALID"?**
- Regenerate token bot di Discord Developer Portal

**TikTok selalu terbaca offline?**
- TikTok sering mengubah struktur HTML-nya. Cek `tiktokMonitor.js` dan update pengecekan `isLive` jika perlu
