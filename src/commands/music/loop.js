// src/commands/music/loop.js
const { SlashCommandBuilder } = require('discord.js');
const embeds = require('../../utils/embeds');
const { RepeatMode } = require('distube');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('loop')
    .setDescription('Set loop mode')
    .addStringOption(o =>
      o.setName('mode').setDescription('Loop mode').setRequired(true)
        .addChoices(
          { name: '🚫 Off',        value: 'off'   },
          { name: '🔂 Song',       value: 'song'  },
          { name: '🔁 Queue',      value: 'queue' },
        )),

  async execute(interaction) {
    const queue = interaction.client.distube.getQueue(interaction.guild);
    if (!queue) return interaction.reply({ embeds: [embeds.warn('No Queue', 'Nothing is playing.')], ephemeral: true });

    const mode = interaction.options.getString('mode');
    const map  = { off: RepeatMode.DISABLED, song: RepeatMode.SONG, queue: RepeatMode.QUEUE };
    const labels = { off: '🚫 Off', song: '🔂 Song', queue: '🔁 Queue' };

    queue.setRepeatMode(map[mode]);
    return interaction.reply({ embeds: [embeds.success('Loop Updated', `Loop mode set to **${labels[mode]}**`)] });
  },
};
