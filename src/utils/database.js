// src/utils/database.js
const fs   = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '../../data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

function load(guildId) {
  const file = path.join(DATA_DIR, `${guildId}.json`);
  if (!fs.existsSync(file)) return defaultStructure();
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch { return defaultStructure(); }
}

function save(guildId, data) {
  const file = path.join(DATA_DIR, `${guildId}.json`);
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
}

function update(guildId, mutator) {
  const data = load(guildId);
  mutator(data);
  save(guildId, data);
}

function uid() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

function defaultStructure() {
  return {
    settings: {
      modLogChannel:       null,
      announcementChannel: null,
      generalChannel:      null,
      prefix:              '!',
      motd:                'Welcome to **Pax Blingia**! ⚔ Represent the guild with pride on ChillSMP.',
    },
    warnings:     {},
    mutes:        {},
    bans:         {},
    cases:        [],
    members:      {},
    guildEvents:  [],
    announcements:[],
    // { userId: { wallet, bank, lastDaily, lastWeekly, lastWork, streak, transactions[] } }
    economy:      {},
  };
}

module.exports = { load, save, update, uid };
