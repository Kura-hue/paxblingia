// src/utils/permissions.js
const embeds = require('./embeds');
const db     = require('./database');

const RANKS = { Owner: 4, Officer: 3, Member: 2, Recruit: 1 };

function requirePermissions(interaction, perms) {
  const missing = interaction.member.permissions.missing(perms);
  if (missing.length) {
    interaction.reply({ embeds: [embeds.error('Missing Permissions', `You need: \`${missing.join(', ')}\``)], ephemeral: true });
    return false;
  }
  return true;
}

function botHasPermissions(interaction, perms) {
  const missing = interaction.guild.members.me.permissions.missing(perms);
  if (missing.length) {
    interaction.reply({ embeds: [embeds.error('Bot Missing Permissions', `I need: \`${missing.join(', ')}\``)], ephemeral: true });
    return false;
  }
  return true;
}

function canModerate(interaction, targetMember) {
  if (!targetMember.manageable) {
    interaction.reply({ embeds: [embeds.error('Cannot Moderate', 'I cannot moderate that member — they have a higher role than me.')], ephemeral: true });
    return false;
  }
  if (targetMember.roles.highest.position >= interaction.member.roles.highest.position) {
    interaction.reply({ embeds: [embeds.error('Cannot Moderate', 'You cannot moderate someone with an equal or higher role.')], ephemeral: true });
    return false;
  }
  return true;
}

/**
 * Require the caller to be at least `minRank` in the guild roster.
 * Discord Admins always pass regardless of roster rank.
 */
function requireGuildRank(interaction, minRank) {
  // Discord admins bypass roster rank checks
  if (interaction.member.permissions.has('Administrator')) return true;

  const data   = db.load(interaction.guild.id);
  const member = data.members[interaction.user.id];
  const rank   = RANKS[member?.rank] ?? 0;

  if (rank < RANKS[minRank]) {
    interaction.reply({
      embeds: [embeds.error('Guild Permission Denied', `You need to be at least **${minRank}** in Pax Blingia to do this.`)],
      ephemeral: true,
    });
    return false;
  }
  return true;
}

module.exports = { requirePermissions, botHasPermissions, canModerate, requireGuildRank, RANKS };
