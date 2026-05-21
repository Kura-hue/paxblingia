// src/commands/music/shuffle.js
const { SlashCommandBuilder } = require('discord.js');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('shuffle')
    .setDescription('Shuffle the current queue'),

  async execute(interaction) {
    const vc = interaction.member.voice.channel;
    if (!vc) return interaction.reply({ embeds: [embeds.error('Not in Voice', 'Join a voice channel first.')], ephemeral: true });

    const queue = interaction.client.distube.getQueue(interaction.guild);
    if (!queue) return interaction.reply({ embeds: [embeds.warn('No Queue', 'Nothing is playing.')], ephemeral: true });

    queue.shuffle();
    return interaction.reply({ embeds: [embeds.success('Queue Shuffled', '🔀  The queue has been shuffled.')] });
  },
};
