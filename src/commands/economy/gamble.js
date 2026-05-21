// src/commands/economy/gamble.js
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const eco    = require('../../utils/economy');
const embeds = require('../../utils/embeds');

const GAMBLE_COOLDOWN = 30 * 1000; // 30 second cooldown to prevent spam
const cooldowns = new Map(); // in-memory only, resets on restart

module.exports = {
  data: new SlashCommandBuilder()
    .setName('gamble')
    .setDescription('Gamble coins — 45% to double, 55% to lose')
    .addStringOption(o =>
      o.setName('amount').setDescription('Amount to bet or "all"').setRequired(true)),

  async execute(interaction) {
    // Spam cooldown
    const lastGamble = cooldowns.get(interaction.user.id) ?? 0;
    const sinceGamble = Date.now() - lastGamble;
    if (sinceGamble < GAMBLE_COOLDOWN) {
      const secs = Math.ceil((GAMBLE_COOLDOWN - sinceGamble) / 1000);
      return interaction.reply({ embeds: [embeds.warn('Slow Down', `Wait **${secs}s** before gambling again.`)], ephemeral: true });
    }

    const raw = interaction.options.getString('amount').toLowerCase().trim();
    const acc = eco.getAccount(interaction.guild.id, interaction.user.id);

    let amount;
    if (raw === 'all') {
      amount = acc.wallet ?? 0;
    } else if (raw.endsWith('%')) {
      const pct = parseFloat(raw);
      if (isNaN(pct) || pct <= 0 || pct > 100)
        return interaction.reply({ embeds: [embeds.error('Invalid Amount', 'Percentage must be 1–100.')], ephemeral: true });
      amount = Math.floor((acc.wallet ?? 0) * (pct / 100));
    } else {
      amount = parseInt(raw, 10);
    }

    if (isNaN(amount) || amount <= 0)
      return interaction.reply({ embeds: [embeds.error('Invalid Amount', 'Enter a number, `all`, or a percentage like `50%`.')], ephemeral: true });
    if (amount < 10)
      return interaction.reply({ embeds: [embeds.error('Minimum Bet', 'Minimum bet is **10 coins**.')], ephemeral: true });
    if (amount > (acc.wallet ?? 0))
      return interaction.reply({ embeds: [embeds.error('Insufficient Funds', `You only have **${eco.fmt(acc.wallet)} coins** in your wallet.`)], ephemeral: true });

    cooldowns.set(interaction.user.id, Date.now());

    const win   = Math.random() < 0.45;
    const delta = win ? amount : -amount;
    eco.addWallet(interaction.guild.id, interaction.user.id, delta);
    eco.logTransaction(interaction.guild.id, interaction.user.id, win ? 'gamble_win' : 'gamble_lose', Math.abs(delta), `Gamble ${win ? 'win' : 'loss'}`);

    const newBal = eco.getAccount(interaction.guild.id, interaction.user.id);

    const dice   = ['⚀','⚁','⚂','⚃','⚄','⚅'];
    const d1     = dice[Math.floor(Math.random() * 6)];
    const d2     = dice[Math.floor(Math.random() * 6)];

    return interaction.reply({
      embeds: [new EmbedBuilder()
        .setColor(win ? 0x2ecc71 : 0xe74c3c)
        .setAuthor({ name: 'Pax Blingia  ·  Gamble', iconURL: interaction.guild.iconURL({ dynamic: true }) ?? undefined })
        .setTitle(win ? '🎉  You Won!' : '💀  You Lost!')
        .setDescription(`${d1}  ${d2}\n\n${win
          ? `**+${eco.fmt(amount)} coins** have been added to your wallet!`
          : `**-${eco.fmt(amount)} coins** lost. Better luck next time!`}`)
        .addFields(
          { name: win ? '📈  Profit'    : '📉  Loss',   value: `${eco.fmt(amount)} coins`,    inline: true },
          { name: '👛  New Wallet',                      value: `${eco.fmt(newBal.wallet)} coins`, inline: true },
        )
        .setFooter({ text: '⚔ Pax Blingia  •  ChillSMP  •  Gamble responsibly' })
        .setTimestamp()],
    });
  },
};
