// src/commands/music/search.js
const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');
const embeds = require('../../utils/embeds');

// Safe number emojis for select menu options
const NUM_EMOJI = ['1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣','8️⃣','9️⃣','🔟'];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('search')
    .setDescription('Search YouTube and pick a song from a list')
    .addStringOption(o =>
      o.setName('query').setDescription('Search term').setRequired(true)),

  async execute(interaction) {
    const vc = interaction.member.voice.channel;
    if (!vc)
      return interaction.reply({ embeds: [embeds.error('Not in Voice', 'Join a voice channel first.')], ephemeral: true });

    const query = interaction.options.getString('query');
    await interaction.deferReply();

    let results;
    try {
      results = await interaction.client.distube.search(query, { limit: 10, type: 'video' });
    } catch {
      return interaction.editReply({ embeds: [embeds.error('Search Failed', 'Could not reach YouTube. Try a direct URL with `/play`.')] });
    }

    if (!results || !results.length)
      return interaction.editReply({ embeds: [embeds.warn('No Results', `Nothing found for **${query}**.`)] });

    const menu = new StringSelectMenuBuilder()
      .setCustomId(`search_${interaction.id}`)
      .setPlaceholder('Pick a song...')
      .addOptions(results.map((r, i) => ({
        label:       r.name.slice(0, 100),
        description: `${r.formattedDuration}  ·  ${(r.uploader?.name ?? 'Unknown').slice(0, 50)}`,
        value:       r.url,
        emoji:       NUM_EMOJI[i] ?? '🎵',
      })));

    const row = new ActionRowBuilder().addComponents(menu);

    const listEmbed = new EmbedBuilder()
      .setColor(0xF5C518)
      .setAuthor({ name: 'Pax Blingia  ·  Search Results', iconURL: interaction.guild.iconURL({ dynamic: true }) ?? undefined })
      .setDescription(results.map((r, i) => `${NUM_EMOJI[i]}  **${r.name}** — \`${r.formattedDuration}\``).join('\n'))
      .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP  •  Pick a song below (30s timeout)' })
      .setTimestamp();

    const reply = await interaction.editReply({ embeds: [listEmbed], components: [row] });

    const collector = reply.createMessageComponentCollector({
      filter: i => i.user.id === interaction.user.id && i.customId === `search_${interaction.id}`,
      time:   30_000,
      max:    1,
    });

    collector.on('collect', async i => {
      await i.deferUpdate();
      try {
        await interaction.client.distube.play(vc, i.values[0], {
          member:      interaction.member,
          textChannel: interaction.channel,
        });
        await interaction.editReply({ embeds: [embeds.success('Added to Queue', '🎵  Song added!')], components: [] });
      } catch (err) {
        await interaction.editReply({ embeds: [embeds.error('Playback Error', err.message?.slice(0, 200) ?? 'Failed to play.')], components: [] });
      }
    });

    collector.on('end', (collected) => {
      if (!collected.size) {
        interaction.editReply({ embeds: [embeds.warn('Timed Out', 'Search cancelled — no song selected.')], components: [] }).catch(() => {});
      }
    });
  },
};
