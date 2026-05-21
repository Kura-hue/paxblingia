// src/utils/embeds.js
// ═══════════════════════════════════════════════════
//   Pax Blingia  •  Brand Design System
//
//   Gold   #F5C518  primary
//   Amber  #E8A020  secondary / announce
//   Black  #111111  dark accent
//   ─────────────────────────────────────────────
//   Success  #2ecc71    Error  #e74c3c
//   Warn     #f39c12    Info   #5dade2
//   Mod      #8e44ad
// ═══════════════════════════════════════════════════

const { EmbedBuilder } = require('discord.js');

const COLORS = {
  guild:   0xF5C518,
  accent:  0xE8A020,
  success: 0x2ecc71,
  error:   0xe74c3c,
  warn:    0xf39c12,
  info:    0x5dade2,
  mod:     0x8e44ad,
};

const FOOTER_TEXT = '⚔ Pax Blingia  •  ChillSMP';

// ── Divider line used between sections ──────────────────────────
const DIV = { name: '\u200B', value: '▬'.repeat(32), inline: false };

// ── Base builder ─────────────────────────────────────────────────
function base(color) {
  return new EmbedBuilder()
    .setColor(color)
    .setFooter({ text: FOOTER_TEXT })
    .setTimestamp();
}

// ── Quick embed factories ─────────────────────────────────────────

function guild(title, description) {
  return base(COLORS.guild)
    .setTitle(`🏰  ${title}`)
    .setDescription(description);
}

function success(title, description) {
  return base(COLORS.success)
    .setTitle(`✅  ${title}`)
    .setDescription(description);
}

function error(title, description) {
  return base(COLORS.error)
    .setTitle(`❌  ${title}`)
    .setDescription(description);
}

function warn(title, description) {
  return base(COLORS.warn)
    .setTitle(`⚠️  ${title}`)
    .setDescription(description);
}

function info(title, description) {
  return base(COLORS.info)
    .setTitle(`ℹ️  ${title}`)
    .setDescription(description);
}

// ── Moderation log embed ──────────────────────────────────────────
function modLog({ action, emoji, target, moderator, reason, caseNumber, extra, extraLabel }) {
  const e = base(COLORS.mod)
    .setTitle(`${emoji}  ${action}  ·  Case #${caseNumber}`)
    .setThumbnail(target.displayAvatarURL({ dynamic: true }))
    .setDescription(`**Reason:** ${reason || 'No reason provided'}`)
    .addFields(
      DIV,
      { name: '🎯  Target',    value: `${target.tag}\n\`${target.id}\``,       inline: true },
      { name: '🔨  Moderator', value: `${moderator.tag}\n\`${moderator.id}\``, inline: true },
    );
  if (extra && extraLabel) e.addFields({ name: `📌  ${extraLabel}`, value: extra, inline: true });
  return e;
}

module.exports = { success, error, warn, info, guild, modLog, COLORS, base, DIV };
