const { Client, GatewayIntentBits, EmbedBuilder, ActivityType } = require('discord.js');
const TikTokMonitor = require('./tiktokMonitor');
const config = require('./config');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

const monitor = new TikTokMonitor(config.tiktokUsernames);

client.once('ready', () => {
  console.log(`✅ Bot aktif sebagai: ${client.user.tag}`);
  client.user.setActivity('TikTok Live 👀', { type: ActivityType.Watching });

  // Mulai monitoring TikTok
  monitor.start(async (liveData) => {
    await notifyLive(liveData);
  });

  console.log(`🔍 Memantau akun TikTok: ${config.tiktokUsernames.join(', ')}`);
});

async function notifyLive(liveData) {
  const channel = client.channels.cache.get(config.discordChannelId);
  if (!channel) {
    console.error('❌ Channel tidak ditemukan! Cek DISCORD_CHANNEL_ID di config.');
    return;
  }

  const embed = new EmbedBuilder()
    .setColor('#FF0050')
    .setTitle(`🔴 ${liveData.username} Sedang LIVE di TikTok!`)
    .setURL(`https://www.tiktok.com/@${liveData.username}/live`)
    .setDescription(liveData.title || '🎬 Sedang live sekarang! Jangan sampai ketinggalan!')
    .addFields(
      { name: '👤 Username', value: `@${liveData.username}`, inline: true },
      { name: '🕐 Mulai Live', value: `<t:${Math.floor(Date.now() / 1000)}:R>`, inline: true },
      { name: '🔗 Tonton Sekarang', value: `[Klik di sini](https://www.tiktok.com/@${liveData.username}/live)`, inline: true }
    )
    .setThumbnail(liveData.avatar || 'https://sf16-sg.tiktokcdn.com/obj/eden-sg/uvkuhpjvlj/tiktok-icon.png')
    .setFooter({ text: 'TikTok Live Notifier', iconURL: 'https://sf16-sg.tiktokcdn.com/obj/eden-sg/uvkuhpjvlj/tiktok-icon.png' })
    .setTimestamp();

  const mentionText = config.mentionRoleId ? `<@&${config.mentionRoleId}> ` : '';

  await channel.send({
    content: `${mentionText}🚨 **${liveData.username}** baru saja mulai LIVE di TikTok!`,
    embeds: [embed],
  });

  console.log(`📢 Notifikasi dikirim untuk: @${liveData.username}`);
}

// Slash command: tambah akun TikTok
client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === 'addtiktok') {
    const username = interaction.options.getString('username').replace('@', '');
    monitor.addUsername(username);
    await interaction.reply(`✅ Berhasil menambahkan **@${username}** ke daftar pantauan!`);
  }

  if (interaction.commandName === 'removetiktok') {
    const username = interaction.options.getString('username').replace('@', '');
    monitor.removeUsername(username);
    await interaction.reply(`🗑️ **@${username}** dihapus dari daftar pantauan.`);
  }

  if (interaction.commandName === 'listtiktok') {
    const list = monitor.getUsernames();
    if (list.length === 0) {
      await interaction.reply('📋 Belum ada akun TikTok yang dipantau.');
    } else {
      await interaction.reply(`📋 **Akun TikTok yang dipantau:**\n${list.map(u => `• @${u}`).join('\n')}`);
    }
  }

  if (interaction.commandName === 'status') {
    const list = monitor.getUsernames();
    await interaction.reply(
      `🤖 **Status Bot:**\n` +
      `• Status: ✅ Aktif\n` +
      `• Interval cek: setiap ${config.checkInterval / 1000} detik\n` +
      `• Akun dipantau: ${list.length} akun\n` +
      `• Channel notifikasi: <#${config.discordChannelId}>`
    );
  }
});

client.login(config.botToken);
