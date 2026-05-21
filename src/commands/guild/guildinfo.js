// src/commands/guild/guildinfo.js

const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const db     = require('../../utils/database');
const embeds = require('../../utils/embeds');
const perms  = require('../../utils/permissions');

const RANK_EMOJI = { Owner: '👑', Officer: '⚔️', Member: '🛡️', Recruit: '🌱' };
const RANK_ORDER = ['Owner', 'Officer', 'Member', 'Recruit'];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('guild')
    .setDescription('Pax Blingia guild info & configuration')

    .addSubcommand(s => s
      .setName('info')
      .setDescription('View guild overview'))

    .addSubcommand(s => s
      .setName('config')
      .setDescription('View current bot configuration (Admin)'))

    .addSubcommand(s => s
      .setName('setannounce')
      .setDescription('Set the announcements channel (Admin)')
      .addChannelOption(o => o.setName('channel').setDescription('Channel').setRequired(true)))

    .addSubcommand(s => s
      .setName('setgeneral')
      .setDescription('Set the general / welcome channel (Admin)')
      .addChannelOption(o => o.setName('channel').setDescription('Channel').setRequired(true)))

    .addSubcommand(s => s
      .setName('setmodlog')
      .setDescription('Set the mod-log channel (Admin)')
      .addChannelOption(o => o.setName('channel').setDescription('Channel').setRequired(true))),

  async execute(interaction) {
    const sub  = interaction.options.getSubcommand();
    const data = db.load(interaction.guild.id);

    // ── INFO ──────────────────────────────────────────────────
    if (sub === 'info') {
      const members  = Object.values(data.members);
      const byRank   = {};
      for (const r of RANK_ORDER) byRank[r] = 0;
      for (const m of members) byRank[m.rank] = (byRank[m.rank] ?? 0) + 1;

      const upcoming = data.guildEvents.filter(e => e.status === 'upcoming').length;
      const ongoing  = data.guildEvents.filter(e => e.status === 'ongoing').length;

      const rosterLines = RANK_ORDER
        .filter(r => byRank[r] > 0)
        .map(r => `${RANK_EMOJI[r]}  **${r}** — ${byRank[r]}`);

      const embed = new EmbedBuilder()
        .setColor(0xF5C518)
        .setAuthor({
          name: 'Pax Blingia  ·  ChillSMP',
          iconURL: interaction.guild.iconURL({ dynamic: true }) ?? undefined,
        })
        .setTitle('🏰  Guild Overview')
        .setDescription(
          `*${data.settings.motd ?? 'A proud guild on ChillSMP.'}*\n\u200B`
        )
        .addFields(
          {
            name: '👥  Roster',
            value: rosterLines.length ? rosterLines.join('\n') : 'No members yet',
            inline: true,
          },
          {
            name: '📅  Events',
            value: [
              `🟡  Upcoming — **${upcoming}**`,
              `🟢  Ongoing  — **${ongoing}**`,
            ].join('\n'),
            inline: true,
          },
          {
            name: '📊  Stats',
            value: [
              `👥  Total members — **${members.length}**`,
              `📋  Mod cases     — **${data.cases.length}**`,
              `📣  Announcements — **${data.announcements.length}**`,
            ].join('\n'),
            inline: true,
          },
        )
        .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }

    // ── CONFIG ────────────────────────────────────────────────
    if (sub === 'config') {
      if (!perms.requirePermissions(interaction, ['Administrator'])) return;
      const s   = data.settings;
      const fmt = id => id ? `<#${id}>` : '`not set`';

      const embed = new EmbedBuilder()
        .setColor(0xF5C518)
        .setTitle('⚙️  Bot Configuration')
        .addFields(
          { name: '📣  Announcements', value: fmt(s.announcementChannel), inline: true },
          { name: '💬  General',       value: fmt(s.generalChannel),       inline: true },
          { name: '🔨  Mod Log',       value: fmt(s.modLogChannel),         inline: true },
          { name: '📌  MOTD',          value: s.motd?.slice(0, 200) ?? '`not set`', inline: false },
        )
        .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
        .setTimestamp();

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    // ── SET CHANNELS ──────────────────────────────────────────
    if (sub === 'setannounce') {
      if (!perms.requirePermissions(interaction, ['Administrator'])) return;
      const ch = interaction.options.getChannel('channel');
      db.update(interaction.guild.id, d => { d.settings.announcementChannel = ch.id; });
      return interaction.reply({ embeds: [embeds.success('Channel Set', `📣  Announcements → ${ch}`)], ephemeral: true });
    }

    if (sub === 'setgeneral') {
      if (!perms.requirePermissions(interaction, ['Administrator'])) return;
      const ch = interaction.options.getChannel('channel');
      db.update(interaction.guild.id, d => { d.settings.generalChannel = ch.id; });
      return interaction.reply({ embeds: [embeds.success('Channel Set', `💬  General / Welcome → ${ch}`)], ephemeral: true });
    }

    if (sub === 'setmodlog') {
      if (!perms.requirePermissions(interaction, ['Administrator'])) return;
      const ch = interaction.options.getChannel('channel');
      db.update(interaction.guild.id, d => { d.settings.modLogChannel = ch.id; });
      return interaction.reply({ embeds: [embeds.success('Channel Set', `🔨  Mod Log → ${ch}`)], ephemeral: true });
    }
  },
};
