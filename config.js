require('dotenv').config();

const config = {
  // Token bot Discord (dari .env)
  botToken: process.env.DISCORD_BOT_TOKEN,

  // ID channel Discord tujuan notifikasi (dari .env)
  discordChannelId: process.env.DISCORD_CHANNEL_ID,

  // (Opsional) ID role yang akan di-mention saat ada yang live
  mentionRoleId: process.env.MENTION_ROLE_ID || null,

  // Daftar username TikTok yang dipantau (pisahkan dengan koma di .env)
  // Contoh: TIKTOK_USERNAMES=username1,username2,username3
  tiktokUsernames: process.env.TIKTOK_USERNAMES
    ? process.env.TIKTOK_USERNAMES.split(',').map(u => u.trim().replace('@', '').toLowerCase())
    : [],

  // Interval pengecekan dalam milidetik (default: 60 detik)
  checkInterval: parseInt(process.env.CHECK_INTERVAL_MS) || 60000,
};

// Validasi wajib
if (!config.botToken) {
  console.error('❌ DISCORD_BOT_TOKEN tidak ditemukan di .env!');
  process.exit(1);
}
if (!config.discordChannelId) {
  console.error('❌ DISCORD_CHANNEL_ID tidak ditemukan di .env!');
  process.exit(1);
}
if (config.tiktokUsernames.length === 0) {
  console.warn('⚠️  TIKTOK_USERNAMES kosong. Gunakan /addtiktok untuk menambahkan akun.');
}

module.exports = config;
