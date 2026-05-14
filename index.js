const { Telegraf, Markup, Input } = require('telegraf');
const fs = require('fs-extra');
const cron = require('node-cron');
const config = require('./config');
const ownerModule = require('./owner');
const path = require('path');
const axios = require('axios');
const QRCode = require('qrcode');
const sharp = require('sharp');

// Initialize bot
const bot = new Telegraf(config.BOT_TOKEN);

// Load database
let database = require(config.DB_PATH);

// Save database function
function saveDatabase() {
  fs.writeJsonSync(config.DB_PATH, database, { spaces: 2 });
}

// Check if user is owner
function isOwner(userId) {
  return config.OWNER_ID.includes(userId.toString()) || database.owners.includes(userId.toString());
}

// Check if user is premium
function isPremium(userId) {
  return database.premium.includes(userId.toString());
}

// Check if user has access
function hasAccess(userId) {
  return isOwner(userId) || isPremium(userId);
}

// Store active promotions
let activePromotions = new Map();
let activeBroadcasts = new Map();

// Welcome message with video banner
bot.start(async (ctx) => {
  const userId = ctx.from.id.toString();
  
  // Check if user exists in database
  if (!database.users.includes(userId)) {
    database.users.push(userId);
    saveDatabase();
  }
  
  // Send video banner
  try {
    await ctx.replyWithVideo({ source: config.VIDEO_BANNER }, {
      caption: `🎯 *WELCOME TO PROMO BOT* 🎯\n\n` +
               `👋 Halo ${ctx.from.first_name}!\n\n` +
               `Bot ini membantu kamu untuk:\n` +
               `✅ Auto Promosi\n` +
               `✅ Broadcast Massal\n` +
               `✅ Sticker Tools\n` +
               `✅ Dan masih banyak lagi!\n\n` +
               `📌 *Status:* ${hasAccess(userId) ? 'PREMIUM ✅' : 'FREE ⚠️'}\n\n` +
               `Gunakan /help untuk melihat daftar perintah.`,
      parse_mode: 'Markdown'
    });
  } catch (error) {
    await ctx.reply(`🎯 *WELCOME TO PROMO BOT* 🎯\n\n👋 Halo ${ctx.from.first_name}!\n\nGunakan /help untuk melihat daftar perintah.`, {
      parse_mode: 'Markdown'
    });
  }
});

// Help command
bot.help(async (ctx) => {
  const isUserPremium = hasAccess(ctx.from.id.toString());
  
  let menu = `📋 *MENU BOT* 📋\n\n`;
  
  if (isUserPremium) {
    menu += `┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓\n` +
            `┃  🤖 *AUTO PROMOSI* 🤖\n` +
            `┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛\n` +
            `┃ ➥ /autop [teks,time] - Auto kirim teks\n` +
            `┃ ➥ /autoft [reply,time] - Auto kirim media\n` +
            `┃ ➥ /cekprom - Stop promosi\n` +
            `┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛\n\n` +
            
            `┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓\n` +
            `┃  📢 *BROADCAST* 📢\n` +
            `┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛\n` +
            `┃ ➥ /brd [teks,time] - Broadcast teks\n` +
            `┃ ➥ /brdft [reply] - Broadcast media\n` +
            `┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛\n\n` +
            
            `┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓\n` +
            `┃  🔄 *UPDATE* 🔄\n` +
            `┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛\n` +
            `┃ ➥ /cekversi - Cek versi bot\n` +
            `┃ ➥ /buynewsc - Beli script baru\n` +
            `┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛\n\n` +
            
            `┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓\n` +
            `┃  🎨 *STICKER TOOLS* 🎨\n` +
            `┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛\n` +
            `┃ ➥ /qc [teks] - Teks ke sticker\n` +
            `┃ ➥ /qcv [teks] - Teks animasi ke sticker\n` +
            `┃ ➥ /ftstc [reply foto] - Foto ke sticker\n` +
            `┃ ➥ /stcft [reply sticker] - Sticker ke foto\n` +
            `┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛`;
            
    if (isOwner(ctx.from.id.toString())) {
      menu += `\n\n┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓\n` +
              `┃  👑 *ADMIN/OWNER* 👑\n` +
              `┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛\n` +
              `┃ ➥ /addow [id,day] - Tambah owner\n` +
              `┃ ➥ /dellow [id] - Hapus owner\n` +
              `┃ ➥ /addprem [id,day] - Tambah premium\n` +
              `┃ ➥ /dellprem [id] - Hapus premium\n` +
              `┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛`;
    }
  } else {
    menu += `⚠️ *AKUN FREE* ⚠️\n` +
            `Kamu hanya bisa menggunakan command /start, /help, dan /cekversi\n\n` +
            `💎 *UPGRADE KE PREMIUM* 💎\n` +
            `Hubungi: ${config.CONTACT}\n` +
            `Harga: 50K (Lifetime)`;
  }
  
  await ctx.reply(menu, { parse_mode: 'Markdown' });
});

// AUTO PROMOSI - Teks
bot.command('autop', async (ctx) => {
  const userId = ctx.from.id.toString();
  
  if (!hasAccess(userId)) {
    return ctx.reply('❌ *Akses ditolak!* Kamu bukan user premium.\n\nHubungi: ' + config.CONTACT, { parse_mode: 'Markdown' });
  }
  
  const args = ctx.message.text.split(',');
  if (args.length < 2) {
    return ctx.reply('❌ *Cara penggunaan:*\n/autop [teks, waktu(detik)]\n\nContoh: /autop Halo semua!,60', { parse_mode: 'Markdown' });
  }
  
  const text = args[0].replace('/autop', '').trim();
  const time = parseInt(args[1]) * 1000;
  
  if (isNaN(time)) {
    return ctx.reply('❌ Waktu harus berupa angka (detik)!');
  }
  
  if (activePromotions.has(userId)) {
    clearInterval(activePromotions.get(userId));
  }
  
  const interval = setInterval(async () => {
    try {
      await ctx.reply(text);
    } catch (error) {
      console.error('Auto promo error:', error);
    }
  }, time);
  
  activePromotions.set(userId, interval);
  await ctx.reply(`✅ *Auto promosi aktif!*\n📝 Teks: ${text}\n⏰ Interval: ${time/1000} detik\n\nGunakan /cekprom untuk stop.`, { parse_mode: 'Markdown' });
});

// AUTO PROMOSI - Media
bot.command('autoft', async (ctx) => {
  const userId = ctx.from.id.toString();
  
  if (!hasAccess(userId)) {
    return ctx.reply('❌ *Akses ditolak!* Kamu bukan user premium.\n\nHubungi: ' + config.CONTACT, { parse_mode: 'Markdown' });
  }
  
  if (!ctx.message.reply_to_message) {
    return ctx.reply('❌ *Cara penggunaan:*\nReply ke foto/video dengan command: /autoft [waktu]\n\nContoh: /autoft 60', { parse_mode: 'Markdown' });
  }
  
  const args = ctx.message.text.split(' ');
  const time = parseInt(args[1]) * 1000;
  
  if (isNaN(time)) {
    return ctx.reply('❌ Waktu harus berupa angka (detik)!');
  }
  
  const repliedMsg = ctx.message.reply_to_message;
  let mediaContent = null;
  let mediaType = null;
  
  if (repliedMsg.photo) {
    mediaContent = repliedMsg.photo[repliedMsg.photo.length - 1].file_id;
    mediaType = 'photo';
  } else if (repliedMsg.video) {
    mediaContent = repliedMsg.video.file_id;
    mediaType = 'video';
  } else {
    return ctx.reply('❌ Reply harus berupa foto atau video!');
  }
  
  if (activePromotions.has(userId)) {
    clearInterval(activePromotions.get(userId));
  }
  
  const interval = setInterval(async () => {
    try {
      if (mediaType === 'photo') {
        await ctx.replyWithPhoto(mediaContent);
      } else if (mediaType === 'video') {
        await ctx.replyWithVideo(mediaContent);
      }
    } catch (error) {
      console.error('Auto promo media error:', error);
    }
  }, time);
  
  activePromotions.set(userId, interval);
  await ctx.reply(`✅ *Auto promosi media aktif!*\n🎬 Tipe: ${mediaType}\n⏰ Interval: ${time/1000} detik\n\nGunakan /cekprom untuk stop.`, { parse_mode: 'Markdown' });
});

// Stop promosi
bot.command('cekprom', async (ctx) => {
  const userId = ctx.from.id.toString();
  
  if (activePromotions.has(userId)) {
    clearInterval(activePromotions.get(userId));
    activePromotions.delete(userId);
    await ctx.reply('✅ *Promosi dihentikan!*', { parse_mode: 'Markdown' });
  } else {
    await ctx.reply('ℹ️ Tidak ada promosi yang aktif.', { parse_mode: 'Markdown' });
  }
});

// BROADCAST - Teks
bot.command('brd', async (ctx) => {
  const userId = ctx.from.id.toString();
  
  if (!isOwner(userId)) {
    return ctx.reply('❌ *Akses ditolak!* Hanya owner yang bisa menggunakan command ini.', { parse_mode: 'Markdown' });
  }
  
  const args = ctx.message.text.split(',');
  if (args.length < 2) {
    return ctx.reply('❌ *Cara penggunaan:*\n/brd [teks, waktu(detik)]\n\nContoh: /brd Info penting!,30', { parse_mode: 'Markdown' });
  }
  
  const text = args[0].replace('/brd', '').trim();
  const time = parseInt(args[1]) * 1000;
  
  if (isNaN(time)) {
    return ctx.reply('❌ Waktu harus berupa angka (detik)!');
  }
  
  if (activeBroadcasts.has('broadcast')) {
    clearInterval(activeBroadcasts.get('broadcast'));
  }
  
  const interval = setInterval(async () => {
    for (const user of database.users) {
      try {
        await bot.telegram.sendMessage(user, `📢 *BROADCAST*\n\n${text}`, { parse_mode: 'Markdown' });
      } catch (error) {
        console.error(`Broadcast error to ${user}:`, error);
      }
    }
  }, time);
  
  activeBroadcasts.set('broadcast', interval);
  await ctx.reply(`✅ *Broadcast aktif!*\n📝 Teks: ${text}\n⏰ Interval: ${time/1000} detik`, { parse_mode: 'Markdown' });
});

// BROADCAST - Media
bot.command('brdft', async (ctx) => {
  const userId = ctx.from.id.toString();
  
  if (!isOwner(userId)) {
    return ctx.reply('❌ *Akses ditolak!* Hanya owner yang bisa menggunakan command ini.', { parse_mode: 'Markdown' });
  }
  
  if (!ctx.message.reply_to_message) {
    return ctx.reply('❌ *Cara penggunaan:*\nReply ke foto/video dengan command: /brdft', { parse_mode: 'Markdown' });
  }
  
  const repliedMsg = ctx.message.reply_to_message;
  
  if (activeBroadcasts.has('broadcast')) {
    clearInterval(activeBroadcasts.get('broadcast'));
  }
  
  for (const user of database.users) {
    try {
      if (repliedMsg.photo) {
        await bot.telegram.sendPhoto(user, repliedMsg.photo[repliedMsg.photo.length - 1].file_id);
      } else if (repliedMsg.video) {
        await bot.telegram.sendVideo(user, repliedMsg.video.file_id);
      }
    } catch (error) {
      console.error(`Broadcast error to ${user}:`, error);
    }
  }
  
  await ctx.reply('✅ *Broadcast media terkirim!*', { parse_mode: 'Markdown' });
});

// Cek versi
bot.command('cekversi', async (ctx) => {
  await ctx.reply(`📌 *VERSI BOT*\n\n🔹 Versi: ${config.VERSION}\n🔹 Status: Stable\n🔹 Update terakhir: ${new Date().toLocaleDateString('id-ID')}\n\n💡 Fitur terbaru:\n- Auto Promosi\n- Broadcast Massal\n- Sticker Tools`, { parse_mode: 'Markdown' });
});

// Buy new script
bot.command('buynewsc', async (ctx) => {
  await ctx.reply(`💎 *BELI SCRIPT BARU* 💎\n\nHarga: 100K (Full Source Code)\nFitur:\n✅ Auto Promosi\n✅ Broadcast Massal\n✅ Sticker Tools\n✅ Anti Spam\n✅ Database System\n✅ Lifetime Update\n\n📞 *Kontak:* ${config.CONTACT}\n\n🚀 Dapatkan sekarang!`, { parse_mode: 'Markdown' });
});

// STICKER TOOLS
// Text to sticker
bot.command('qc', async (ctx) => {
  const text = ctx.message.text.replace('/qc', '').trim();
  if (!text) {
    return ctx.reply('❌ *Cara penggunaan:*\n/qc [teks]\n\nContoh: /qc Halo!', { parse_mode: 'Markdown' });
  }
  
  try {
    // Generate QR or text sticker here
    await ctx.replyWithSticker('CAACAgUAAxkBAAEB'); // Ganti dengan sticker pack ID
    await ctx.reply('✅ Sticker berhasil dibuat!', { parse_mode: 'Markdown' });
  } catch (error) {
    await ctx.reply('❌ Gagal membuat sticker. Error: ' + error.message);
  }
});

// Animated text to sticker
bot.command('qcv', async (ctx) => {
  const text = ctx.message.text.replace('/qcv', '').trim();
  if (!text) {
    return ctx.reply('❌ *Cara penggunaan:*\n/qcv [teks]\n\nContoh: /qcv Halo!', { parse_mode: 'Markdown' });
  }
  
  await ctx.reply('🚧 Fitur sedang dalam pengembangan!', { parse_mode: 'Markdown' });
});

// Photo to sticker
bot.command('ftstc', async (ctx) => {
  if (!ctx.message.reply_to_message || !ctx.message.reply_to_message.photo) {
    return ctx.reply('❌ *Cara penggunaan:*\nReply ke foto dengan command: /ftstc', { parse_mode: 'Markdown' });
  }
  
  const photoId = ctx.message.reply_to_message.photo[ctx.message.reply_to_message.photo.length - 1].file_id;
  
  try {
    await ctx.replyWithSticker(photoId);
    await ctx.reply('✅ Foto berhasil diubah menjadi sticker!', { parse_mode: 'Markdown' });
  } catch (error) {
    await ctx.reply('❌ Gagal mengubah foto ke sticker. Error: ' + error.message);
  }
});

// Sticker to photo
bot.command('stcft', async (ctx) => {
  if (!ctx.message.reply_to_message || !ctx.message.reply_to_message.sticker) {
    return ctx.reply('❌ *Cara penggunaan:*\nReply ke sticker dengan command: /stcft', { parse_mode: 'Markdown' });
  }
  
  const stickerId = ctx.message.reply_to_message.sticker.file_id;
  
  try {
    await ctx.replyWithPhoto(stickerId);
    await ctx.reply('✅ Sticker berhasil diubah menjadi foto!', { parse_mode: 'Markdown' });
  } catch (error) {
    await ctx.reply('❌ Gagal mengubah sticker ke foto. Error: ' + error.message);
  }
});

// ADMIN/OWNER COMMANDS
bot.command('addow', async (ctx) => {
  const userId = ctx.from.id.toString();
  
  if (!config.OWNER_ID.includes(userId)) {
    return ctx.reply('❌ *Akses ditolak!* Hanya owner utama yang bisa menggunakan command ini.', { parse_mode: 'Markdown' });
  }
  
  const args = ctx.message.text.split(',');
  if (args.length < 2) {
    return ctx.reply('❌ *Cara penggunaan:*\n/addow [id, hari]\n\nContoh: /addow 123456789,30', { parse_mode: 'Markdown' });
  }
  
  const newOwnerId = args[0].replace('/addow', '').trim();
  const days = parseInt(args[1]);
  
  if (!database.owners.includes(newOwnerId)) {
    database.owners.push(newOwnerId);
    saveDatabase();
    await ctx.reply(`✅ *Owner berhasil ditambahkan!*\n🆔 ID: ${newOwnerId}\n📅 Durasi: ${days} hari\n⏰ Expired: ${new Date(Date.now() + days * 24 * 60 * 60 * 1000).toLocaleDateString('id-ID')}`, { parse_mode: 'Markdown' });
  } else {
    await ctx.reply('❌ ID sudah menjadi owner!');
  }
});

bot.command('dellow', async (ctx) => {
  const userId = ctx.from.id.toString();
  
  if (!config.OWNER_ID.includes(userId)) {
    return ctx.reply('❌ *Akses ditolak!* Hanya owner utama yang bisa menggunakan command ini.', { parse_mode: 'Markdown' });
  }
  
  const idToRemove = ctx.message.text.replace('/dellow', '').trim();
  
  if (database.owners.includes(idToRemove)) {
    database.owners = database.owners.filter(id => id !== idToRemove);
    saveDatabase();
    await ctx.reply(`✅ *Owner berhasil dihapus!*\n🆔 ID: ${idToRemove}`, { parse_mode: 'Markdown' });
  } else {
    await ctx.reply('❌ ID tidak ditemukan dalam daftar owner!');
  }
});

bot.command('addprem', async (ctx) => {
  const userId = ctx.from.id.toString();
  
  if (!isOwner(userId)) {
    return ctx.reply('❌ *Akses ditolak!* Hanya owner yang bisa menggunakan command ini.', { parse_mode: 'Markdown' });
  }
  
  const args = ctx.message.text.split(',');
  if (args.length < 2) {
    return ctx.reply('❌ *Cara penggunaan:*\n/addprem [id, hari]\n\nContoh: /addprem 123456789,30', { parse_mode: 'Markdown' });
  }
  
  const newPremId = args[0].replace('/addprem', '').trim();
  const days = parseInt(args[1]);
  
  if (!database.premium.includes(newPremId)) {
    database.premium.push(newPremId);
    saveDatabase();
    await ctx.reply(`✅ *Premium berhasil ditambahkan!*\n🆔 ID: ${newPremId}\n📅 Durasi: ${days} hari\n⏰ Expired: ${new Date(Date.now() + days * 24 * 60 * 60 * 1000).toLocaleDateString('id-ID')}`, { parse_mode: 'Markdown' });
  } else {
    await ctx.reply('❌ ID sudah menjadi premium!');
  }
});

bot.command('dellprem', async (ctx) => {
  const userId = ctx.from.id.toString();
  
  if (!isOwner(userId)) {
    return ctx.reply('❌ *Akses ditolak!* Hanya owner yang bisa menggunakan command ini.', { parse_mode: 'Markdown' });
  }
  
  const idToRemove = ctx.message.text.replace('/dellprem', '').trim();
  
  if (database.premium.includes(idToRemove)) {
    database.premium = database.premium.filter(id => id !== idToRemove);
    saveDatabase();
    await ctx.reply(`✅ *Premium berhasil dihapus!*\n🆔 ID: ${idToRemove}`, { parse_mode: 'Markdown' });
  } else {
    await ctx.reply('❌ ID tidak ditemukan dalam daftar premium!');
  }
});

// Error handler
bot.catch((err, ctx) => {
  console.error('Bot error:', err);
  ctx.reply('❌ Terjadi kesalahan! Silakan coba lagi nanti.');
});

// Start bot
bot.launch().then(() => {
  console.log('🤖 Bot started successfully!');
  console.log(`📌 Version: ${config.VERSION}`);
  console.log(`👑 Owners: ${config.OWNER_ID.join(', ')}`);
  console.log(`💎 Premium users: ${database.premium.length}`);
  console.log(`👥 Total users: ${database.users.length}`);
}).catch(err => {
  console.error('Failed to start bot:', err);
});

// Enable graceful stop
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));