const test = require('node:test');
const assert = require('node:assert');
const L = require('../desktop-logic');
const H = 3600000;

test('settings merge keeps only known booleans', () => {
  assert.deepStrictEqual(L.mergeSettings(null), { trayOnClose: false, reminders: true });
  assert.deepStrictEqual(L.mergeSettings({ trayOnClose: true, reminders: 'yes', junk: 1 }), { trayOnClose: true, reminders: true });
});
test('reminder fires only when due, enabled, unfocused', () => {
  const base = { due: 3, enabled: true, windowFocused: false, lastNotified: 0, now: 100 * H };
  assert.strictEqual(L.shouldNotify(base), true);
  assert.strictEqual(L.shouldNotify({ ...base, due: 0 }), false);
  assert.strictEqual(L.shouldNotify({ ...base, enabled: false }), false);
  assert.strictEqual(L.shouldNotify({ ...base, windowFocused: true }), false);
});
test('reminder is rate limited to once per 6 hours', () => {
  const base = { due: 2, enabled: true, windowFocused: false, now: 100 * H };
  assert.strictEqual(L.shouldNotify({ ...base, lastNotified: 100 * H - 5 * H }), false);
  assert.strictEqual(L.shouldNotify({ ...base, lastNotified: 100 * H - 6 * H }), true);
});
test('texts and tooltip', () => {
  assert.strictEqual(L.reminderText(1).body, '1 review due');
  assert.strictEqual(L.reminderText(4, 2).body, '4 reviews due · 2 in your Mistake Notebook');
  assert.match(L.trayTooltip(2), /2 reviews due/);
  assert.strictEqual(L.trayTooltip(0), "Healer's Odyssey");
});
test('releases url comes from package.json publish config', () => {
  const pkg = require('../package.json');
  assert.match(L.releasesUrl(pkg), /^https:\/\/github\.com\/[^/]+\/[^/]+\/releases\/latest$/);
  assert.strictEqual(L.releasesUrl({}), null);
});
test('package is wired for NSIS installer + GitHub publish', () => {
  const b = require('../package.json').build;
  assert.ok(b.files.includes('desktop-logic.js'));
  assert.strictEqual(b.publish[0].provider, 'github');
  assert.strictEqual(b.nsis.oneClick, false);
  assert.strictEqual(b.nsis.deleteAppDataOnUninstall, false);
  assert.ok(require('fs').existsSync(require('path').join(__dirname, '..', b.win.icon)));
});
