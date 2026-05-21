// src/index.js
// ═══════════════════════════════════════════════════
//   Pax Blingia Bot  •  ChillSMP
//   Start:  npm start  |  Dev: npm run dev
// ═══════════════════════════════════════════════════
require('dotenv').config();

const { Client, Collection, GatewayIntentBits, Partials } = require('discord.js');
const { DisTube }   = require('distube');
const { YtDlpPlugin } = require('@distube/yt-dlp');
const path   = require('path');
const fs     = require('fs');
const logger = require('./utils/logger');
const { registerDistubeEvents } = require('./events/distube');

if (!process.env.BOT_TOKEN) { logger.error('BOT_TOKEN missing.'); process.exit(1); }
if (!process.env.CLIENT_ID) { logger.error('CLIENT_ID missing.'); process.exit(1); }

// ── Client ────────────────────────────────────────
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.GuildMember, Partials.User],
});

// ── DisTube (music) ───────────────────────────────
client.distube = new DisTube(client, {
  plugins: [new YtDlpPlugin({ update: false })],
  emitNewSongOnly: true,
  joinNewVoiceChannel: true,
  nsfw: false,
});
registerDistubeEvents(client.distube);

// ── Commands ──────────────────────────────────────
client.commands = new Collection();
const cmdRoot   = path.join(__dirname, 'commands');
for (const dir of fs.readdirSync(cmdRoot)) {
  for (const file of fs.readdirSync(path.join(cmdRoot, dir)).filter(f => f.endsWith('.js'))) {
    const cmd = require(path.join(cmdRoot, dir, file));
    if ('data' in cmd && 'execute' in cmd) {
      client.commands.set(cmd.data.name, cmd);
      logger.debug(`Loaded: /${cmd.data.name}`);
    }
  }
}
logger.info(`✔  ${client.commands.size} commands loaded`);

// ── Events ────────────────────────────────────────
const evtRoot = path.join(__dirname, 'events');
for (const file of fs.readdirSync(evtRoot).filter(f => f.endsWith('.js') && f !== 'distube.js')) {
  const evt = require(path.join(evtRoot, file));
  evt.once
    ? client.once(evt.name, (...a) => evt.execute(...a))
    : client.on(evt.name,   (...a) => evt.execute(...a));
}

// ── Safety ────────────────────────────────────────
process.on('unhandledRejection', e => logger.error('Unhandled rejection:', e));
process.on('uncaughtException',  e => logger.error('Uncaught exception:',  e));

client.login(process.env.BOT_TOKEN).catch(e => { logger.error('Login failed:', e.message); process.exit(1); });
