// src/commands/music/queue.js
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('queue')
    .setDescription('View the current music queue')
    .addIntegerOption(o =>
      o.setName('page').setDescription('Page number').setMinValue(1).setRequired(false)),

  async execute(interaction) {
    const queue = interaction.client.distube.getQueue(interaction.guild);
    if (!queue || !queue.songs.length)
      return interaction.reply({ embeds: [embeds.info('Empty Queue', 'Nothing is playing right now. Use `/play` to start!')], ephemeral: true });

    const PAGE     = 10;
    const page     = (interaction.options.getInteger('page') ?? 1) - 1;
    const songs    = queue.songs;
    const current  = songs[0];
    const upcoming = songs.slice(1);
    const total    = Math.max(1, Math.ceil(upcoming.length / PAGE));

    if (page > 0 && page >= total)
      return interaction.reply({ embeds: [embeds.error('Invalid Page', `There are only **${total}** page(s).`)], ephemeral: true });

    const slice = upcoming.slice(page * PAGE, (page + 1) * PAGE);

    // Progress bar for current song
    const elapsed  = queue.currentTime ?? 0;
    const duration = current.duration ?? 0;
    const progress = duration > 0 ? Math.round((elapsed / duration) * 15) : 0;
    const bar      = '▓'.repeat(progress) + '░'.repeat(15 - progress);
    const fmtTime  = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

    const embed = new EmbedBuilder()
      .setColor(0xF5C518)
      .setAuthor({ name: 'Pax Blingia  ·  Music Queue', iconURL: interaction.guild.iconURL({ dynamic: true }) ?? undefined })
      .setThumbnail(current.thumbnail ?? null)
      .setDescription(
        `🔁 **Loop:** ${queue.repeatMode === 2 ? 'Queue' : queue.repeatMode === 1 ? 'Song' : 'Off'}  ·  ` +
        `🔀 **Shuffle:** ${queue.shuffled ? 'On' : 'Off'}  ·  ` +
        `🔊 **Volume:** ${queue.volume}%`
      )
      .addFields({
        name: '🎵  Now Playing',
        value: `**[${current.name}](${current.url})**\n\`${fmtTime(elapsed)}\` \`${bar}\` \`${current.formattedDuration}\`\nRequested by: ${current.member?.toString() ?? 'Unknown'}`,
        inline: false,
      });

    if (slice.length) {
      embed.addFields({
        name: `📋  Up Next — ${upcoming.length} song${upcoming.length !== 1 ? 's' : ''}`,
        value: slice.map((s, i) =>
          `\`${page * PAGE + i + 1}.\` **${s.name}** — \`${s.formattedDuration}\``
        ).join('\n'),
        inline: false,
      });
    }

    embed.setFooter({ text: `Page ${page + 1}/${total}  •  ⚔ Pax Blingia  •  ChillSMP` }).setTimestamp();

    return interaction.reply({ embeds: [embed] });
  },
};
