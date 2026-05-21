// src/commands/economy/weekly.js
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db     = require('../../utils/database');
const eco    = require('../../utils/economy');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('weekly')
    .setDescription(`Claim your weekly ${eco.WEEKLY_AMOUNT} coins`),

  async execute(interaction) {
    eco.getAccount(interaction.guild.id, interaction.user.id); // ensure account exists

    const now  = Date.now();
    const data = db.load(interaction.guild.id);
    const acc  = data.economy[interaction.user.id];
    const last = acc.lastWeekly ? new Date(acc.lastWeekly).getTime() : 0;
    const diff = now - last;

    if (diff < eco.WEEKLY_MS) {
      const next    = eco.WEEKLY_MS - diff;
      const d       = Math.floor(next / 86400000);
      const h       = Math.floor((next % 86400000) / 3600000);
      const resetTs = Math.floor((now + next) / 1000);
      return interaction.reply({
        embeds: [embeds.warn('Already Claimed', `You already claimed this week!\nNext weekly: <t:${resetTs}:R>`)],
        ephemeral: true,
      });
    }

    db.update(interaction.guild.id, d => {
      d.economy[interaction.user.id].lastWeekly = new Date().toISOString();
    });

    eco.addWallet(interaction.guild.id, interaction.user.id, eco.WEEKLY_AMOUNT);
    eco.logTransaction(interaction.guild.id, interaction.user.id, 'weekly', eco.WEEKLY_AMOUNT, 'Weekly reward');

    const newBal = eco.getAccount(interaction.guild.id, interaction.user.id);

    return interaction.reply({
      embeds: [new EmbedBuilder()
        .setColor(0x2ecc71)
        .setAuthor({ name: 'Pax Blingia  ·  Weekly Reward', iconURL: interaction.guild.iconURL({ dynamic: true }) ?? undefined })
        .setTitle('✅  Weekly Claimed!')
        .setDescription(`You received **${eco.fmt(eco.WEEKLY_AMOUNT)} coins**!`)
        .addFields(
          { name: '🪙  Reward',    value: `${eco.fmt(eco.WEEKLY_AMOUNT)} coins`, inline: true },
          { name: '👛  New Wallet',value: `${eco.fmt(newBal.wallet)} coins`,     inline: true },
        )
        .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
        .setTimestamp()],
    });
  },
};
