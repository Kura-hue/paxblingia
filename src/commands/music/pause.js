// src/commands/music/pause.js
const { SlashCommandBuilder } = require('discord.js');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('pause')
    .setDescription('Pause or resume the current song'),

  async execute(interaction) {
    const vc = interaction.member.voice.channel;
    if (!vc) return interaction.reply({ embeds: [embeds.error('Not in Voice', 'Join a voice channel first.')], ephemeral: true });

    const queue = interaction.client.distube.getQueue(interaction.guild);
    if (!queue) return interaction.reply({ embeds: [embeds.warn('No Queue', 'Nothing is playing right now.')], ephemeral: true });

    if (queue.paused) {
      queue.resume();
      return interaction.reply({ embeds: [embeds.success('Resumed', '▶️  Playback resumed.')] });
    } else {
      queue.pause();
      return interaction.reply({ embeds: [embeds.success('Paused', '⏸  Playback paused.')] });
    }
  },
};
