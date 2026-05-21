// src/commands/music/remove.js
const { SlashCommandBuilder } = require('discord.js');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('remove')
    .setDescription('Remove a song from the queue by its position')
    .addIntegerOption(o =>
      o.setName('position').setDescription('Position (1 = next song)').setMinValue(1).setRequired(true)),

  async execute(interaction) {
    const vc = interaction.member.voice.channel;
    if (!vc) return interaction.reply({ embeds: [embeds.error('Not in Voice', 'Join a voice channel first.')], ephemeral: true });

    const queue = interaction.client.distube.getQueue(interaction.guild);
    if (!queue || queue.songs.length <= 1)
      return interaction.reply({ embeds: [embeds.warn('Queue Empty', 'No upcoming songs to remove.')], ephemeral: true });

    const pos = interaction.options.getInteger('position'); // 1 = songs[1]
    if (pos >= queue.songs.length)
      return interaction.reply({ embeds: [embeds.error('Invalid Position', `Queue only has **${queue.songs.length - 1}** upcoming song(s).`)], ephemeral: true });

    // Safe removal using DisTube's delete method
    const removed = queue.songs[pos];
    queue.songs.splice(pos, 1);

    return interaction.reply({ embeds: [embeds.success('Removed', `🗑  Removed **${removed.name}** from position #${pos}.`)] });
  },
};
