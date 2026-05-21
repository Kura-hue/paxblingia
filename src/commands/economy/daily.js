// src/commands/economy/daily.js
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db     = require('../../utils/database');
const eco    = require('../../utils/economy');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('daily')
    .setDescription(`Claim your daily ${eco.DAILY_AMOUNT} coins (+ streak bonus)`),

  async execute(interaction) {
    // Always ensure account exists before reading
    eco.getAccount(interaction.guild.id, interaction.user.id);

    const now  = Date.now();
    const data = db.load(interaction.guild.id);
    const acc  = data.economy[interaction.user.id];
    const last = acc.lastDaily ? new Date(acc.lastDaily).getTime() : 0;
    const diff = now - last;

    if (diff < eco.DAILY_MS) {
      const next    = eco.DAILY_MS - diff;
      const h       = Math.floor(next / 3600000);
      const m       = Math.floor((next % 3600000) / 60000);
      const resetTs = Math.floor((now + next) / 1000);
      return interaction.reply({
        embeds: [embeds.warn('Already Claimed', `You already claimed today!\nNext daily: <t:${resetTs}:R>`)],
        ephemeral: true,
      });
    }

    // Streak: consecutive claims within 26 hours reset to 1 if missed
    const streakWindow = 26 * 60 * 60 * 1000;
    const newStreak    = (last > 0 && diff < streakWindow) ? (acc.streak ?? 0) + 1 : 1;
    const bonus        = Math.min(newStreak - 1, 6) * 50; // +50/day, cap at +300
    const total        = eco.DAILY_AMOUNT + bonus;

    db.update(interaction.guild.id, d => {
      const a     = d.economy[interaction.user.id];
      a.streak    = newStreak;
      a.lastDaily = new Date().toISOString();
    });

    eco.addWallet(interaction.guild.id, interaction.user.id, total);
    eco.logTransaction(interaction.guild.id, interaction.user.id, 'daily', total, `Daily (streak ${newStreak})`);

    const newBal = eco.getAccount(interaction.guild.id, interaction.user.id);

    const embed = new EmbedBuilder()
      .setColor(0x2ecc71)
      .setAuthor({ name: 'Pax Blingia  ·  Daily Reward', iconURL: interaction.guild.iconURL({ dynamic: true }) ?? undefined })
      .setTitle('✅  Daily Claimed!')
      .setDescription(`You received **${eco.fmt(total)} coins**!`)
      .addFields(
        { name: '🪙  Base',       value: `${eco.fmt(eco.DAILY_AMOUNT)} coins`,               inline: true },
        { name: '🔥  Streak',     value: `Day **${newStreak}** (+${eco.fmt(bonus)} bonus)`,  inline: true },
        { name: '👛  New Wallet', value: `${eco.fmt(newBal.wallet)} coins`,                  inline: true },
      )
      .setFooter({ text: `⚔ Pax Blingia  •  ChillSMP  •  Max streak bonus: day 7 (+300)` })
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  },
};
