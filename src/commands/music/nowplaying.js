// src/commands/music/nowplaying.js
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('nowplaying')
    .setDescription('Show the currently playing song with a progress bar'),

  async execute(interaction) {
    const queue = interaction.client.distube.getQueue(interaction.guild);
    if (!queue || !queue.songs.length)
      return interaction.reply({ embeds: [embeds.info('Nothing Playing', 'Use `/play` to start some music.')], ephemeral: true });

    const song     = queue.songs[0];
    const elapsed  = queue.currentTime ?? 0;
    const duration = song.duration ?? 0;
    const progress = duration > 0 ? Math.round((elapsed / duration) * 20) : 0;
    const bar      = '▓'.repeat(progress) + '░'.repeat(20 - progress);
    const fmtTime  = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

    const loopLabel = queue.repeatMode === 2 ? '🔁 Queue' : queue.repeatMode === 1 ? '🔂 Song' : '🚫 Off';

    const embed = new EmbedBuilder()
      .setColor(0xF5C518)
      .setAuthor({ name: 'Pax Blingia  ·  Now Playing', iconURL: interaction.guild.iconURL({ dynamic: true }) ?? undefined })
      .setTitle(song.name)
      .setURL(song.url)
      .setThumbnail(song.thumbnail ?? null)
      .setDescription(`\`${fmtTime(elapsed)}\`  \`${bar}\`  \`${song.formattedDuration}\``)
      .addFields(
        { name: '👤  Requested by', value: song.member?.toString() ?? 'Unknown', inline: true },
        { name: '🔊  Volume',       value: `${queue.volume}%`,                    inline: true },
        { name: '🔁  Loop',         value: loopLabel,                             inline: true },
        { name: '📋  Queue',        value: `${queue.songs.length} song${queue.songs.length !== 1 ? 's' : ''}`, inline: true },
        { name: '🔀  Shuffle',      value: queue.shuffled ? 'On' : 'Off',         inline: true },
        { name: '⏸  Status',       value: queue.paused ? 'Paused' : 'Playing',   inline: true },
      )
      .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  },
};
