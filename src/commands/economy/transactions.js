// src/commands/economy/transactions.js
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const eco    = require('../../utils/economy');
const embeds = require('../../utils/embeds');

const TYPE_LABELS = {
  daily:        '📅 Daily',
  weekly:       '📆 Weekly',
  work:         '⛏️ Work',
  gamble_win:   '🎲 Gamble Win',
  gamble_lose:  '🎲 Gamble Loss',
  pay_in:       '📥 Received',
  pay_out:      '📤 Sent',
  deposit:      '🏦 Deposit',
  withdraw:     '👛 Withdrawal',
  admin_add:    '⚙️ Admin Add',
  admin_remove: '⚙️ Admin Remove',
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName('transactions')
    .setDescription('View your recent transaction history'),

  async execute(interaction) {
    const acc = eco.getAccount(interaction.guild.id, interaction.user.id);
    const txs = acc.transactions ?? [];

    if (!txs.length)
      return interaction.reply({ embeds: [embeds.info('No Transactions', 'You have no transaction history yet.')], ephemeral: true });

    const rows = txs.slice(0, 15).map(t => {
      const sign  = ['gamble_lose','pay_out','deposit','admin_remove'].includes(t.type) ? '`-`' : '`+`';
      const label = TYPE_LABELS[t.type] ?? t.type;
      const ts    = Math.floor(new Date(t.at) / 1000);
      return `${sign} **${eco.fmt(t.amount)}** — ${label} · <t:${ts}:R>`;
    });

    const embed = new EmbedBuilder()
      .setColor(0xF5C518)
      .setAuthor({ name: 'Pax Blingia  ·  Transactions', iconURL: interaction.guild.iconURL({ dynamic: true }) ?? undefined })
      .setTitle(`💳  ${interaction.user.tag}`)
      .setDescription(rows.join('\n'))
      .addFields(
        { name: '👛  Wallet', value: `${eco.fmt(acc.wallet)} coins`, inline: true },
        { name: '🏦  Bank',   value: `${eco.fmt(acc.bank)} coins`,   inline: true },
      )
      .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP  •  Last 15 transactions' })
      .setTimestamp();

    return interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
