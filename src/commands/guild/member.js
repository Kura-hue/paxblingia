// src/commands/guild/member.js

const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const db     = require('../../utils/database');
const embeds = require('../../utils/embeds');
const perms  = require('../../utils/permissions');

const RANKS      = ['Recruit', 'Member', 'Officer', 'Owner'];
const RANK_EMOJI = { Owner: '👑', Officer: '⚔️', Member: '🛡️', Recruit: '🌱' };
const RANK_COLOR = { Owner: 0xF5C518, Officer: 0xE8A020, Member: 0x5dade2, Recruit: 0x2ecc71 };

module.exports = {
  data: new SlashCommandBuilder()
    .setName('member')
    .setDescription('Manage Pax Blingia guild members')

    .addSubcommand(s => s.setName('add').setDescription('Add a member to the roster (Officers+)')
      .addUserOption(o => o.setName('user').setDescription('Discord user').setRequired(true))
      .addStringOption(o => o.setName('ign').setDescription('Minecraft username').setRequired(true))
      .addStringOption(o => o.setName('rank').setDescription('Starting rank (default: Recruit)').setRequired(false)
        .addChoices(
          { name: '🌱 Recruit', value: 'Recruit' },
          { name: '🛡️ Member',  value: 'Member'  },
          { name: '⚔️ Officer', value: 'Officer' },
        )))

    .addSubcommand(s => s.setName('remove').setDescription('Remove a member from the roster (Officers+)')
      .addUserOption(o => o.setName('user').setDescription('Discord user').setRequired(true))
      .addStringOption(o => o.setName('reason').setDescription('Reason').setRequired(false)))

    .addSubcommand(s => s.setName('promote').setDescription('Promote a member one rank (Officers+)')
      .addUserOption(o => o.setName('user').setDescription('Discord user').setRequired(true)))

    .addSubcommand(s => s.setName('demote').setDescription('Demote a member one rank (Officers+)')
      .addUserOption(o => o.setName('user').setDescription('Discord user').setRequired(true)))

    .addSubcommand(s => s.setName('setign').setDescription('Update a member\'s Minecraft username')
      .addUserOption(o => o.setName('user').setDescription('Discord user').setRequired(true))
      .addStringOption(o => o.setName('ign').setDescription('New IGN').setRequired(true)))

    .addSubcommand(s => s.setName('note').setDescription('Add a note to a member\'s profile (Officers+)')
      .addUserOption(o => o.setName('user').setDescription('Discord user').setRequired(true))
      .addStringOption(o => o.setName('text').setDescription('Note text').setRequired(true)))

    .addSubcommand(s => s.setName('profile').setDescription('View a guild member\'s profile')
      .addUserOption(o => o.setName('user').setDescription('Discord user (defaults to you)').setRequired(false))),

  async execute(interaction) {
    const sub  = interaction.options.getSubcommand();
    const data = db.load(interaction.guild.id);

    // ── ADD ───────────────────────────────────────────────────
    if (sub === 'add') {
      if (!perms.requireGuildRank(interaction, 'Officer')) return;
      const user = interaction.options.getUser('user');
      const ign  = interaction.options.getString('ign');
      const rank = interaction.options.getString('rank') ?? 'Recruit';

      if (data.members[user.id])
        return interaction.reply({ embeds: [embeds.warn('Already a Member', `**${user.tag}** is already on the roster.`)], ephemeral: true });

      db.update(interaction.guild.id, d => {
        d.members[user.id] = { ign, rank, joinedAt: new Date().toISOString(), notes: [], addedBy: interaction.user.id };
      });

      try {
        await user.send({
          embeds: [new EmbedBuilder()
            .setColor(0xF5C518)
            .setTitle('⚔  Welcome to Pax Blingia!')
            .setDescription(`You've been added to the guild roster as **${RANK_EMOJI[rank]} ${rank}**.\n\nRepresent us well on **ChillSMP**!`)
            .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
            .setTimestamp()],
        });
      } catch {}

      return interaction.reply({
        embeds: [new EmbedBuilder()
          .setColor(RANK_COLOR[rank])
          .setTitle(`${RANK_EMOJI[rank]}  Member Added`)
          .setThumbnail(user.displayAvatarURL({ dynamic: true }))
          .setDescription(`**${user.tag}** has joined **Pax Blingia**!`)
          .addFields(
            { name: '🎮 IGN',  value: `\`${ign}\``, inline: true },
            { name: '🏅 Rank', value: rank,          inline: true },
          )
          .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
          .setTimestamp()],
      });
    }

    // ── REMOVE ────────────────────────────────────────────────
    if (sub === 'remove') {
      if (!perms.requireGuildRank(interaction, 'Officer')) return;
      const user   = interaction.options.getUser('user');
      const reason = interaction.options.getString('reason') ?? 'No reason provided';
      if (!data.members[user.id])
        return interaction.reply({ embeds: [embeds.error('Not Found', `**${user.tag}** is not on the roster.`)], ephemeral: true });
      const ign = data.members[user.id].ign;
      db.update(interaction.guild.id, d => { delete d.members[user.id]; });
      return interaction.reply({
        embeds: [embeds.warn('Member Removed', `**${user.tag}** (\`${ign}\`) was removed from the roster.\n**Reason:** ${reason}`)],
      });
    }

    // ── PROMOTE ───────────────────────────────────────────────
    if (sub === 'promote') {
      if (!perms.requireGuildRank(interaction, 'Officer')) return;
      const user = interaction.options.getUser('user');
      if (!data.members[user.id])
        return interaction.reply({ embeds: [embeds.error('Not Found', 'That user is not on the roster.')], ephemeral: true });
      const current = data.members[user.id].rank;
      const idx     = RANKS.indexOf(current);
      if (idx >= RANKS.length - 1)
        return interaction.reply({ embeds: [embeds.warn('Max Rank', 'That member is already at the highest rank.')], ephemeral: true });
      const newRank = RANKS[idx + 1];
      db.update(interaction.guild.id, d => { d.members[user.id].rank = newRank; });
      return interaction.reply({
        embeds: [new EmbedBuilder()
          .setColor(RANK_COLOR[newRank])
          .setTitle(`${RANK_EMOJI[newRank]}  Member Promoted`)
          .setThumbnail(user.displayAvatarURL({ dynamic: true }))
          .setDescription(`**${user.tag}** has been promoted!`)
          .addFields({ name: '📈  Rank Change', value: `${RANK_EMOJI[current]} ${current}  →  ${RANK_EMOJI[newRank]} **${newRank}**`, inline: false })
          .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
          .setTimestamp()],
      });
    }

    // ── DEMOTE ────────────────────────────────────────────────
    if (sub === 'demote') {
      if (!perms.requireGuildRank(interaction, 'Officer')) return;
      const user = interaction.options.getUser('user');
      if (!data.members[user.id])
        return interaction.reply({ embeds: [embeds.error('Not Found', 'That user is not on the roster.')], ephemeral: true });
      const current = data.members[user.id].rank;
      const idx     = RANKS.indexOf(current);
      if (idx <= 0)
        return interaction.reply({ embeds: [embeds.warn('Min Rank', 'That member is already at Recruit.')], ephemeral: true });
      const newRank = RANKS[idx - 1];
      db.update(interaction.guild.id, d => { d.members[user.id].rank = newRank; });
      return interaction.reply({
        embeds: [new EmbedBuilder()
          .setColor(RANK_COLOR[newRank])
          .setTitle(`${RANK_EMOJI[newRank]}  Member Demoted`)
          .setThumbnail(user.displayAvatarURL({ dynamic: true }))
          .setDescription(`**${user.tag}** has been demoted.`)
          .addFields({ name: '📉  Rank Change', value: `${RANK_EMOJI[current]} ${current}  →  ${RANK_EMOJI[newRank]} **${newRank}**`, inline: false })
          .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
          .setTimestamp()],
      });
    }

    // ── SET IGN ───────────────────────────────────────────────
    if (sub === 'setign') {
      const user   = interaction.options.getUser('user');
      const ign    = interaction.options.getString('ign');
      const isSelf = user.id === interaction.user.id;
      if (!isSelf && !perms.requireGuildRank(interaction, 'Officer')) return;
      if (!data.members[user.id])
        return interaction.reply({ embeds: [embeds.error('Not Found', 'That user is not on the roster.')], ephemeral: true });
      const old = data.members[user.id].ign;
      db.update(interaction.guild.id, d => { d.members[user.id].ign = ign; });
      return interaction.reply({
        embeds: [embeds.success('IGN Updated', `**${user.tag}**\n\`${old}\`  →  \`${ign}\``)],
      });
    }

    // ── NOTE ──────────────────────────────────────────────────
    if (sub === 'note') {
      if (!perms.requireGuildRank(interaction, 'Officer')) return;
      const user = interaction.options.getUser('user');
      const text = interaction.options.getString('text');
      if (!data.members[user.id])
        return interaction.reply({ embeds: [embeds.error('Not Found', 'That user is not on the roster.')], ephemeral: true });
      db.update(interaction.guild.id, d => {
        d.members[user.id].notes.push({ text, by: interaction.user.id, at: new Date().toISOString() });
      });
      return interaction.reply({ embeds: [embeds.success('Note Added', `Note saved to **${user.tag}**'s profile.`)], ephemeral: true });
    }

    // ── PROFILE ───────────────────────────────────────────────
    if (sub === 'profile') {
      const user = interaction.options.getUser('user') ?? interaction.user;
      const m    = data.members[user.id];
      if (!m)
        return interaction.reply({ embeds: [embeds.error('Not a Guild Member', `**${user.tag}** is not on the Pax Blingia roster.`)], ephemeral: true });

      const notesList = m.notes?.length
        ? m.notes.map(n => `• ${n.text}`).join('\n').slice(0, 512)
        : '*No notes.*';

      const embed = new EmbedBuilder()
        .setColor(RANK_COLOR[m.rank] ?? 0xF5C518)
        .setAuthor({ name: 'Pax Blingia  ·  Member Profile', iconURL: interaction.guild.iconURL({ dynamic: true }) ?? undefined })
        .setTitle(`${RANK_EMOJI[m.rank]}  ${user.tag}`)
        .setThumbnail(user.displayAvatarURL({ dynamic: true, size: 256 }))
        .addFields(
          { name: '🎮  IGN',          value: `\`${m.ign}\``,                                              inline: true },
          { name: '🏅  Rank',         value: `${RANK_EMOJI[m.rank]} ${m.rank}`,                           inline: true },
          { name: '📅  Joined Guild', value: `<t:${Math.floor(new Date(m.joinedAt) / 1000)}:D>`,          inline: true },
          embeds.DIV,
          { name: '📝  Notes',        value: notesList,                                                    inline: false },
        )
        .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }
  },
};
