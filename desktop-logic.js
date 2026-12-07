// Pure decision logic for the desktop shell (unit-tested; no Electron here).
const DEFAULTS = { trayOnClose: false, reminders: true };
const REMINDER_GAP_MS = 6 * 60 * 60 * 1000;    // at most one reminder every 6 hours

function mergeSettings(raw) {
  const s = { ...DEFAULTS };
  if (raw && typeof raw === 'object') for (const k of Object.keys(DEFAULTS)) if (typeof raw[k] === 'boolean') s[k] = raw[k];
  return s;
}

// Notify only when reviews are due, the player is not looking at the app, and we have not nagged recently.
function shouldNotify({ due, enabled, windowFocused, lastNotified, now }) {
  if (!enabled || !(due > 0) || windowFocused) return false;
  return !lastNotified || now - lastNotified >= REMINDER_GAP_MS;
}

function reminderText(due, mistakes = 0) {
  const body = `${due} review${due === 1 ? '' : 's'} due` + (mistakes ? ` · ${mistakes} in your Mistake Notebook` : '');
  return { title: "Healer's Odyssey", body };
}

function trayTooltip(due) { return due > 0 ? `Healer's Odyssey — ${due} review${due === 1 ? '' : 's'} due` : "Healer's Odyssey"; }

// Which releases page to open for portable builds (they cannot self-update).
function releasesUrl(pkg) {
  const p = pkg && pkg.build && pkg.build.publish;
  const pub = Array.isArray(p) ? p[0] : p;
  return pub && pub.owner && pub.repo ? `https://github.com/${pub.owner}/${pub.repo}/releases/latest` : null;
}

module.exports = { DEFAULTS, REMINDER_GAP_MS, mergeSettings, shouldNotify, reminderText, trayTooltip, releasesUrl };
