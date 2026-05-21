// src/commands/economy/bank.js
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const eco    = require('../../utils/economy');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('bank')
    .setDescription('Deposit or withdraw coins from your bank')
    .addSubcommand(s => s
      .setName('deposit')
      .setDescription('Move coins from wallet to bank')
      .addStringOption(o => o.setName('amount').setDescription('Amount or "all"').setRequired(true)))
    .addSubcommand(s => s
      .setName('withdraw')
      .setDescription('Move coins from bank to wallet')
      .addStringOption(o => o.setName('amount').setDescription('Amount or "all"').setRequired(true))),

  async execute(interaction) {
    const sub    = interaction.options.getSubcommand();
    const raw    = interaction.options.getString('amount').toLowerCase();
    const acc    = eco.getAccount(interaction.guild.id, interaction.user.id);

    const source = sub === 'deposit' ? acc.wallet : acc.bank;
    const amount = raw === 'all' ? source : parseInt(raw, 10);

    if (isNaN(amount) || amount <= 0)
      return interaction.reply({ embeds: [embeds.error('Invalid Amount', 'Enter a positive number or `all`.')], ephemeral: true });

    if (amount > source)
      return interaction.reply({ embeds: [embeds.error('Insufficient Funds', `You only have **${eco.fmt(source)} coins** in your ${sub === 'deposit' ? 'wallet' : 'bank'}.`)], ephemeral: true });

    if (sub === 'deposit') {
      eco.addWallet(interaction.guild.id, interaction.user.id, -amount);
      eco.addBank(interaction.guild.id, interaction.user.id, amount);
      eco.logTransaction(interaction.guild.id, interaction.user.id, 'deposit', amount, 'Bank deposit');
    } else {
      eco.addBank(interaction.guild.id, interaction.user.id, -amount);
      eco.addWallet(interaction.guild.id, interaction.user.id, amount);
      eco.logTransaction(interaction.guild.id, interaction.user.id, 'withdraw', amount, 'Bank withdrawal');
    }

    const updated = eco.getAccount(interaction.guild.id, interaction.user.id);

    const embed = new EmbedBuilder()
      .setColor(0x27ae60)
      .setAuthor({ name: `Pax Blingia  ·  Bank ${sub === 'deposit' ? 'Deposit' : 'Withdrawal'}`, iconURL: interaction.guild.iconURL({ dynamic: true }) ?? undefined })
      .setTitle(sub === 'deposit' ? '🏦  Deposited' : '👛  Withdrawn')
      .setDescription(`**${eco.fmt(amount)} coins** moved to ${sub === 'deposit' ? 'bank' : 'wallet'}.`)
      .addFields(
        { name: '👛  Wallet', value: `${eco.fmt(updated.wallet)} coins`, inline: true },
        { name: '🏦  Bank',   value: `${eco.fmt(updated.bank)} coins`,   inline: true },
      )
      .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  },
};
