const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'); const os = require('os'); const path = require('path');
const B = require('../backup');

const game = (o = {}) => ({ xp: 500, level: 7, skills: { xpBoost: 1 }, totalQuestions: 40, dailyStreak: 3, achievements: [], studied: {}, ...o });
const storageOf = (g = game()) => ({ [B.GAME_KEY]: JSON.stringify(g), bgmVolume: '0.7' });
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'ho-'));

test('accepts bare game JSON (website export)', () => {
  const r = B.parseSaveText(JSON.stringify(game()));
  assert.equal(r.ok, true); assert.equal(r.game.level, 7);
});
test('accepts phase-1 wrapper without checksum', () => {
  const r = B.parseSaveText(JSON.stringify({ app: 'healers-odyssey', format: 1, storage: storageOf() }));
  assert.equal(r.ok, true); assert.equal(r.checksumOk, null);
});
test('accepts phase-2 wrapper and verifies checksum', () => {
  const r = B.parseSaveText(JSON.stringify(B.wrap(storageOf(), '2.2.0')));
  assert.equal(r.ok, true); assert.equal(r.checksumOk, true);
});
test('rejects a tampered / damaged save by checksum', () => {
  const w = B.wrap(storageOf(), '2.2.0'); w.storage[B.GAME_KEY] = JSON.stringify(game({ xp: 999999 }));
  const r = B.parseSaveText(JSON.stringify(w));
  assert.equal(r.ok, false); assert.equal(r.checksumFailed, true);
});
test('rejects bad input with a readable message', () => {
  for (const bad of ['', '   ', '{not json', '[]', '"x"', JSON.stringify({ hello: 1 }), 'x'.repeat(31 * 1024 * 1024)]) {
    const r = B.parseSaveText(bad); assert.equal(r.ok, false, String(bad).slice(0, 20)); assert.ok(r.error);
  }
});
test('validation catches wrong types and ranges', () => {
  const cases = [{ level: 0 }, { level: 1.5 }, { level: 9999 }, { xp: -5 }, { xp: 'a' }, { skills: [] }, { achievements: {} }, { totalQuestions: NaN }, { dailyStreak: -1 }, { studied: [] }];
  for (const c of cases) assert.equal(B.validateGame(game(c)).ok, false, JSON.stringify(c));
  assert.equal(B.validateGame(game()).ok, true);
  assert.equal(B.validateGame({ xp: 1, level: 1 }).ok, false);   // missing skills
});
test('strips a UTF-8 BOM', () => {
  assert.equal(B.parseSaveText('﻿' + JSON.stringify(game())).ok, true);
});

test('createBackup writes valid files with unique names, list is newest first', () => {
  const d = tmp(); const t = new Date(2026, 10, 27, 10, 0, 0);
  const a = B.createBackup(d, storageOf(), 'auto', 'x', t);
  const b = B.createBackup(d, storageOf(game({ level: 8 })), 'auto', 'x', t);          // same second
  assert.notEqual(a, b);
  const l = B.listBackups(d);
  assert.equal(l.length, 2); assert.equal(l[0].summary.level, 8); assert.ok(l.every((x) => x.valid));
});
test('listBackups flags damaged backups instead of throwing', () => {
  const d = tmp(); const n = B.createBackup(d, storageOf(), 'auto', 'x');
  fs.writeFileSync(path.join(d, n), '{"half');
  const l = B.listBackups(d); assert.equal(l[0].valid, false); assert.ok(l[0].error);
  fs.writeFileSync(path.join(d, 'notes.txt'), 'ignore me'); assert.equal(B.listBackups(d).length, 1);
});
test('prune keeps 12 newest auto + newest per day (30d) + weekly (26w) + 15 manual/safety, deletes the rest', () => {
  const d = tmp(); const now = new Date(2026, 10, 28, 12, 0, 0);
  // 40 automatic backups in the last 2 days (every hour)
  for (let i = 0; i < 40; i++) B.createBackup(d, storageOf(game({ xp: i })), 'auto', 'x', new Date(now.getTime() - i * 3600e3));
  // one per day for 60 days further back
  for (let i = 3; i < 63; i++) B.createBackup(d, storageOf(game({ xp: 1000 + i })), 'auto', 'x', new Date(now.getTime() - i * 86400e3));
  for (let i = 0; i < 20; i++) B.createBackup(d, storageOf(), i % 2 ? 'manual' : 'safety', 'x', new Date(now.getTime() - i * 60e3));
  const before = B.listBackups(d).length;
  const removed = B.pruneBackups(d, now);
  const left = B.listBackups(d);
  assert.equal(before - removed.length, left.length);
  assert.equal(left.filter((b) => b.reason !== 'auto').length, 15);
  const auto = left.filter((b) => b.reason === 'auto');
  assert.ok(auto.length >= 12 && auto.length < 70, 'auto kept: ' + auto.length);
  // newest auto backup always survives
  assert.equal(auto[0].summary.xp, 0);
  // nothing older than 26 weeks except none; day-60 backups beyond 30d keep only weekly ones
  const older = auto.filter((b) => (now - new Date(b.date)) / 86400e3 > 30);
  assert.ok(older.length <= 6, 'weekly only beyond 30 days, got ' + older.length);
});
test('prune never touches non-backup files', () => {
  const d = tmp(); fs.writeFileSync(path.join(d, 'keep.txt'), 'x');
  for (let i = 0; i < 30; i++) B.createBackup(d, storageOf(), 'manual', 'x', new Date(2026, 0, 1, 0, 0, i));
  B.pruneBackups(d); assert.ok(fs.existsSync(path.join(d, 'keep.txt')));
});

function setup() {
  const dir = tmp(); const saveFile = path.join(dir, 'save.json'); const backupDir = path.join(dir, 'backups'); const startup = path.join(dir, 'save.startup-backup.json');
  return { dir, saveFile, backupDir, startup };
}
test('recovery: healthy save loads untouched', () => {
  const s = setup(); B.atomicWrite(s.saveFile, JSON.stringify(B.wrap(storageOf(), 'x')));
  const r = B.loadWithRecovery({ saveFile: s.saveFile, backupDir: s.backupDir, startupBackupFile: s.startup });
  assert.equal(r.recovered, null); assert.equal(JSON.parse(r.storage[B.GAME_KEY]).level, 7);
});
test('recovery: first run (no file) returns nothing, no error', () => {
  const s = setup(); const r = B.loadWithRecovery({ saveFile: s.saveFile, backupDir: s.backupDir, startupBackupFile: s.startup });
  assert.equal(r.storage, null); assert.equal(r.recovered, null); assert.equal(r.problem, undefined);
});
test('recovery: truncated save is restored from newest valid backup and the bad file is kept', () => {
  const s = setup();
  B.createBackup(s.backupDir, storageOf(game({ level: 5 })), 'auto', 'x', new Date(2026, 10, 1));
  B.createBackup(s.backupDir, storageOf(game({ level: 9 })), 'auto', 'x', new Date(2026, 10, 2));
  fs.writeFileSync(s.saveFile, '{"app":"healers-odyssey","storage":{"heal');          // power cut mid-write
  const r = B.loadWithRecovery({ saveFile: s.saveFile, backupDir: s.backupDir, startupBackupFile: s.startup });
  assert.equal(JSON.parse(r.storage[B.GAME_KEY]).level, 9);
  assert.ok(r.recovered && r.recovered.corruptCopy);
  assert.ok(fs.readdirSync(s.dir).some((f) => f.startsWith('save.corrupt-')));
});
test('recovery: skips damaged backups and falls back to the startup copy', () => {
  const s = setup();
  const n = B.createBackup(s.backupDir, storageOf(game({ level: 9 })), 'auto', 'x', new Date(2026, 10, 2)); fs.writeFileSync(path.join(s.backupDir, n), 'garbage');
  B.atomicWrite(s.startup, JSON.stringify(B.wrap(storageOf(game({ level: 6 })), 'x')));
  fs.writeFileSync(s.saveFile, 'garbage');
  const r = B.loadWithRecovery({ saveFile: s.saveFile, backupDir: s.backupDir, startupBackupFile: s.startup });
  assert.equal(JSON.parse(r.storage[B.GAME_KEY]).level, 6);
});
test('recovery: integrity-check failure counts as damaged', () => {
  const s = setup(); B.createBackup(s.backupDir, storageOf(game({ level: 4 })), 'auto', 'x');
  const w = B.wrap(storageOf(game({ level: 12 })), 'x'); w.storage[B.GAME_KEY] = JSON.stringify(game({ level: 99 }));
  fs.writeFileSync(s.saveFile, JSON.stringify(w));
  const r = B.loadWithRecovery({ saveFile: s.saveFile, backupDir: s.backupDir, startupBackupFile: s.startup });
  assert.equal(JSON.parse(r.storage[B.GAME_KEY]).level, 4);
});
test('recovery: nothing usable reports the problem and keeps the damaged file', () => {
  const s = setup(); fs.writeFileSync(s.saveFile, 'garbage');
  const r = B.loadWithRecovery({ saveFile: s.saveFile, backupDir: s.backupDir, startupBackupFile: s.startup });
  assert.equal(r.storage, null); assert.ok(r.problem); assert.ok(r.corruptCopy);
});
test('recovery: leftover .tmp from a crash between write and rename is used', () => {
  const s = setup(); B.atomicWrite(s.saveFile + '.tmp', JSON.stringify(B.wrap(storageOf(game({ level: 11 })), 'x')));
  const r = B.loadWithRecovery({ saveFile: s.saveFile, backupDir: s.backupDir, startupBackupFile: s.startup });
  assert.equal(JSON.parse(r.storage[B.GAME_KEY]).level, 11);
});
