// Runs before the app's own scripts. Mirrors localStorage <-> a real save file and exposes a small desktop API.
const { ipcRenderer, contextBridge } = require('electron');

try {
  const saved = ipcRenderer.sendSync('save:load');      // { exists, storage } - authority is the main process (save.json + recovery)
  if (saved && saved.exists && saved.storage) {
    localStorage.clear();
    for (const [k, v] of Object.entries(saved.storage)) localStorage.setItem(k, v);
  }
} catch (e) { console.error('Could not restore save file:', e); }

function snapshot() {
  const storage = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); storage[k] = localStorage.getItem(k); }
  return storage;
}
let last = '';
function flush(sync) {
  try {
    const s = JSON.stringify(snapshot());
    if (s === last) return;
    last = s;
    sync ? ipcRenderer.sendSync('save:write', s) : ipcRenderer.send('save:write-async', s);
  } catch (e) { console.error('Could not write save file:', e); }
}
// Only start mirroring after the first restore, so an empty first run never overwrites a good file.
last = JSON.stringify(snapshot());
setInterval(() => flush(false), 1000);
window.addEventListener('beforeunload', () => flush(true));
ipcRenderer.on('save:flush', () => flush(true));

contextBridge.exposeInMainWorld('desktop', {
  isDesktop: true,
  listBackups: () => ipcRenderer.invoke('backups:list'),
  backupNow: () => ipcRenderer.invoke('backups:now'),
  openBackupFolder: () => ipcRenderer.invoke('backups:openFolder'),
  restoreBackup: (name) => ipcRenderer.invoke('backups:restore', name),
  validateSave: (text) => ipcRenderer.sendSync('save:validate', text),
  reportStatus: (s) => ipcRenderer.send('desktop:status', s),
  getSettings: () => ipcRenderer.invoke('desktop:getSettings'),
  setSettings: (p) => ipcRenderer.invoke('desktop:setSettings', p),
  checkUpdates: () => ipcRenderer.invoke('desktop:checkUpdates'),
  testReminder: () => ipcRenderer.invoke('desktop:testReminder')
});
