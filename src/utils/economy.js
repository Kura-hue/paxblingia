// src/utils/economy.js
const db = require('./database');

const DAILY_AMOUNT  = 200;
const WEEKLY_AMOUNT = 1000;
const DAILY_MS      = 24 * 60 * 60 * 1000;
const WEEKLY_MS     = 7  * 24 * 60 * 60 * 1000;
const WORK_MS       = 60 * 60 * 1000;

/** Return a fresh account skeleton */
function blankAccount() {
  return { wallet: 0, bank: 0, lastDaily: null, lastWeekly: null, lastWork: null, streak: 0, transactions: [] };
}

/** Ensure economy map exists and user has an account; return fresh read from disk */
function getAccount(guildId, userId) {
  db.update(guildId, d => {
    if (!d.economy) d.economy = {};
    if (!d.economy[userId]) d.economy[userId] = blankAccount();
    // Back-fill any missing fields from older saves
    const a = d.economy[userId];
    if (a.lastWork    === undefined) a.lastWork  = null;
    if (a.streak      === undefined) a.streak    = 0;
    if (!Array.isArray(a.transactions)) a.transactions = [];
  });
  return db.load(guildId).economy[userId];
}

/** Add (or subtract) from wallet — wallet never goes below 0 */
function addWallet(guildId, userId, amount) {
  db.update(guildId, d => {
    if (!d.economy)         d.economy         = {};
    if (!d.economy[userId]) d.economy[userId] = blankAccount();
    d.economy[userId].wallet = Math.max(0, (d.economy[userId].wallet ?? 0) + amount);
  });
}

/** Add (or subtract) from bank — bank never goes below 0 */
function addBank(guildId, userId, amount) {
  db.update(guildId, d => {
    if (!d.economy)         d.economy         = {};
    if (!d.economy[userId]) d.economy[userId] = blankAccount();
    d.economy[userId].bank = Math.max(0, (d.economy[userId].bank ?? 0) + amount);
  });
}

/** Prepend a transaction record (keeps last 20) */
function logTransaction(guildId, userId, type, amount, note) {
  db.update(guildId, d => {
    if (!d.economy?.[userId]) return;
    const acc = d.economy[userId];
    if (!Array.isArray(acc.transactions)) acc.transactions = [];
    acc.transactions.unshift({ type, amount, note, at: new Date().toISOString() });
    acc.transactions = acc.transactions.slice(0, 20);
  });
}

/** Sorted leaderboard [{userId, total, wallet, bank}] */
function getLeaderboard(guildId) {
  const data = db.load(guildId);
  if (!data.economy) return [];
  return Object.entries(data.economy)
    .map(([userId, a]) => ({
      userId,
      total:  (a.wallet ?? 0) + (a.bank ?? 0),
      wallet:  a.wallet ?? 0,
      bank:    a.bank   ?? 0,
    }))
    .sort((a, b) => b.total - a.total);
}

/** Comma-format a number */
function fmt(n) { return Number(n ?? 0).toLocaleString(); }

module.exports = {
  getAccount, addWallet, addBank, logTransaction, getLeaderboard, fmt, blankAccount,
  DAILY_AMOUNT, WEEKLY_AMOUNT, DAILY_MS, WEEKLY_MS, WORK_MS,
};
