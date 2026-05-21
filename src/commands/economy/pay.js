// src/commands/economy/pay.js
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const eco    = require('../../utils/economy');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('pay')
    .setDescription('Send coins to another member')
    .addUserOption(o => o.setName('user').setDescription('Who to pay').setRequired(true))
    .addIntegerOption(o => o.setName('amount').setDescription('Amount to send').setMinValue(1).setRequired(true)),

  async execute(interaction) {
    const target = interaction.options.getUser('user');
    const amount = interaction.options.getInteger('amount');

    if (target.id === interaction.user.id)
      return interaction.reply({ embeds: [embeds.error('Invalid Target', 'You cannot pay yourself.')], ephemeral: true });
    if (target.bot)
      return interaction.reply({ embeds: [embeds.error('Invalid Target', 'You cannot pay a bot.')], ephemeral: true });

    const senderAcc = eco.getAccount(interaction.guild.id, interaction.user.id);
    if ((senderAcc.wallet ?? 0) < amount)
      return interaction.reply({ embeds: [embeds.error('Insufficient Funds', `You only have **${eco.fmt(senderAcc.wallet)} coins** in your wallet.`)], ephemeral: true });

    eco.addWallet(interaction.guild.id, interaction.user.id, -amount);
    eco.addWallet(interaction.guild.id, target.id, amount);
    eco.logTransaction(interaction.guild.id, interaction.user.id, 'pay_out', amount, `Paid to ${target.tag}`);
    eco.logTransaction(interaction.guild.id, target.id,           'pay_in',  amount, `Received from ${interaction.user.tag}`);

    const embed = new EmbedBuilder()
      .setColor(0x2ecc71)
      .setAuthor({ name: 'Pax Blingia  ·  Payment', iconURL: interaction.guild.iconURL({ dynamic: true }) ?? undefined })
      .setTitle('💸  Payment Sent')
      .setDescription(`**${eco.fmt(amount)} coins** sent to ${target}`)
      .addFields(
        { name: '📤  From',          value: `${interaction.user}`,                                         inline: true },
        { name: '📥  To',            value: `${target}`,                                                    inline: true },
        { name: '👛  Your Wallet',   value: `${eco.fmt((senderAcc.wallet ?? 0) - amount)} coins`,           inline: true },
      )
      .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  },
};
