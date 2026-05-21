// src/commands/guild/roster.js

const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db     = require('../../utils/database');
const embeds = require('../../utils/embeds');

const RANK_ORDER = ['Owner', 'Officer', 'Member', 'Recruit'];
const RANK_EMOJI = { Owner: '👑', Officer: '⚔️', Member: '🛡️', Recruit: '🌱' };
const RANK_COLOR = { Owner: 0xF5C518, Officer: 0xE8A020, Member: 0x5dade2, Recruit: 0x2ecc71 };

module.exports = {
  data: new SlashCommandBuilder()
    .setName('roster')
    .setDescription('View the Pax Blingia guild roster')
    .addStringOption(o =>
      o.setName('rank')
        .setDescription('Filter by rank')
        .setRequired(false)
        .addChoices(
          { name: '👑 Owner',   value: 'Owner'   },
          { name: '⚔️ Officer', value: 'Officer' },
          { name: '🛡️ Member',  value: 'Member'  },
          { name: '🌱 Recruit', value: 'Recruit' },
        )),

  async execute(interaction) {
    const data   = db.load(interaction.guild.id);
    const filter = interaction.options.getString('rank');
    const all    = Object.entries(data.members);

    if (!all.length) {
      return interaction.reply({
        embeds: [embeds.info('Empty Roster', 'No members yet. Use `/member add` to add someone.')],
      });
    }

    // Group by rank
    const grouped = {};
    for (const r of RANK_ORDER) grouped[r] = [];
    for (const [uid, m] of all) {
      if (grouped[m.rank]) grouped[m.rank].push({ uid, ...m });
    }

    const color = filter ? RANK_COLOR[filter] : 0xF5C518;

    const embed = new EmbedBuilder()
      .setColor(color)
      .setAuthor({
        name: 'Pax Blingia  ·  Guild Roster',
        iconURL: interaction.guild.iconURL({ dynamic: true }) ?? undefined,
      })
      .setDescription(
        filter
          ? `Showing **${RANK_EMOJI[filter]} ${filter}** — ${grouped[filter].length} member(s)`
          : `**ChillSMP**  ·  Total members: **${all.length}**`
      )
      .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
      .setTimestamp();

    for (const rank of RANK_ORDER) {
      if (filter && filter !== rank) continue;
      const list = grouped[rank];
      if (!list.length) continue;

      embed.addFields({
        name: `${RANK_EMOJI[rank]}  ${rank}  (${list.length})`,
        value: list.map(m => `<@${m.uid}>  ·  \`${m.ign}\``).join('\n'),
        inline: false,
      });
    }

    return interaction.reply({ embeds: [embed] });
  },
};
