// src/commands/economy/work.js
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db     = require('../../utils/database');
const eco    = require('../../utils/economy');
const embeds = require('../../utils/embeds');

const JOBS = [
  { job: 'Mined diamonds',       min: 80,  max: 200, emoji: '⛏️' },
  { job: 'Built a guild base',   min: 100, max: 250, emoji: '🏗️' },
  { job: 'Won a PvP match',      min: 120, max: 300, emoji: '⚔️' },
  { job: 'Traded at spawn',      min: 60,  max: 180, emoji: '🏪' },
  { job: 'Farmed crops',         min: 50,  max: 150, emoji: '🌾' },
  { job: 'Went on patrol',       min: 90,  max: 220, emoji: '🛡️' },
  { job: 'Scouted the enemy',    min: 110, max: 270, emoji: '🔭' },
  { job: 'Crafted gear',         min: 70,  max: 190, emoji: '🔨' },
  { job: 'Fished at the lake',   min: 40,  max: 130, emoji: '🎣' },
  { job: 'Hunted mobs',          min: 75,  max: 210, emoji: '🗡️' },
  { job: 'Ran the guild supply',  min: 85,  max: 195, emoji: '📦' },
  { job: 'Explored the nether',  min: 130, max: 320, emoji: '🔥' },
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('work')
    .setDescription('Work a Minecraft job for coins (1 hour cooldown)'),

  async execute(interaction) {
    eco.getAccount(interaction.guild.id, interaction.user.id); // ensure account + backfill

    const now  = Date.now();
    const data = db.load(interaction.guild.id);
    const acc  = data.economy[interaction.user.id];
    const last = acc.lastWork ? new Date(acc.lastWork).getTime() : 0;
    const diff = now - last;

    if (diff < eco.WORK_MS) {
      const next    = eco.WORK_MS - diff;
      const mins    = Math.floor(next / 60000);
      const secs    = Math.floor((next % 60000) / 1000);
      const resetTs = Math.floor((now + next) / 1000);
      return interaction.reply({
        embeds: [embeds.warn('On Cooldown', `You're tired! Come back <t:${resetTs}:R>.\n\`${mins}m ${secs}s\` remaining.`)],
        ephemeral: true,
      });
    }

    const job    = JOBS[Math.floor(Math.random() * JOBS.length)];
    const earned = Math.floor(Math.random() * (job.max - job.min + 1)) + job.min;

    db.update(interaction.guild.id, d => {
      d.economy[interaction.user.id].lastWork = new Date().toISOString();
    });

    eco.addWallet(interaction.guild.id, interaction.user.id, earned);
    eco.logTransaction(interaction.guild.id, interaction.user.id, 'work', earned, job.job);

    const newBal  = eco.getAccount(interaction.guild.id, interaction.user.id);
    const nextTs  = Math.floor((now + eco.WORK_MS) / 1000);

    return interaction.reply({
      embeds: [new EmbedBuilder()
        .setColor(0xF5C518)
        .setAuthor({ name: 'Pax Blingia  ·  Work', iconURL: interaction.guild.iconURL({ dynamic: true }) ?? undefined })
        .setTitle(`${job.emoji}  ${job.job}`)
        .setDescription(`You earned **${eco.fmt(earned)} coins**!`)
        .addFields(
          { name: '👛  New Wallet', value: `${eco.fmt(newBal.wallet)} coins`,  inline: true },
          { name: '⏰  Next Work',  value: `<t:${nextTs}:R>`,                  inline: true },
        )
        .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP' })
        .setTimestamp()],
    });
  },
};
