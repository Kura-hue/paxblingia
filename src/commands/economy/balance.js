// src/commands/economy/balance.js
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const eco = require('../../utils/economy');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('balance')
    .setDescription('Check your or another member\'s balance')
    .addUserOption(o => o.setName('user').setDescription('User to check (defaults to you)').setRequired(false)),

  async execute(interaction) {
    const target = interaction.options.getUser('user') ?? interaction.user;
    const acc    = eco.getAccount(interaction.guild.id, target.id);
    const total  = (acc.wallet ?? 0) + (acc.bank ?? 0);

    const walletBar = '█'.repeat(total > 0 ? Math.round(((acc.wallet ?? 0) / total) * 10) : 0) + '░'.repeat(total > 0 ? 10 - Math.round(((acc.wallet ?? 0) / total) * 10) : 10);
    const bankBar   = '█'.repeat(total > 0 ? Math.round(((acc.bank   ?? 0) / total) * 10) : 0) + '░'.repeat(total > 0 ? 10 - Math.round(((acc.bank   ?? 0) / total) * 10) : 10);

    const embed = new EmbedBuilder()
      .setColor(0xF5C518)
      .setAuthor({ name: 'Pax Blingia  ·  Balance', iconURL: interaction.guild.iconURL({ dynamic: true }) ?? undefined })
      .setTitle(`💰  ${target.tag}`)
      .setThumbnail(target.displayAvatarURL({ dynamic: true }))
      .addFields(
        { name: '👛  Wallet', value: `\`${walletBar}\`\n**${eco.fmt(acc.wallet ?? 0)}** coins`, inline: true },
        { name: '🏦  Bank',   value: `\`${bankBar}\`\n**${eco.fmt(acc.bank   ?? 0)}** coins`, inline: true },
        { name: '💎  Total',  value: `**${eco.fmt(total)}** coins`, inline: true },
      )
      .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  },
};
