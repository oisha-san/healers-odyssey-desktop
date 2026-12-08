// Deterministic screenshots of every view (dark + light) for before/after comparison.  node test/visual.js <outdir>
const path = require('path'); let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const out = process.argv[2]; const url = 'file://' + path.resolve(process.argv[3] || path.join(__dirname, '..', 'app'), 'index.html');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } }); const page = await ctx.newPage();
  await page.addInitScript(() => { let s = 12345; Math.random = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296; });
  await page.clock.install({ time: new Date('2026-11-28T10:00:00Z') });
  await page.goto(url); await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}' }); await page.waitForTimeout(2500);
  await page.evaluate(() => document.querySelectorAll('.modal').forEach((m) => (m.style.display = 'none')));
  for (const theme of ['dark', 'light']) {
    if (theme === 'light') { await page.click('#themeToggle'); await page.waitForTimeout(300); }
    for (const v of ['today', 'study', 'progress', 'challenges', 'goals', 'settings']) {
      await page.click(`.view-link[data-view="${v}"]`); await page.waitForTimeout(450);
      await page.screenshot({ path: path.join(out, `${theme}-${v}.png`), fullPage: true });
    }
    // settings sub-tabs
    for (const g of ['sync', 'data']) { await page.click(`.settings-tabs button[data-g="${g}"]`); await page.waitForTimeout(250); await page.screenshot({ path: path.join(out, `${theme}-settings-${g}.png`), fullPage: true }); }
    await page.click('.view-link[data-view="study"]'); await page.waitForTimeout(250);
    await page.evaluate(() => document.querySelector('#specialties > * h3').click()); await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(out, `${theme}-study-open.png`), fullPage: true });
  }
  await b.close();
})();
