require('dotenv').config();
const { Client, GatewayIntentBits, Partials } = require('discord.js');
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildVoiceStates,
    ],
    partials: [Partials.Channel]
});

const PREFIX = process.env.PREFIX;
const GUILD_ID = process.env.GUILD_ID;
const JAIL_ROLE_ID = process.env.JAIL_ROLE_ID;
const LOG_CHANNEL_ID = process.env.LOG_CHANNEL_ID;

// Bot Hazır
client.on('ready', () => {
    console.log(`${client.user.tag} giriş yaptı!`);
});

// Log kanalı helper
async function log(message) {
    const logChannel = await client.channels.fetch(LOG_CHANNEL_ID);
    if(logChannel) logChannel.send(message);
}

// Mesaj kontrolü (reklam / link)
client.on('messageCreate', async (message) => {
    if(message.author.bot) return;
    const reklam = /(https?:\/\/|.com|.net|.xyz|discord.gg)/gi;
    if(reklam.test(message.content)){
        await message.delete().catch(() => {});
        log(`${message.author.tag} reklam/link gönderdi!`);
        return;
    }

    // Kayıt Sistemi
    if(message.content.startsWith(`${PREFIX}k`)){
        const args = message.content.split(' ').slice(1);
        const [isim, yas] = args;
        if(!isim || !yas) return message.reply('Doğru kullanım: .k isim yaş');
        const member = message.member;
        await member.setNickname(`${isim} | ${yas}`).catch(() => {});
        await member.roles.add(process.env.REGISTER_ROLE_ID).catch(() => {});
        message.reply(`${member.user.tag} başarıyla kayıt edildi!`);
    }

    // Jail Sistemi
    if(message.content.startsWith(`${PREFIX}jail`)){
        const id = message.content.split(' ')[1];
        const guild = client.guilds.cache.get(GUILD_ID);
        const member = guild.members.cache.get(id);
        if(!member) return message.reply('Üye bulunamadı!');
        // Tüm rolleri çek ve sakla (isteğe göre DB)
        const roles = member.roles.cache.map(r => r.id).filter(r => r !== guild.id);
        member.roles.set([JAIL_ROLE_ID]).catch(() => {});
        message.reply(`${member.user.tag} jail'e atıldı!`);
        log(`${member.user.tag} jail atıldı.`);
    }

    // Ban Komutu
    if(message.content.startsWith(`${PREFIX}ban`)){
        const [ , id, ...sebepArr ] = message.content.split(' ');
        const sebep = sebepArr.join(' ') || 'Sebep belirtilmedi';
        const guild = client.guilds.cache.get(GUILD_ID);
        const member = guild.members.cache.get(id);
        if(!member) return message.reply('Üye bulunamadı!');
        await member.ban({ reason: sebep }).catch(() => {});
        message.reply(`${member.user.tag} sunucudan yasaklandı!`);
        log(`${member.user.tag} banlandı. Sebep: ${sebep}`);
    }
});

// Rol/Kanal Silme Koruma
client.on('roleDelete', async role => {
    log(`Rol silindi: ${role.name}`);
    // Burada rollback veya jail sistemi ekleyebilirsin
});

client.on('channelDelete', async channel => {
    log(`Kanal silindi: ${channel.name}`);
    // Burada rollback veya jail sistemi ekleyebilirsin
});

// Kick/Ban Koruma
client.on('guildMemberRemove', async member => {
    // Kicklenirse log tut
    log(`${member.user.tag} sunucudan ayrıldı!`);
});

// Ses kanalı takibi
client.on('voiceStateUpdate', (oldState, newState) => {
    if(newState.member.user.bot){
        if(!newState.channel) return;
        // Bot ses kanalına girdiğinde bir şey yapabilir
        log(`Bot ${newState.channel.name} kanalına girdi.`);
    }
});

client.login(process.env.TOKEN);
