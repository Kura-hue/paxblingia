// src/events/distube.js
const { EmbedBuilder } = require('discord.js');
const logger = require('../utils/logger');

function registerDistubeEvents(distube) {

  distube.on('playSong', (queue, song) => {
    const embed = new EmbedBuilder()
      .setColor(0xF5C518)
      .setAuthor({ name: 'Pax Blingia  ·  Now Playing', iconURL: queue.textChannel?.guild.iconURL({ dynamic: true }) ?? undefined })
      .setTitle(song.name)
      .setURL(song.url)
      .setThumbnail(song.thumbnail ?? null)
      .addFields(
        { name: '⏱  Duration',      value: song.formattedDuration,                                        inline: true },
        { name: '👤  Requested by', value: song.member?.toString() ?? 'Unknown',                          inline: true },
        { name: '📋  Queue',        value: `${queue.songs.length} song${queue.songs.length !== 1 ? 's' : ''}`, inline: true },
      )
      .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
      .setTimestamp();

    queue.textChannel?.send({ embeds: [embed] }).catch(() => {});
  });

  distube.on('addSong', (queue, song) => {
    // Don't post if it's the first song (playSong fires right after and handles it)
    if (queue.songs.length <= 1) return;

    const embed = new EmbedBuilder()
      .setColor(0xE8A020)
      .setTitle('➕  Added to Queue')
      .setDescription(`[${song.name}](${song.url})`)
      .addFields(
        { name: '⏱  Duration',  value: song.formattedDuration,                  inline: true },
        { name: '📋  Position', value: `#${queue.songs.length - 1}`,             inline: true },
        { name: '👤  Added by', value: song.member?.toString() ?? 'Unknown',     inline: true },
      )
      .setThumbnail(song.thumbnail ?? null)
      .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
      .setTimestamp();

    queue.textChannel?.send({ embeds: [embed] }).catch(() => {});
  });

  distube.on('addList', (queue, playlist) => {
    const embed = new EmbedBuilder()
      .setColor(0xE8A020)
      .setTitle('📋  Playlist Added')
      .setDescription(`**${playlist.name}** — ${playlist.songs.length} songs added to queue`)
      .setThumbnail(playlist.thumbnail ?? null)
      .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
      .setTimestamp();

    queue.textChannel?.send({ embeds: [embed] }).catch(() => {});
  });

  distube.on('finish', queue => {
    queue.textChannel?.send({
      embeds: [new EmbedBuilder()
        .setColor(0x8e44ad)
        .setTitle('⏹  Queue Finished')
        .setDescription('The queue has ended. Use `/play` to add more songs!')
        .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
        .setTimestamp()],
    }).catch(() => {});
  });

  distube.on('disconnect', queue => {
    queue.textChannel?.send({
      embeds: [new EmbedBuilder()
        .setColor(0xe74c3c)
        .setTitle('🔌  Disconnected')
        .setDescription('Left the voice channel.')
        .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
        .setTimestamp()],
    }).catch(() => {});
  });

  distube.on('empty', queue => {
    queue.textChannel?.send({
      embeds: [new EmbedBuilder()
        .setColor(0xf39c12)
        .setTitle('👻  Voice Channel Empty')
        .setDescription('Everyone left — stopping music.')
        .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
        .setTimestamp()],
    }).catch(() => {});
  });

  distube.on('error', (channel, err) => {
    logger.error('DisTube error:', err.message);
    channel?.send({
      embeds: [new EmbedBuilder()
        .setColor(0xe74c3c)
        .setTitle('❌  Music Error')
        .setDescription(err.message?.slice(0, 300) ?? 'An unknown music error occurred.')
        .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })],
    }).catch(() => {});
  });
}

module.exports = { registerDistubeEvents };
