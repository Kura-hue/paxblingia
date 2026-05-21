// src/events/guildMemberAdd.js
const { Events, EmbedBuilder } = require('discord.js');
const db     = require('../utils/database');
const logger = require('../utils/logger');

module.exports = {
  name: Events.GuildMemberAdd,
  once: false,

  async execute(member) {
    const data = db.load(member.guild.id);
    const chId = data.settings.generalChannel;
    if (!chId) return;

    const ch = member.guild.channels.cache.get(chId);
    if (!ch) return;

    const motd = data.settings.motd ?? 'Welcome to the server!';

    const embed = new EmbedBuilder()
      .setColor(0xF5C518)
      .setAuthor({ name: 'Pax Blingia  ·  New Member', iconURL: member.guild.iconURL({ dynamic: true }) ?? undefined })
      .setTitle('⚔  Welcome to Pax Blingia!')
      .setDescription(`Hey ${member}, welcome to the **Pax Blingia** Discord!\n\n📌  ${motd}`)
      .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
      .addFields({ name: '👥  Members', value: `${member.guild.memberCount}`, inline: true })
      .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
      .setTimestamp();

    await ch.send({ embeds: [embed] }).catch(e => logger.warn('Welcome msg failed:', e.message));
  },
};
