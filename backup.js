// Save integrity + backups. Pure Node (no Electron) so it can be unit-tested.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const GAME_KEY = 'healersOdysseySave_v11';
const FORMAT = 2;            // save.json wrapper format (1 = phase 1, no checksum)
const SCHEMA = 11;           // matches GAME_KEY version

// ---------- checksum / wrapper ----------
const checksum = (storage) => crypto.createHash('sha256').update(JSON.stringify(storage)).digest('hex');

function wrap(storage, appVersion, now = new Date()) {
  return { app: 'healers-odyssey', format: FORMAT, schema: SCHEMA, appVersion, savedAt: now.toISOString(), checksum: checksum(storage), storage };
}

// ---------- validation ----------
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function validateGame(g) {
  const errors = [];
  if (!isObj(g)) return { ok: false, errors: ['Save is not an object'] };
  for (const k of ['xp', 'level', 'skills']) if (g[k] === undefined) errors.push(`Missing "${k}"`);
  if (g.xp !== undefined && !(isNum(g.xp) && g.xp >= 0)) errors.push('"xp" must be a number >= 0');
  if (g.level !== undefined && !(Number.isInteger(g.level) && g.level >= 1 && g.level <= 500)) errors.push('"level" must be a whole number 1-500');
  for (const k of ['skillPoints', 'totalQuestions', 'totalReviewsCompleted', 'dailyStreak', 'longestStreak', 'streakFreezes', 'prestigeLevel', 'totalStudyMinutes', 'focusSessionsCompleted'])
    if (g[k] !== undefined && !(isNum(g[k]) && g[k] >= 0)) errors.push(`"${k}" must be a number >= 0`);
  for (const k of ['skills', 'studied', 'studyHeatmap', 'studyNotes', 'quizHistory', 'questionStats', 'customTopics', 'bossBattleResults', 'weeklyStats', 'personalRecords', 'monthlyTaskProgress'])
    if (g[k] !== undefined && !isObj(g[k])) errors.push(`"${k}" must be an object`);
  for (const k of ['achievements', 'questLog', 'dailyTasks', 'monthlyTasks'])
    if (g[k] !== undefined && !Array.isArray(g[k])) errors.push(`"${k}" must be a list`);
  return { ok: errors.length === 0, errors };
}

// Accepts: a save.json wrapper (format 1 or 2), or the bare game JSON (website export / Import-Export box).
function parseSaveText(text) {
  const MAX = 30 * 1024 * 1024;
  if (typeof text !== 'string' || !text.trim()) return { ok: false, error: 'The file is empty.' };
  if (text.length > MAX) return { ok: false, error: 'The file is too large to be a Healer\'s Odyssey save.' };
  let j;
  try { j = JSON.parse(text.replace(/^﻿/, '')); } catch { return { ok: false, error: 'The file is not valid JSON (it may be cut off or damaged).' }; }
  let storage, checksumOk = null;
  if (isObj(j) && isObj(j.storage)) {
    storage = j.storage;
    for (const [k, v] of Object.entries(storage)) if (typeof v !== 'string') return { ok: false, error: `Entry "${k}" is damaged.` };
    if (j.checksum) { checksumOk = j.checksum === checksum(storage); if (!checksumOk) return { ok: false, error: 'The save file failed its integrity check (it was changed or damaged).', checksumFailed: true }; }
  } else if (isObj(j) && j.xp !== undefined) {
    storage = { [GAME_KEY]: JSON.stringify(j) };
  } else return { ok: false, error: 'This does not look like a Healer\'s Odyssey save.' };

  if (storage[GAME_KEY] === undefined) return { ok: true, storage, game: null, checksumOk };  // fresh profile with settings only
  let game;
  try { game = JSON.parse(storage[GAME_KEY]); } catch { return { ok: false, error: 'The game data inside the save is damaged.' }; }
  const v = validateGame(game);
  if (!v.ok) return { ok: false, error: 'Save data failed validation: ' + v.errors.slice(0, 3).join('; ') };
  return { ok: true, storage, game, checksumOk };
}

const summary = (game) => game ? { level: game.level, xp: game.xp, totalQuestions: game.totalQuestions || 0, streak: game.dailyStreak || 0 } : null;

// ---------- files ----------
function atomicWrite(file, text) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, text);
  fs.renameSync(tmp, file);
}
function readSave(file) {
  try { return parseSaveText(fs.readFileSync(file, 'utf8')); } catch (e) { return { ok: false, error: 'Could not read file: ' + e.message, missing: e.code === 'ENOENT' }; }
}

// ---------- backups ----------
const pad = (n, l = 2) => String(n).padStart(l, '0');
const stamp = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
const NAME_RE = /^backup-(\d{8})-(\d{6})-([a-z-]+)\.json$/;

function createBackup(dir, storage, reason, appVersion, now = new Date()) {
  fs.mkdirSync(dir, { recursive: true });
  let name = `backup-${stamp(now)}-${reason}.json`;
  while (fs.existsSync(path.join(dir, name))) { now = new Date(now.getTime() + 1000); name = `backup-${stamp(now)}-${reason}.json`; }
  atomicWrite(path.join(dir, name), JSON.stringify(wrap(storage, appVersion, now), null, 1));
  return name;
}

function listBackups(dir) {
  let files; try { files = fs.readdirSync(dir); } catch { return []; }
  const out = [];
  for (const f of files) {
    const m = NAME_RE.exec(f); if (!m) continue;
    const d = m[1], t = m[2];
    const date = new Date(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6, 8), +t.slice(0, 2), +t.slice(2, 4), +t.slice(4, 6));
    const full = path.join(dir, f);
    const parsed = readSave(full);
    out.push({ name: f, date: date.toISOString(), reason: m[3], size: fs.statSync(full).size, valid: parsed.ok, summary: parsed.ok ? summary(parsed.game) : null, error: parsed.ok ? null : parsed.error });
  }
  return out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.name.localeCompare(a.name)));
}

// keep: newest 12 auto, newest auto of each of the last 30 days, newest auto of each of the last 26 weeks, newest 15 manual/safety.
function pruneBackups(dir, now = new Date()) {
  const all = listBackups(dir);
  const keep = new Set();
  const auto = all.filter((b) => b.reason === 'auto');
  const other = all.filter((b) => b.reason !== 'auto');
  auto.slice(0, 12).forEach((b) => keep.add(b.name));
  const seenDay = new Set(), seenWeek = new Set();
  for (const b of auto) {                       // newest first, so first per bucket is the newest
    const d = new Date(b.date), ageDays = (now - d) / 86400000;
    const day = d.toDateString();
    if (ageDays <= 30 && !seenDay.has(day)) { seenDay.add(day); keep.add(b.name); }
    const wk = Math.floor(d.getTime() / (7 * 86400000));
    if (ageDays <= 182 && !seenWeek.has(wk)) { seenWeek.add(wk); keep.add(b.name); }
  }
  other.slice(0, 15).forEach((b) => keep.add(b.name));
  const removed = [];
  for (const b of all) if (!keep.has(b.name)) { try { fs.unlinkSync(path.join(dir, b.name)); removed.push(b.name); } catch {} }
  return removed;
}

// ---------- startup load with automatic recovery ----------
function loadWithRecovery({ saveFile, backupDir, startupBackupFile }) {
  const first = readSave(saveFile);
  if (first.ok) return { storage: first.storage, recovered: null };
  if (first.missing) {
    const tmp = readSave(saveFile + '.tmp');                  // crash between write and rename
    if (tmp.ok) return { storage: tmp.storage, recovered: { from: path.basename(saveFile) + '.tmp', reason: 'An unfinished save was recovered.' } };
    return { storage: null, recovered: null };
  }
  // exists but unreadable / failed integrity -> keep evidence, then recover
  let corruptName = null;
  try { corruptName = `save.corrupt-${stamp(new Date())}.json`; fs.copyFileSync(saveFile, path.join(path.dirname(saveFile), corruptName)); } catch {}
  const candidates = listBackups(backupDir).filter((b) => b.valid).map((b) => ({ file: path.join(backupDir, b.name), label: b.name, date: b.date }));
  if (startupBackupFile && fs.existsSync(startupBackupFile)) candidates.push({ file: startupBackupFile, label: path.basename(startupBackupFile), date: null });
  for (const c of candidates) {
    const r = readSave(c.file);
    if (r.ok) return { storage: r.storage, recovered: { from: c.label, date: c.date, reason: first.error, corruptCopy: corruptName } };
  }
  return { storage: null, recovered: null, problem: first.error, corruptCopy: corruptName };
}

module.exports = { GAME_KEY, FORMAT, SCHEMA, checksum, wrap, validateGame, parseSaveText, summary, atomicWrite, readSave, createBackup, listBackups, pruneBackups, loadWithRecovery, stamp };
