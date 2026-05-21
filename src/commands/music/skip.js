// src/commands/music/skip.js
const { SlashCommandBuilder } = require('discord.js');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('skip')
    .setDescription('Skip the current song')
    .addIntegerOption(o =>
      o.setName('to').setDescription('Skip to a specific position in the queue').setMinValue(1).setRequired(false)),

  async execute(interaction) {
    const vc = interaction.member.voice.channel;
    if (!vc) return interaction.reply({ embeds: [embeds.error('Not in Voice', 'Join a voice channel first.')], ephemeral: true });

    const queue = interaction.client.distube.getQueue(interaction.guild);
    if (!queue) return interaction.reply({ embeds: [embeds.warn('No Queue', 'Nothing is playing right now.')], ephemeral: true });

    const to = interaction.options.getInteger('to');

    if (to !== null) {
      if (to >= queue.songs.length)
        return interaction.reply({ embeds: [embeds.error('Invalid Position', `Queue only has **${queue.songs.length - 1}** upcoming songs.`)], ephemeral: true });
      // Remove songs between current and target
      queue.songs.splice(1, to - 1);
    }

    const skipped = queue.songs[0].name;
    try {
      await queue.skip();
      return interaction.reply({ embeds: [embeds.success('Skipped', `⏭  Skipped **${skipped}**`)] });
    } catch {
      return interaction.reply({ embeds: [embeds.warn('End of Queue', 'No more songs — queue finished.')] });
    }
  },
};
