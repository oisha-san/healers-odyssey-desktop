const { app, BrowserWindow, Menu, shell, dialog, ipcMain, protocol, net, session, Tray, Notification, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const { pathToFileURL } = require('url');
const { Readable } = require('stream');
const crypto = require('crypto');

app.setAppUserModelId('com.healersodyssey.app');
if (!app.requestSingleInstanceLock()) { app.quit(); }

// ---------- fixed folders ----------
const DATA_DIR = path.join(app.getPath('documents'), 'HealersOdyssey');
const SAVE_FILE = path.join(DATA_DIR, 'save.json');
const CACHE_DIR = path.join(app.getPath('userData'), 'asset-cache');
const STATE_FILE = path.join(app.getPath('userData'), 'window-state.json');
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(CACHE_DIR, { recursive: true });

// Test hook: HO_TEST_AUTOCONFIRM=1 answers the first button of confirmation dialogs (used only by automated tests)
const confirmBox = (opts) => (process.env.HO_TEST_AUTOCONFIRM ? 0 : dialog.showMessageBoxSync(win, opts));

// ---------- save file: checksum, recovery, automatic backups ----------
const B = require('./backup');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const STARTUP_COPY = path.join(DATA_DIR, 'save.startup-backup.json');
const APP_VERSION = app.getVersion();
fs.mkdirSync(BACKUP_DIR, { recursive: true });

let importing = false;          // blocks the renderer from overwriting a freshly imported/restored save
let current = null;             // the storage object currently in save.json (authority for reloads)
let recoveryNotice = null;
let lastAutoSum = null, lastAutoAt = 0;
const safetyDone = new Set();

const gameOf = (storage) => { try { return storage && storage[B.GAME_KEY] ? JSON.parse(storage[B.GAME_KEY]) : null; } catch { return null; } };
const hasProgress = (g) => !!g && ((g.totalQuestions || 0) > 0 || (g.xp || 0) > 0 || Object.keys(g.studied || {}).length > 0);

(function bootLoad() {
  const r = B.loadWithRecovery({ saveFile: SAVE_FILE, backupDir: BACKUP_DIR, startupBackupFile: STARTUP_COPY });
  current = r.storage;
  if (r.recovered && r.storage) {
    recoveryNotice = r.recovered;
    try { B.atomicWrite(SAVE_FILE, JSON.stringify(B.wrap(r.storage, APP_VERSION), null, 1)); } catch {}
  } else if (r.storage && fs.existsSync(SAVE_FILE)) {
    try { fs.copyFileSync(SAVE_FILE, STARTUP_COPY); } catch {}       // how the save looked when this session began
  }
  if (r.problem) recoveryNotice = { failed: true, reason: r.problem };
  // remember what the newest automatic backup already contains so we don't duplicate it every launch
  const newestAuto = B.listBackups(BACKUP_DIR).find((b) => b.reason === 'auto' && b.valid);
  if (newestAuto) { const p = B.readSave(path.join(BACKUP_DIR, newestAuto.name)); if (p.ok) { lastAutoSum = B.checksum(p.storage); lastAutoAt = new Date(newestAuto.date).getTime(); } }
})();

function safetyCheck(prev, next) {
  const pg = gameOf(prev); if (!hasProgress(pg)) return;
  const ng = gameOf(next);
  const shrank = !ng || ng.level < pg.level || (ng.totalQuestions || 0) < (pg.totalQuestions || 0);
  if (!shrank) return;
  const sum = B.checksum(prev);
  if (safetyDone.has(sum)) return;
  safetyDone.add(sum);
  try { B.createBackup(BACKUP_DIR, prev, 'safety', APP_VERSION); B.pruneBackups(BACKUP_DIR); } catch (e) { console.error('safety backup failed', e); }
}

function writeSave(json) {
  if (importing) return;
  const storage = JSON.parse(json);
  safetyCheck(current, storage);
  B.atomicWrite(SAVE_FILE, JSON.stringify(B.wrap(storage, APP_VERSION), null, 1));
  current = storage;
}

function autoBackup(force) {
  try {
    const g = gameOf(current); if (!hasProgress(g)) return;
    const sum = B.checksum(current);
    if (sum === lastAutoSum) return;
    if (!force && Date.now() - lastAutoAt < 20 * 60 * 1000) return;
    B.createBackup(BACKUP_DIR, current, 'auto', APP_VERSION);
    lastAutoSum = sum; lastAutoAt = Date.now();
    B.pruneBackups(BACKUP_DIR);
  } catch (e) { console.error('auto backup failed', e); }
}

// replace the live save (import / restore). The previous progress is backed up first.
function applyStorage(storage, safetyReason) {
  if (hasProgress(gameOf(current))) { try { B.createBackup(BACKUP_DIR, current, safetyReason, APP_VERSION); B.pruneBackups(BACKUP_DIR); } catch {} }
  importing = true;
  B.atomicWrite(SAVE_FILE, JSON.stringify(B.wrap(storage, APP_VERSION), null, 1));
  current = storage;
  win.webContents.once('did-finish-load', () => { importing = false; });
  win.webContents.session.clearStorageData({ storages: ['localstorage'] }).then(() => win.reload());
}

ipcMain.on('save:load', (e) => { e.returnValue = current ? { exists: true, storage: current } : { exists: false }; });
ipcMain.on('save:write', (e, json) => { try { writeSave(json); e.returnValue = true; } catch (err) { console.error(err); e.returnValue = false; } });
ipcMain.on('save:write-async', (_e, json) => { try { writeSave(json); } catch (err) { console.error(err); } });
ipcMain.on('save:validate', (e, text) => { const r = B.parseSaveText(text); e.returnValue = { ok: r.ok, error: r.error || null }; });

const REASONS = { auto: 'Automatic', manual: 'Manual', safety: 'Safety copy (before progress dropped)', 'pre-import': 'Before import', 'pre-restore': 'Before restore' };
ipcMain.handle('backups:list', () => ({
  folder: BACKUP_DIR, saveFile: SAVE_FILE,
  items: B.listBackups(BACKUP_DIR).map((b) => ({ ...b, label: REASONS[b.reason] || b.reason }))
}));
function manualBackup() {
  if (!current || !hasProgress(gameOf(current))) return { ok: false, error: 'There is no progress to back up yet.' };
  try { const name = B.createBackup(BACKUP_DIR, current, 'manual', APP_VERSION); B.pruneBackups(BACKUP_DIR); return { ok: true, name }; } catch (e) { return { ok: false, error: String(e.message || e) }; }
}
ipcMain.handle('backups:now', () => manualBackup());
ipcMain.handle('backups:openFolder', () => shell.openPath(BACKUP_DIR));
ipcMain.handle('backups:restore', (_e, name) => {
  const item = B.listBackups(BACKUP_DIR).find((b) => b.name === name);
  if (!item) return { ok: false, error: 'That backup no longer exists.' };
  const parsed = B.readSave(path.join(BACKUP_DIR, name));
  if (!parsed.ok) return { ok: false, error: parsed.error };
  const s = B.summary(parsed.game);
  const choice = confirmBox({ type: 'warning', buttons: ['Restore this backup', 'Cancel'], defaultId: 1, cancelId: 1,
    message: s ? `Restore level ${s.level} progress (${s.totalQuestions} questions)?` : 'Restore this backup?',
    detail: `Backup from ${new Date(item.date).toLocaleString()}.\nYour current progress is saved as a "Before restore" backup first, so you can undo this.` });
  if (choice !== 0) return { ok: false, cancelled: true };
  applyStorage(parsed.storage, 'pre-restore');
  return { ok: true };
});

// ---------- offline cache for avatars + music ----------
const CACHE_HOSTS = new Set(['i.imgur.com', 'incompetech.com', 'www.scottbuckley.com.au']);
const inflight = new Map();
const cachePath = (url) => path.join(CACHE_DIR, crypto.createHash('sha1').update(url).digest('hex') + path.extname(new URL(url).pathname));

async function downloadToCache(url) {
  const dest = cachePath(url);
  if (fs.existsSync(dest)) return dest;
  if (inflight.has(url)) return inflight.get(url);
  const p = (async () => {
    const res = await net.fetch(url, { bypassCustomProtocolHandlers: true });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const tmp = dest + '.part';
    await fsp.writeFile(tmp, Buffer.from(await res.arrayBuffer()));
    await fsp.rename(tmp, dest);
    return dest;
  })().finally(() => inflight.delete(url));
  inflight.set(url, p);
  return p;
}

function serveFile(file, req) {
  const size = fs.statSync(file).size;
  const type = file.endsWith('.mp3') ? 'audio/mpeg' : file.endsWith('.png') ? 'image/png' : 'application/octet-stream';
  const range = req.headers.get('range');
  const m = range && /bytes=(\d*)-(\d*)/.exec(range);
  if (m) {
    const start = m[1] ? parseInt(m[1], 10) : Math.max(0, size - parseInt(m[2], 10));
    const end = m[1] && m[2] ? Math.min(parseInt(m[2], 10), size - 1) : size - 1;
    return new Response(Readable.toWeb(fs.createReadStream(file, { start, end })), {
      status: 206, headers: { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': String(end - start + 1), 'Content-Range': `bytes ${start}-${end}/${size}` } });
  }
  return new Response(Readable.toWeb(fs.createReadStream(file)), { status: 200, headers: { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': String(size) } });
}

function registerCacheProtocol() {
  protocol.handle('https', async (req) => {
    const u = new URL(req.url);
    if (!CACHE_HOSTS.has(u.hostname)) return net.fetch(req, { bypassCustomProtocolHandlers: true });
    const file = cachePath(req.url);
    if (fs.existsSync(file)) return serveFile(file, req);
    downloadToCache(req.url).catch(() => {});                 // fill the cache in the background
    try { return await net.fetch(req, { bypassCustomProtocolHandlers: true }); }  // play/show live meanwhile
    catch { return new Response('offline', { status: 503 }); }
  });
}

async function prefetch(urls, label) {
  const todo = urls.filter((u) => !fs.existsSync(cachePath(u)));
  if (!todo.length) { dialog.showMessageBox({ message: `${label}: everything is already saved for offline use.` }); return; }
  let ok = 0, fail = 0;
  for (const u of todo) { try { await downloadToCache(u); ok++; } catch { fail++; } }
  dialog.showMessageBox({ message: `${label}: saved ${ok} file(s) for offline use${fail ? `, ${fail} failed (check your connection)` : ''}.` });
}
const manifest = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'assets-manifest.json'), 'utf8')); } catch { return { images: [], music: [] }; } })();

// ---------- desktop settings, tray, reminders, updates ----------
const L = require('./desktop-logic');
const SETTINGS_FILE = path.join(DATA_DIR, 'desktop-settings.json');
let settings = (() => { try { return L.mergeSettings(JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'))); } catch { return L.mergeSettings(null); } })();
const saveSettings = () => { try { B.atomicWrite(SETTINGS_FILE, JSON.stringify(settings, null, 1)); } catch {} };
let status = { due: 0, mistakes: 0 }, lastNotified = 0, tray = null, quitting = false;

function showWindow() { if (!win) return; if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
function updateTray() {
  if (!tray) return;
  try {
    tray.setToolTip(L.trayTooltip(status.due));
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: "Open Healer's Odyssey", click: showWindow },
      { label: status.due > 0 ? `${status.due} review${status.due === 1 ? '' : 's'} due` : 'No reviews due', enabled: false },
      { type: 'separator' },
      { label: 'Check for updates', click: () => checkForUpdates(true) },
      { label: 'Quit', click: () => app.quit() }
    ]));
  } catch {}
}
function createTray() {
  try {
    const img = nativeImage.createFromPath(path.join(__dirname, 'build', 'icon.png')).resize({ width: 16, height: 16 });
    tray = new Tray(img); tray.on('click', showWindow); updateTray();
  } catch { tray = null; }          // some Linux desktops have no tray; everything else keeps working
}
function maybeNotify() {
  const focused = !!(win && win.isVisible() && !win.isMinimized() && win.isFocused());
  if (!L.shouldNotify({ due: status.due, enabled: settings.reminders, windowFocused: focused, lastNotified, now: Date.now() })) return;
  if (!Notification.isSupported()) return;
  lastNotified = Date.now();
  const t = L.reminderText(status.due, status.mistakes);
  const n = new Notification({ title: t.title, body: t.body, icon: path.join(__dirname, 'build', 'icon.png') });
  n.on('click', () => { showWindow(); win && win.webContents.executeJavaScript("window.HO_showView && window.HO_showView('study')").catch(() => {}); });
  n.show();
}
ipcMain.on('desktop:status', (_e, s) => { if (s && Number.isFinite(s.due)) { status = { due: s.due, mistakes: Number(s.mistakes) || 0 }; updateTray(); maybeNotify(); } });
ipcMain.handle('desktop:getSettings', () => ({ ...settings, version: APP_VERSION, packaged: app.isPackaged, portable: !!process.env.PORTABLE_EXECUTABLE_DIR, tray: !!tray }));
ipcMain.handle('desktop:setSettings', (_e, patch) => { settings = L.mergeSettings({ ...settings, ...patch }); saveSettings(); return settings; });
ipcMain.handle('desktop:checkUpdates', () => checkForUpdates(true));
ipcMain.handle('desktop:testReminder', () => { if (Notification.isSupported()) { const t = L.reminderText(Math.max(status.due, 1), status.mistakes); new Notification({ title: t.title, body: t.body + ' (test)' }).show(); return true; } return false; });

// Updates: NSIS installs update from GitHub Releases (latest.yml); the portable build just opens the releases page.
let updater = null; try { updater = require('electron-updater').autoUpdater; } catch {}
let manualCheck = false;
function setupUpdater() {
  if (!updater || !app.isPackaged || process.env.PORTABLE_EXECUTABLE_DIR) return;
  updater.autoDownload = false; updater.autoInstallOnAppQuit = true;
  updater.on('update-available', (info) => {
    const r = dialog.showMessageBoxSync(win, { type: 'info', buttons: ['Download update', 'Later'], defaultId: 0, cancelId: 1, message: `Version ${info.version} is available`, detail: `You have ${APP_VERSION}. Your progress is backed up automatically before installing.` });
    if (r === 0) updater.downloadUpdate().catch(() => {});
  });
  updater.on('update-not-available', () => { if (manualCheck) dialog.showMessageBox(win, { message: `You're up to date (version ${APP_VERSION}).` }); manualCheck = false; });
  updater.on('update-downloaded', (info) => {
    const r = dialog.showMessageBoxSync(win, { type: 'question', buttons: ['Restart and install', 'Install when I quit'], defaultId: 0, cancelId: 1, message: `Version ${info.version} is ready` });
    if (r === 0) { autoBackup(true); quitting = true; updater.quitAndInstall(); }
  });
  updater.on('error', (err) => { if (manualCheck) dialog.showMessageBox(win, { type: 'warning', message: 'Could not check for updates', detail: String(err && err.message || err).slice(0, 300) }); manualCheck = false; });
}
async function checkForUpdates(manual) {
  manualCheck = !!manual;
  if (process.env.PORTABLE_EXECUTABLE_DIR) { if (manual) { const u = L.releasesUrl(require('./package.json')); if (u) shell.openExternal(u); } return { portable: true }; }
  if (!updater || !app.isPackaged) { if (manual) dialog.showMessageBox(win, { message: 'Updates work in the installed app.', detail: 'This is a development run.' }); return { dev: true }; }
  try { await updater.checkForUpdates(); return { ok: true }; } catch (e) { if (manual) dialog.showMessageBox(win, { type: 'warning', message: 'Could not check for updates', detail: String(e && e.message || e).slice(0, 300) }); return { ok: false }; }
}

// ---------- window ----------
let win;
function loadState() { try { return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); } catch { return {}; } }
function createWindow() {
  const st = loadState();
  win = new BrowserWindow({
    width: st.width || 1360, height: st.height || 860, x: st.x, y: st.y, minWidth: 900, minHeight: 600,
    backgroundColor: '#0e1014', title: "Healer's Odyssey", autoHideMenuBar: true,
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, webSecurity: false, backgroundThrottling: false }
  });
  if (st.maximized) win.maximize();
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); } });
  win.on('close', (e) => {
    if (settings.trayOnClose && tray && !quitting) { e.preventDefault(); win.hide(); return; }     // keep running in the tray
    try { win.webContents.send('save:flush'); const b = win.getNormalBounds(); fs.writeFileSync(STATE_FILE, JSON.stringify({ ...b, maximized: win.isMaximized() })); } catch {}
  });
}

function importFromFile() {
  const files = dialog.showOpenDialogSync(win, { title: 'Import progress', filters: [{ name: 'Progress export', extensions: ['json', 'txt'] }], properties: ['openFile'] });
  if (!files) return;
  let parsed;
  try { parsed = B.parseSaveText(fs.readFileSync(files[0], 'utf8')); } catch (err) { parsed = { ok: false, error: String(err.message || err) }; }
  if (!parsed.ok) { dialog.showErrorBox('Import failed', parsed.error); return; }
  if (!parsed.game) { dialog.showErrorBox('Import failed', 'This file has settings but no game progress.'); return; }
  const ok = confirmBox({ type: 'warning', buttons: ['Import (replace current progress)', 'Cancel'], defaultId: 1, cancelId: 1,
    message: `Import level ${parsed.game.level} progress?`, detail: 'Your current progress will be replaced. It is saved first as a "Before import" backup, so you can undo this from Settings → Backups.' });
  if (ok !== 0) return;
  applyStorage(parsed.storage, 'pre-import');
}

function buildMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'File', submenu: [
      { label: 'Import progress from file…', click: importFromFile },
      { label: 'Backups & restore…', click: () => win.webContents.executeJavaScript("window.HO_openSettingsTab && window.HO_openSettingsTab('backup')") },
      { label: 'Back up now', click: () => { const r = manualBackup(); dialog.showMessageBox(win, { message: r.ok ? 'Backup created.' : r.error }); } },
      { label: 'Open save folder', click: () => shell.openPath(DATA_DIR) },
      { label: 'Check for updates…', click: () => checkForUpdates(true) },
      { type: 'separator' },
      { label: 'Save images for offline use', click: () => prefetch(manifest.images, 'Images') },
      { label: `Save all music for offline use (${manifest.music.length} tracks, large download)`, click: () => {
          if (dialog.showMessageBoxSync(win, { type: 'question', buttons: ['Download', 'Cancel'], defaultId: 1, cancelId: 1, message: 'Download all music?', detail: 'This can be several hundred MB. Tracks you play are saved automatically anyway.' }) === 0) prefetch(manifest.music, 'Music');
        } },
      { type: 'separator' }, { role: 'quit' } ] },
    { role: 'editMenu' },
    { label: 'View', submenu: [{ role: 'reload' }, { role: 'togglefullscreen' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'toggleDevTools' }] }
  ]));
}

app.on('second-instance', showWindow);
app.whenReady().then(() => {
  registerCacheProtocol();
  buildMenu();
  createWindow();
  createTray();
  setupUpdater();
  setTimeout(() => checkForUpdates(false), 20 * 1000);
  setTimeout(() => prefetch0(), 4000);
  win.webContents.once('did-finish-load', () => {
    if (recoveryNotice && recoveryNotice.failed) dialog.showMessageBox(win, { type: 'error', message: 'Your save file could not be read', detail: recoveryNotice.reason + '\n\nNo usable backup was found. The damaged file was kept in ' + DATA_DIR });
    else if (recoveryNotice) dialog.showMessageBox(win, { type: 'warning', message: 'Your save file was damaged and has been restored', detail: `Restored from: ${recoveryNotice.from}\nReason: ${recoveryNotice.reason}\nThe damaged file was kept next to your save for reference.` });
  });
  setTimeout(() => autoBackup(true), 25 * 1000);          // first backup shortly after launch
  setInterval(() => autoBackup(false), 5 * 60 * 1000);
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
// quietly save the 11 small avatar images after launch
async function prefetch0() { for (const u of manifest.images) { try { await downloadToCache(u); } catch {} } }
app.on('before-quit', () => { quitting = true; autoBackup(true); });
app.on('window-all-closed', () => app.quit());
