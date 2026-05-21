// src/commands/guild/announce.js

const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const db     = require('../../utils/database');
const embeds = require('../../utils/embeds');
const perms  = require('../../utils/permissions');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('announce')
    .setDescription('Post a guild announcement (Officers+)')
    .addStringOption(o =>
      o.setName('message')
        .setDescription('The announcement text')
        .setRequired(true))
    .addBooleanOption(o =>
      o.setName('ping')
        .setDescription('Ping @everyone? (default: false)')
        .setRequired(false)),

  async execute(interaction) {
    if (!perms.requireGuildRank(interaction, 'Officer')) return;

    const message = interaction.options.getString('message');
    const ping    = interaction.options.getBoolean('ping') ?? false;
    const data    = db.load(interaction.guild.id);
    const id      = db.uid();

    const annChId = data.settings.announcementChannel;
    if (!annChId) {
      return interaction.reply({
        embeds: [embeds.error('No Announcement Channel', 'Set one first with `/setannounce #channel`.')],
        ephemeral: true,
      });
    }

    const ch = interaction.guild.channels.cache.get(annChId);
    if (!ch) {
      return interaction.reply({
        embeds: [embeds.error('Channel Not Found', 'The configured announcement channel no longer exists.')],
        ephemeral: true,
      });
    }

    const embed = new EmbedBuilder()
      .setColor(0xF5C518)
      .setAuthor({
        name: 'Pax Blingia  ·  Announcement',
        iconURL: interaction.guild.iconURL({ dynamic: true }) ?? undefined,
      })
      .setDescription(`>>> ${message}`)
      .addFields(
        { name: '✍️ Posted by', value: `${interaction.user}`,                                   inline: true },
        { name: '📅 Date',      value: `<t:${Math.floor(Date.now() / 1000)}:F>`,                inline: true },
      )
      .setFooter({ text: `⚔ Pax Blingia  •  ChillSMP  •  ID: ${id}` })
      .setTimestamp();

    const sent = await ch.send({ content: ping ? '@everyone' : null, embeds: [embed] });

    db.update(interaction.guild.id, d => {
      d.announcements.push({
        id, content: message, authorId: interaction.user.id,
        messageId: sent.id, timestamp: new Date().toISOString(),
      });
    });

    return interaction.reply({
      embeds: [embeds.success('Announcement Posted', `Sent in ${ch}  ·  \`ID: ${id}\``)],
      ephemeral: true,
    });
  },
};
