// src/commands/music/play.js
const { SlashCommandBuilder } = require('discord.js');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('play')
    .setDescription('Play a song or playlist in your voice channel')
    .addStringOption(o =>
      o.setName('query')
        .setDescription('Song name, YouTube URL, or playlist URL')
        .setRequired(true)),

  async execute(interaction) {
    const vc = interaction.member.voice.channel;
    if (!vc)
      return interaction.reply({ embeds: [embeds.error('Not in Voice', 'Join a voice channel first.')], ephemeral: true });

    const botVc = interaction.guild.members.me.voice.channel;
    if (botVc && botVc.id !== vc.id)
      return interaction.reply({ embeds: [embeds.error('Wrong Channel', `I'm already playing in <#${botVc.id}>. Join that channel or use \`/stop\` first.`)], ephemeral: true });

    const query = interaction.options.getString('query');
    await interaction.deferReply();

    try {
      await interaction.client.distube.play(vc, query, {
        member:      interaction.member,
        textChannel: interaction.channel,
      });
      // DisTube fires playSong/addSong events which post the embed.
      // We just confirm the command was received.
      await interaction.editReply({ embeds: [embeds.success('Processing', `🔍  Looking up \`${query}\`…`)] });
    } catch (err) {
      await interaction.editReply({ embeds: [embeds.error('Playback Error', err.message?.slice(0, 200) ?? 'Could not play that track.')] });
    }
  },
};
