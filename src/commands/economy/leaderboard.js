// src/commands/economy/leaderboard.js
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const eco = require('../../utils/economy');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('richlist')
    .setDescription('View the server wealth leaderboard'),

  async execute(interaction) {
    await interaction.deferReply();

    const board = eco.getLeaderboard(interaction.guild.id);
    if (!board.length)
      return interaction.editReply({ embeds: [embeds.info('Empty Leaderboard', 'No one has earned any coins yet!')] });

    // Pre-fetch members so we can resolve display names
    await interaction.guild.members.fetch().catch(() => {});

    const medals = ['🥇', '🥈', '🥉'];
    const top    = board.slice(0, 15);

    const rows = top.map((entry, i) => {
      const member = interaction.guild.members.cache.get(entry.userId);
      const name   = member ? (member.nickname ?? member.user.username) : `Unknown User`;
      const medal  = medals[i] ?? `\`#${i + 1}\``;
      return `${medal}  **${name}** — 💰 **${eco.fmt(entry.total)}** coins  *(👛 ${eco.fmt(entry.wallet)}  •  🏦 ${eco.fmt(entry.bank)})*`;
    });

    const userRank = board.findIndex(e => e.userId === interaction.user.id);
    const userAcc  = userRank >= 0 ? board[userRank] : null;

    const embed = new EmbedBuilder()
      .setColor(0xF5C518)
      .setAuthor({ name: 'Pax Blingia  ·  Rich List', iconURL: interaction.guild.iconURL({ dynamic: true }) ?? undefined })
      .setTitle('💰  Wealth Leaderboard')
      .setDescription(rows.join('\n'))
      .setFooter({ text: `Your rank: ${userRank >= 0 ? `#${userRank + 1} — ${eco.fmt(userAcc.total)} coins` : 'Not ranked'}  •  ⚔ Pax Blingia` })
      .setTimestamp();

    return interaction.editReply({ embeds: [embed] });
  },
};
