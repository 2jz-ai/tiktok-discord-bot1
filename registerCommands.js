require('dotenv').config();
const { REST, Routes, SlashCommandBuilder } = require('discord.js');

const commands = [
  new SlashCommandBuilder()
    .setName('addtiktok')
    .setDescription('Tambahkan akun TikTok ke daftar pantauan live')
    .addStringOption(opt =>
      opt.setName('username').setDescription('Username TikTok (tanpa @)').setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName('removetiktok')
    .setDescription('Hapus akun TikTok dari daftar pantauan')
    .addStringOption(opt =>
      opt.setName('username').setDescription('Username TikTok (tanpa @)').setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName('listtiktok')
    .setDescription('Lihat daftar akun TikTok yang sedang dipantau'),

  new SlashCommandBuilder()
    .setName('status')
    .setDescription('Cek status bot dan konfigurasi'),
].map(cmd => cmd.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_BOT_TOKEN);

(async () => {
  try {
    console.log('🔄 Mendaftarkan slash commands...');
    await rest.put(
      Routes.applicationCommands(process.env.DISCORD_CLIENT_ID),
      { body: commands }
    );
    console.log('✅ Slash commands berhasil didaftarkan!');
  } catch (err) {
    console.error('❌ Gagal mendaftarkan commands:', err);
  }
})();
