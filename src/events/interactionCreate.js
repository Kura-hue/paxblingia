// src/events/interactionCreate.js
const { Events } = require('discord.js');
const embeds = require('../utils/embeds');
const logger = require('../utils/logger');

module.exports = {
  name: Events.InteractionCreate,
  once: false,

  async execute(interaction) {
    if (!interaction.isChatInputCommand()) return;

    if (!interaction.guild)
      return interaction.reply({ embeds: [embeds.error('Guild Only', 'Commands can only be used inside a server.')], ephemeral: true });

    const command = interaction.client.commands.get(interaction.commandName);
    if (!command) {
      logger.warn(`Unknown command: /${interaction.commandName}`);
      return interaction.reply({ embeds: [embeds.error('Unknown Command', `No command \`/${interaction.commandName}\` found.`)], ephemeral: true });
    }

    try {
      logger.debug(`/${interaction.commandName} by ${interaction.user.tag} in ${interaction.guild.name}`);
      await command.execute(interaction);
    } catch (err) {
      logger.error(`Error in /${interaction.commandName}:`, err);
      const payload = { embeds: [embeds.error('Unexpected Error', `Something went wrong running that command.\n\`\`\`${err.message?.slice(0,200) ?? 'Unknown error'}\`\`\``)], ephemeral: true };
      try {
        if (interaction.deferred) await interaction.editReply(payload);
        else if (!interaction.replied) await interaction.reply(payload);
        else await interaction.followUp(payload);
      } catch { /* interaction may have expired */ }
    }
  },
};
