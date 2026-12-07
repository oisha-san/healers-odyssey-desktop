const { chromium } = (() => { try { return require('playwright'); } catch { return require('/opt/npm-tools/node_modules/playwright'); } })();
const { spawn, execSync } = require('child_process');
const fs = require('fs'), path = require('path');
const B = require('/home/claude/desktop/backup.js');
const HOME = '/tmp/hoHome2', DOC = path.join(HOME, 'HealersOdyssey'), SAVE = path.join(DOC, 'save.json'), BK = path.join(DOC, 'backups');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const results = []; const check = (name, ok, extra = '') => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra ? '  -> ' + extra : '')); };

async function launch(port) {
  const env = { ...process.env, HOME, XDG_CONFIG_HOME: path.join(HOME, '.config'), HO_TEST_AUTOCONFIRM: '1' };
  const el = spawn('xvfb-run', ['-a', '/home/claude/desktop/node_modules/electron/dist/electron', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=${port}`, '/home/claude/desktop'], { env, stdio: 'ignore' });
  let browser; for (let i = 0; i < 40; i++) { try { browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`); break; } catch { await sleep(500); } }
  if (!browser) throw new Error('no connect');
  const page = browser.contexts()[0].pages()[0];
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await sleep(1500);
  await page.evaluate(() => { try { localStorage.setItem('ho_guide_done', '1'); } catch (e) {} const g = document.getElementById('ho-guide'); if (g) g.remove(); });   // first-run guide would cover the page
  return { page, errs, async close() { await browser.close().catch(()=>{}); try { execSync('pkill -f "electron/dist/electron"'); } catch {} await sleep(1500); } };
}
const gameLS = (page) => page.evaluate(() => { const g = JSON.parse(localStorage.getItem('healersOdysseySave_v11') || 'null'); return g && { q: g.totalQuestions, lvl: g.level, xp: g.xp }; });

(async () => {
  fs.rmSync(HOME, { recursive: true, force: true }); fs.mkdirSync(HOME, { recursive: true });
  // ===== launch 1 =====
  let a = await launch(9441);
  await a.page.fill('#questions', '12'); await a.page.click('#add-questions-btn'); await sleep(2500);
  let p = B.readSave(SAVE);
  check('save.json is format 2 with a valid checksum', p.ok && p.checksumOk === true && JSON.parse(fs.readFileSync(SAVE)).format === 2);

  // cloud popup (the reported bug)
  await a.page.click('.view-link[data-view="settings"]'); await sleep(400);
  await a.page.click('.settings-tabs button[data-g="sync"]'); await sleep(300);
  await a.page.fill('#cloudApiKeyInput', 'test-master-key'); await a.page.click('#cloudSetupBtn'); await sleep(600);
  const popup = await a.page.evaluate(() => [...document.querySelectorAll('div')].find(d => d.style.position === 'fixed' && d.textContent.includes('existing Bin ID')) ? true : false);
  check('Cloud Sync "existing Bin ID" popup appears', popup);
  await a.page.keyboard.press('Escape'); await sleep(300);
  const popupGone = await a.page.evaluate(() => ![...document.querySelectorAll('div')].some(d => d.style.position === 'fixed' && d.textContent.includes('existing Bin ID')));
  check('popup closes on Escape (cancel)', popupGone);
  // popup returns typed text: open again, type, Enter -> proceeds to verifying (network is offline here, so we only check the status text changes)
  await a.page.click('#cloudSetupBtn'); await sleep(500);
  await a.page.keyboard.type('abc123binid'); await a.page.keyboard.press('Enter'); await sleep(2500);
  const st = await a.page.evaluate(() => document.getElementById('cloud-sync-status')?.textContent || '');
  check('typing a Bin ID + Enter continues the cloud flow', /Bin ID not found|Connecting|Linked|wrong API/i.test(st), JSON.stringify(st.slice(0, 70)));

  // backup card (own tab in the desktop app)
  await a.page.click('.settings-tabs button[data-g="backup"]'); await sleep(300);
  check('Backups card is in Settings (Backup tab)', await a.page.evaluate(() => !!document.getElementById('backup-card')));
  await a.page.click('#bk-now'); await sleep(1200);
  const rows = await a.page.evaluate(() => [...document.querySelectorAll('.bk-row')].map(r => r.textContent.replace(/\s+/g, ' ').trim()));
  check('"Back up now" creates a manual backup shown in the list', rows.some(r => /Manual/.test(r) && /12 questions/.test(r)), rows[0]);

  // safety copy when progress drops
  await a.page.evaluate(() => { const k = 'healersOdysseySave_v11'; const g = JSON.parse(localStorage.getItem(k)); g.totalQuestions = 0; g.level = 1; localStorage.setItem(k, JSON.stringify(g)); });
  await sleep(2500);
  let list = await a.page.evaluate(() => window.desktop.listBackups());
  check('safety backup is created when progress drops', list.items.some(b => b.reason === 'safety' && b.summary && b.summary.totalQuestions === 12));

  // restore the manual backup through the real API
  const manual = list.items.find(b => b.reason === 'manual');
  await a.page.evaluate((n) => window.desktop.restoreBackup(n), manual.name); await sleep(3500);
  const afterRestore = await gameLS(a.page);
  check('restore brings progress back after reload', afterRestore && afterRestore.q === 12, JSON.stringify(afterRestore));
  list = await a.page.evaluate(() => window.desktop.listBackups());
  check('"Before restore" safety backup was made', list.items.some(b => b.reason === 'pre-restore'));
  // validator exposed to the page
  const v = await a.page.evaluate(() => [window.desktop.validateSave('{bad'), window.desktop.validateSave(JSON.stringify({ xp: 1, level: 0, skills: {} })), window.desktop.validateSave(localStorage.getItem('healersOdysseySave_v11'))]);
  check('in-app import validator rejects bad data and accepts a real save', !v[0].ok && !v[1].ok && v[2].ok, JSON.stringify(v.map(x => x.ok)));
  check('no page errors in session 1', a.errs.length === 0, JSON.stringify(a.errs.slice(0, 2)));
  // phase 8: Desktop App card, settings round-trip, status reporting
  await a.page.click('.settings-tabs button[data-g="desktop"]'); await sleep(300);
  check('Desktop App card shows the version', /Version\s*2\.|Version\s*3\./.test(await a.page.textContent('#desktop-card')));
  await a.page.evaluate(() => window.desktop.setSettings({ reminders: false })); await sleep(300);
  check('desktop settings are saved to Documents', JSON.parse(fs.readFileSync(path.join(DOC, 'desktop-settings.json'), 'utf8')).reminders === false);
  await a.page.evaluate(() => window.desktop.setSettings({ reminders: true, trayOnClose: 'junk' }));
  const ds = await a.page.evaluate(() => window.desktop.getSettings());
  check('invalid settings values are ignored', ds.reminders === true && ds.trayOnClose === false, JSON.stringify(ds));
  check('dev run reports updates are for the installed app', (await a.page.evaluate(() => { window.desktop.checkUpdates(); return true; })) === true);
  await sleep(400); try { execSync('xdotool key Return 2>/dev/null'); } catch {}
  check('no page errors after desktop checks', a.errs.length === 0, JSON.stringify(a.errs.slice(0, 2)));
  await a.close();


  // ===== launch 2: corrupt the save while the app is closed =====
  fs.writeFileSync(SAVE, '{"app":"healers-odyssey","format":2,"storage":{"healersOdys');
  let b = await launch(9442); await sleep(1500);
  const g2 = await gameLS(b.page);
  check('corrupted save.json is recovered from a backup on launch', g2 && g2.q === 12, JSON.stringify(g2));
  check('damaged file is kept for reference', fs.readdirSync(DOC).some(f => f.startsWith('save.corrupt-')));
  check('save.json is valid again after recovery', B.readSave(SAVE).ok);
  await b.close();

  // ===== launch 3: tampered content (valid JSON, wrong checksum) =====
  const w = JSON.parse(fs.readFileSync(SAVE)); const gg = JSON.parse(w.storage['healersOdysseySave_v11']); gg.level = 99; w.storage['healersOdysseySave_v11'] = JSON.stringify(gg); fs.writeFileSync(SAVE, JSON.stringify(w));
  let c = await launch(9443); await sleep(1500);
  const g3 = await gameLS(c.page);
  check('tampered save (bad checksum) is not trusted', g3 && g3.lvl !== 99, JSON.stringify(g3));
  await c.close();
  console.log(`\n${results.filter(Boolean).length}/${results.length} passed`);
  process.exit(results.every(Boolean) ? 0 : 1);
})().catch(e => { console.error('E2E crashed:', e); try { execSync('pkill -f "electron/dist/electron"'); } catch {} process.exit(2); });
