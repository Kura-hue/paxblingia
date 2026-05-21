// src/commands/economy/admincoins.js
const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const eco    = require('../../utils/economy');
const embeds = require('../../utils/embeds');
const perms  = require('../../utils/permissions');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('admincoins')
    .setDescription('Admin: add or remove coins from a user')
    .addSubcommand(s => s
      .setName('add')
      .setDescription('Add coins to a user\'s wallet')
      .addUserOption(o => o.setName('user').setDescription('Target user').setRequired(true))
      .addIntegerOption(o => o.setName('amount').setDescription('Amount').setMinValue(1).setRequired(true)))
    .addSubcommand(s => s
      .setName('remove')
      .setDescription('Remove coins from a user\'s wallet')
      .addUserOption(o => o.setName('user').setDescription('Target user').setRequired(true))
      .addIntegerOption(o => o.setName('amount').setDescription('Amount').setMinValue(1).setRequired(true)))
    .addSubcommand(s => s
      .setName('reset')
      .setDescription('Reset a user\'s economy account entirely')
      .addUserOption(o => o.setName('user').setDescription('Target user').setRequired(true)))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    if (!perms.requirePermissions(interaction, ['Administrator'])) return;

    const sub    = interaction.options.getSubcommand();
    const target = interaction.options.getUser('user');

    if (sub === 'add') {
      const amount = interaction.options.getInteger('amount');
      eco.addWallet(interaction.guild.id, target.id, amount);
      eco.logTransaction(interaction.guild.id, target.id, 'admin_add', amount, `Admin add by ${interaction.user.tag}`);
      return interaction.reply({ embeds: [embeds.success('Coins Added', `Added **${eco.fmt(amount)} coins** to ${target}'s wallet.`)], ephemeral: true });
    }

    if (sub === 'remove') {
      const amount = interaction.options.getInteger('amount');
      const acc    = eco.getAccount(interaction.guild.id, target.id);
      const actual = Math.min(amount, acc.wallet ?? 0);
      eco.addWallet(interaction.guild.id, target.id, -actual);
      eco.logTransaction(interaction.guild.id, target.id, 'admin_remove', actual, `Admin remove by ${interaction.user.tag}`);
      return interaction.reply({ embeds: [embeds.success('Coins Removed', `Removed **${eco.fmt(actual)} coins** from ${target}'s wallet.`)], ephemeral: true });
    }

    if (sub === 'reset') {
      const { update } = require('../../utils/database');
      update(interaction.guild.id, d => {
        if (d.economy?.[target.id]) delete d.economy[target.id];
      });
      return interaction.reply({ embeds: [embeds.success('Account Reset', `${target}'s economy account has been reset.`)], ephemeral: true });
    }
  },
};
