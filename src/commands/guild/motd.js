// src/commands/guild/motd.js

const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db     = require('../../utils/database');
const embeds = require('../../utils/embeds');
const perms  = require('../../utils/permissions');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('motd')
    .setDescription('View or set the guild Message of the Day')
    .addStringOption(o =>
      o.setName('message')
        .setDescription('New MOTD text (Officers only — leave blank to view current)')
        .setRequired(false)),

  async execute(interaction) {
    const message = interaction.options.getString('message');
    const data    = db.load(interaction.guild.id);

    // ── VIEW ──────────────────────────────────────────────────
    if (!message) {
      const motd = data.settings.motd ?? '*No MOTD set yet. Officers can set one with `/motd <message>`.*';

      const embed = new EmbedBuilder()
        .setColor(0xF5C518)
        .setAuthor({
          name: 'Pax Blingia  ·  Message of the Day',
          iconURL: interaction.guild.iconURL({ dynamic: true }) ?? undefined,
        })
        .setDescription(`\n📌  ${motd}\n`)
        .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }

    // ── SET ───────────────────────────────────────────────────
    if (!perms.requireGuildRank(interaction, 'Officer')) return;

    db.update(interaction.guild.id, d => { d.settings.motd = message; });

    // Post to general channel if configured
    const genChId = data.settings.generalChannel;
    if (genChId) {
      const ch = interaction.guild.channels.cache.get(genChId);
      if (ch) {
        const embed = new EmbedBuilder()
          .setColor(0xF5C518)
          .setAuthor({
            name: 'Pax Blingia  ·  Message of the Day',
            iconURL: interaction.guild.iconURL({ dynamic: true }) ?? undefined,
          })
          .setDescription(`\n📌  ${message}\n`)
          .addFields({
            name: '✍️ Set by',
            value: `${interaction.user}`,
            inline: true,
          })
          .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
          .setTimestamp();

        await ch.send({ embeds: [embed] }).catch(() => {});
      }
    }

    return interaction.reply({
      embeds: [embeds.success('MOTD Updated', `📌  ${message}`)],
      ephemeral: true,
    });
  },
};
