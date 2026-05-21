// src/commands/music/volume.js
const { SlashCommandBuilder } = require('discord.js');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('volume')
    .setDescription('Set the playback volume')
    .addIntegerOption(o =>
      o.setName('level').setDescription('Volume 1–100').setMinValue(1).setMaxValue(100).setRequired(true)),

  async execute(interaction) {
    const vc = interaction.member.voice.channel;
    if (!vc) return interaction.reply({ embeds: [embeds.error('Not in Voice', 'Join a voice channel first.')], ephemeral: true });

    const queue = interaction.client.distube.getQueue(interaction.guild);
    if (!queue) return interaction.reply({ embeds: [embeds.warn('No Queue', 'Nothing is playing right now.')], ephemeral: true });

    const vol = interaction.options.getInteger('level');
    queue.setVolume(vol);

    const bar = '█'.repeat(Math.round(vol / 10)) + '░'.repeat(10 - Math.round(vol / 10));
    return interaction.reply({ embeds: [embeds.success('Volume Set', `🔊  \`${bar}\`  **${vol}%**`)] });
  },
};
