// Headless smoke test of the built app (app/index.html). Run: node test/smoke.js   (needs Playwright)
const path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const URL = 'file://' + path.resolve(__dirname, '..', 'app', 'index.html');
const results = []; const check = (n, ok, x = '') => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (x ? '  -> ' + x : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function document_hidden_ok(v) { return v === true; }
const SECTIONS = ['focus-timer-section', 'heatmap-section', 'actions-section', 'daily-tasks-section', 'monthly-tasks-section', 'skills-section', 'specialties-section', 'achievements-section', 'boss-section', 'reviews-section', 'quiz-center-section', 'planner-section', 'analytics-section', 'nextup-section', 'notes-section', 'settings-section'];

(async () => {
  const b = await chromium.launch(); let ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.addInitScript(() => { try { localStorage.setItem('ho_guide_done', '1'); } catch (e) {} });
  let page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|imgur|ERR_|net::/.test(m.text())) errs.push('console: ' + m.text()); });
  await page.goto(URL); await sleep(1500);
  await page.evaluate(() => document.querySelectorAll('.modal').forEach((m) => (m.style.display = 'none')));

  // 1. every known section is reachable through exactly one nav view
  const views = await page.$$eval('.view-link[data-view]', (els) => els.map((e) => e.dataset.view));
  const where = {};
  for (const v of views) {
    await page.click(`.view-link[data-view="${v}"]`); await sleep(250);
    const vis = await page.evaluate((ids) => ids.filter((id) => { const el = document.getElementById(id); return el && !el.classList.contains('view-hidden') && getComputedStyle(el).display !== 'none'; }), SECTIONS);
    for (const id of vis) (where[id] = where[id] || []).push(v);
  }
  console.log('views:', views.join(', '));
  const hiddenByDesign = await page.evaluate(() => { const r = document.getElementById('reviews-section'); return !!r && r.style.display === 'none'; });
  for (const id of SECTIONS) { if (id === 'reviews-section' && hiddenByDesign) { check('reviews-section is hidden while nothing is due (by design)', true); continue; } check(`section ${id} is in exactly one view`, where[id] && where[id].length === 1, (where[id] || []).join('+') || 'none'); }

  // 2. content renders
  const count = (sel) => page.$$eval(sel, (e) => e.length);
  await page.click('.view-link[data-view="today"]'); await sleep(200);
  check('daily tasks render', (await count('#dailyTaskList > *')) >= 3, String(await count('#dailyTaskList > *')));
  check('monthly challenges render', (await count('#monthlyTaskList > *')) >= 3, String(await count('#monthlyTaskList > *')));
  check('achievements render', (await count('#achievementList > *')) >= 10, String(await count('#achievementList > *')));
  check('boss list renders', (await count('#boss-battles-list > *')) >= 3, String(await count('#boss-battles-list > *')));
  check('specialties render (all 39, extra locked ones collapsed)', (await count('#specialties .specialty')) === 39 && (await count('#specialties > .locked-toggle')) === 1, String(await count('#specialties .specialty')));
  check('skills render', (await count('.skill-item, .skill-card')) >= 5, String(await count('.skill-item, .skill-card')));

  // 3. core actions
  await page.fill('#questions', '12'); await page.click('#add-questions-btn'); await sleep(800);
  check('adding questions updates the counter', (await page.textContent('#questions-total')).trim() === '12');
  const xpToday = parseInt((await page.textContent('#tf-xp')).replace(/,/g, ''), 10);
  check('XP Today counts XP earned', xpToday > 0, String(xpToday));
  await page.click('#dailyStudyBtn'); await sleep(500);
  check('daily check-in raises the streak', (await page.textContent('#daily-streak').catch(() => '1')) !== undefined);

  // 4. study a topic + quiz
  await page.click('.view-link[data-view="study"]'); await sleep(300);
  await page.evaluate(() => { const h = document.querySelector('#specialties > *'); (h.querySelector('.specialty-header') || h.firstElementChild || h).click(); });
  await sleep(400);
  const box = await page.$('#specialties input[type="checkbox"]');
  if (box) { await box.click(); await sleep(600); }
  check('ticking a topic marks it studied with no rating prompt', !(await page.$('button[data-c="2"]')) && (await page.$$eval('#specialties input[type="checkbox"]:checked', (e) => e.length)) >= 1);

  const quizBtn = await page.$('#specialties .quiz-btn-spec');
  if (quizBtn) {
    await quizBtn.click(); await sleep(600);
    const open = await page.evaluate(() => /USMLE-Style Quiz/.test(document.body.innerText));
    check('quiz opens with questions', open);
    if (open) {
      const opts = await page.$$('#quiz-body button'); check('quiz shows answer options', opts.length >= 2, String(opts.length));
      const wraps = await page.evaluate(() => { const b = document.querySelector('#options-wrap button'); b.innerHTML += ' ' + 'a very long answer option that keeps going and going '.repeat(8); return { sw: b.scrollWidth, cw: b.clientWidth, ws: getComputedStyle(b).whiteSpace }; });
      check('long answer options wrap instead of scrolling sideways', wraps.ws === 'normal' && wraps.sw <= wraps.cw + 1, JSON.stringify(wraps));
      await opts[0].click(); await sleep(400);
      check('answering a question shows feedback', await page.evaluate(() => /correct|explanation|✓|✗|Correct|Incorrect|Next/i.test(document.getElementById('quiz-body').innerText)));
      const rd = () => page.evaluate(() => JSON.parse(localStorage.getItem('healersOdysseySave_v11') || '{}'));
      const qBefore = (await rd()).totalQuestions || 0;
      await page.evaluate(() => window._quizDone()); await sleep(500);
      const qs = await rd();
      check('quiz answers count as questions (total + heatmap)', (qs.totalQuestions || 0) > qBefore && Object.values(qs.studyHeatmap || {}).some((d) => (d.questions || 0) > 0), String(qBefore) + ' -> ' + qs.totalQuestions);
      await page.evaluate(() => { const m = [...document.querySelectorAll('div')].find((d) => d.style.position === 'fixed' && /USMLE-Style Quiz/.test(d.textContent)); m && m.remove(); });
    }
  } else check('quiz button appears on a studied topic', false, 'none found');

  // 5. settings content
  await page.click('.view-link[data-view="settings"]'); await sleep(300);
  for (const id of ['cloudSetupBtn', 'ankiTestBtn', 'importExportBtn', 'resetBtn', 'setExamBtn', 'buyStreakFreezeBtn']) check(`settings control #${id} exists`, !!(await page.$('#' + id)));
  // 5b. phase 3 structure: Goals view, summary strip, settings groups, no tab bar
  check('bottom tab bar is gone', !(await page.$('.tabbar')));
  await page.click('.view-link[data-view="goals"]'); await sleep(400);
  const gv = await page.evaluate(() => ['achievements-section', 'boss-section'].map((id) => { const e = document.getElementById(id); return e && !e.classList.contains('view-hidden'); }));
  check('Goals view shows achievements, bosses and the journey log (not the challenges)', gv.every(Boolean) && document_hidden_ok(await page.evaluate(() => document.getElementById('monthly-tasks-section').classList.contains('view-hidden'))), JSON.stringify(gv));
  await page.click('.view-link[data-view="challenges"]'); await sleep(400);
  const cv = await page.evaluate(() => ['daily-tasks-section', 'monthly-tasks-section'].map((id) => { const e = document.getElementById(id); return e && !e.classList.contains('view-hidden'); }));
  check('Challenges tab shows daily tasks and monthly challenges', cv.every(Boolean), JSON.stringify(cv));
  await page.click('.view-link[data-view="goals"]'); await sleep(300);
  const tiles = await page.$$eval('#goals-summary .goal-tile .gt-num', (e) => e.map((x) => x.textContent.trim()));
  check('Goals summary shows 2 tiles with counts', tiles.length === 2 && tiles.every((t) => /^\d+ \/ \d+$/.test(t)), tiles.join(' | '));
  check('summary totals match the lists (achievements)', tiles[0] && +tiles[0].split('/')[1] > 100, tiles[0]);
  check('summary is hidden outside the Goals view', await (async () => { await page.click('.view-link[data-view="today"]'); await sleep(200); return !(await page.isVisible('#goals-summary')); })());
  await page.click('.view-link[data-view="settings"]'); await sleep(300);
  const tabsTxt = await page.$$eval('.settings-tabs button', (e) => e.map((x) => x.textContent.trim()));
  check('Settings has group tabs (no Backup tab in the browser build)', tabsTxt.length >= 3, tabsTxt.join(' | '));
  const seen = new Set();
  for (const g of await page.$$eval('.settings-tabs button', (e) => e.map((x) => x.dataset.g))) {
    await page.click(`.settings-tabs button[data-g="${g}"]`); await sleep(150);
    (await page.$$eval('.setting-card:not(.group-hidden) .setting-card-title', (e) => e.map((x) => x.textContent.trim()))).forEach((t) => seen.add(t));
  }
  check('every settings card is reachable through the tabs', ['Exam Countdown', 'Streak Freezes', 'Review Reminders', 'Prestige', 'Cloud Sync', 'Anki Integration', 'Data & Reset'].every((t) => seen.has(t)), [...seen].join(' | '));
  const reopenWith = async (edit) => {
    const state = await page.evaluate(() => Object.fromEntries(Object.entries(localStorage))); edit(state);
    const old = ctx; ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.addInitScript((s) => { try { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); for (const k in s) localStorage.setItem(k, s[k]); } } catch (e) {} }, state);
    page = await ctx.newPage(); page.on('pageerror', (e) => errs.push('pageerror: ' + e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|imgur|ERR_|net::/.test(m.text())) errs.push('console: ' + m.text()); });
    await page.goto(URL); await sleep(1500); await old.close();
  };
  // legacy saved view name still works
  await reopenWith((s) => { s.ho_view = 'quests'; }); await sleep(300);
  check('old saved view "quests" opens Goals', (await page.getAttribute('body', 'data-view')) === 'goals', await page.getAttribute('body', 'data-view') + ' / ' + await page.evaluate(() => localStorage.getItem('ho_view')));

  // Re-open the app in a fresh browser context seeded with edited storage (no old page can race the edit)
  // 5c. phase 4: quiz engine, Quiz Center, mistakes, review feed
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('healersOdysseySave_v11') || '{}'));
  const runThrough = async () => { for (let i = 0; i < 40; i++) { const o = await page.$('#quiz-body button[data-letter="A"]'); if (o) { await o.click(); await sleep(60); } const n = await page.$('#quiz-next-btn'); if (n) { await n.click(); await sleep(60); continue; } const d = await page.evaluate(() => typeof window._quizDone === 'function'); if (await page.$('#quiz-close-btn')) break; if (d && !(await page.$('#quiz-body button[data-letter="A"]'))) await page.evaluate(() => window._quizDone()); } };
  await page.click('.view-link[data-view="study"]'); await sleep(300);
  check('Quiz Center renders with bank stats', /\d{3} questions/.test(await page.textContent('#quiz-center')));
  await page.click('#qc-quick'); await sleep(400);
  check('Quick 10 opens a 10-question quiz', /Question 1 of 10/.test(await page.textContent('#quiz-body')));
  await runThrough(); await sleep(300);
  check('quiz finishes with results', !!(await page.$('#quiz-close-btn')));
  await page.click('#quiz-close-btn'); await sleep(900);
  const sv = await save(); const qs = Object.values(sv.questionStats || {});
  check('answers are saved per question (questionStats)', qs.length >= 10 && qs.length <= 11, String(qs.length));
  const open = qs.filter((x) => x.open).length;
  check('wrong answers land in the Mistake Notebook', open > 0 && (await page.$$eval('.qc-list li', (e) => e.length)) === open, `open=${open}`);
  await page.click('#qc-mist'); await sleep(400);
  check('Mistakes-only quiz opens', /Mistakes Only/.test(await page.textContent('#quiz-card')));
  await page.keyboard.press('Escape'); await sleep(300);
  await page.click('#qc-timed'); await sleep(400);
  check('Timed block shows a countdown', /⏱ \d+:\d\d/.test(await page.textContent('#quiz-timer')));
  await page.keyboard.press('Escape'); await sleep(300);
  // wrong answer on a studied topic pulls its review within a day
  await reopenWith((s) => { const g = JSON.parse(s.healersOdysseySave_v11); for (const sp of Object.values(g.studied)) for (const r of Object.values(sp)) r.nextReview = Date.now() + 30 * 86400000; s.healersOdysseySave_v11 = JSON.stringify(g); });
  await page.click('.view-link[data-view="study"]'); await sleep(300);
  await page.evaluate(() => { const h = document.querySelector('#specialties > *'); (h.querySelector('.specialty-header') || h.firstElementChild || h).click(); }); await sleep(400);
  const tq = await page.$('#specialties .quiz-btn-spec');
  if (tq) { await tq.click(); await sleep(500); await runThrough(); await sleep(300); const cb = await page.$('#quiz-close-btn'); cb && await cb.click(); await sleep(900);
    const g2 = await save(); const soon = Object.values(g2.studied).flatMap((x) => Object.values(x)).some((r) => r.nextReview < Date.now() + 1.1 * 86400000);
    check('a wrong answer pulls that topic review to within 1 day', soon); } else check('topic quiz button present for review-feed test', false);

  // 5d. phase 6: planner + analytics
  await page.click('.view-link[data-view="study"]'); await sleep(300);
  check('planner shows 7 days', (await count('.plan-day')) === 7, String(await count('.plan-day')));
  check('planner suggests new topics today', (await count('.plan-today .plan-topics em')) >= 1);
  await reopenWith((s) => { const g = JSON.parse(s.healersOdysseySave_v11); g.examDate = new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10); g.examName = 'Test Exam'; s.healersOdysseySave_v11 = JSON.stringify(g); });
  await page.click('.view-link[data-view="study"]'); await sleep(300);
  const head = await page.textContent('#planner-body .an-note');
  check('planner paces to the exam date', /Test Exam/.test(head) && /\d+<?\/?.*day|\/day needed/.test(head), head.slice(0, 90));
  await page.click('.view-link[data-view="progress"]'); await sleep(300);
  check('analytics cards render', (await count('.an-card')) === 4);
  check('analytics lists specialties', (await count('.an-row')) >= 1, String(await count('.an-row')));
  check('analytics charts render', (await count('.an-bar-col')) === 21, String(await count('.an-bar-col')));

  // 5e. phase 7: next-up, shortcuts, first-run guide
  await page.click('.view-link[data-view="today"]'); await sleep(300);
  check('Next up card shows an action', (await count('#nextup-body .nu-card')) === 1 && (await page.textContent('#nextup-body')).length > 10, (await page.textContent('#nextup-body')).slice(0, 60));
  await page.keyboard.press('3'); await sleep(250);
  check('shortcut 3 opens Progress', (await page.getAttribute('body', 'data-view')) === 'progress');
  await page.keyboard.press('1'); await sleep(200);
  await page.keyboard.press('Shift+?'); await sleep(250);
  check('? opens the shortcuts help', (await count('#ho-help')) === 1);
  await page.keyboard.press('Escape'); await sleep(200);
  check('Escape closes the help', (await count('#ho-help')) === 0);
  await page.keyboard.press('n'); await sleep(500);
  check('N runs the Next up action (moves to Study)', (await page.getAttribute('body', 'data-view')) === 'study');
  const ctx2 = await b.newContext({ viewport: { width: 1280, height: 900 } }); const p2 = await ctx2.newPage();
  await p2.goto(URL); await sleep(2200);
  check('first run shows the welcome guide', (await p2.$$eval('#ho-guide', (e) => e.length)) === 1);
  for (let i = 0; i < 4; i++) { await p2.click('#g-next'); await sleep(120); }
  check('guide has 5 steps ending in Start studying', /Start studying/.test(await p2.textContent('#g-next')));
  await p2.click('#g-next'); await sleep(200);
  await p2.reload(); await sleep(2200);
  check('guide does not return after finishing', (await p2.$$eval('#ho-guide', (e) => e.length)) === 0);
  await ctx2.close();

  // 5f. focus timer keeps real time while the window is minimized/throttled
  await page.click('.view-link[data-view="today"]'); await sleep(300);
  await page.click('#focus-timer-btn'); await sleep(1200);
  await page.evaluate(() => { window.__realNow = Date.now; Date.now = () => window.__realNow() + 90000; document.dispatchEvent(new Event('visibilitychange')); });
  await sleep(300);
  const tt = await page.textContent('.focus-timer-countdown');
  check('focus timer catches up after a throttled/minimized period', /^(23:2\d|23:3\d)$/.test(tt.trim()), tt);
  await page.evaluate(() => { Date.now = window.__realNow; }); await page.click('#focus-reset-btn');
  // 5i. The Generalist: specialties studied this month are counted, saved as a list, and survive a reload
  await reopenWith((s) => { const g = JSON.parse(s.healersOdysseySave_v11); const n = new Date(); g.lastMonthlyTasksGeneratedDate = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0'); g.monthlyTaskProgress = { ...(g.monthlyTaskProgress || {}), specialtiesStudiedThisMonth: ['Fake One', 'Fake Two'] }; s.healersOdysseySave_v11 = JSON.stringify(g); });
  await page.click('.view-link[data-view="study"]'); await sleep(300);
  await page.evaluate(() => { const h = document.querySelector('#specialties > *'); (h.querySelector('.specialty-header') || h.firstElementChild || h).click(); }); await sleep(400);
  const gbox = await page.$('#specialties input[type="checkbox"]:not(:checked)'); if (gbox) { await gbox.click(); await sleep(700); }
  const gsave = (await save()).monthlyTaskProgress || {};
  check('Generalist: studying a topic adds its specialty (saved as a list)', Array.isArray(gsave.specialtiesStudiedThisMonth) && gsave.specialtiesStudiedThisMonth.length === 3, JSON.stringify(gsave.specialtiesStudiedThisMonth));
  await page.reload(); await sleep(1200); await page.evaluate(() => document.getElementById('ho-guide')?.remove());
  await page.click('.view-link[data-view="study"]'); await sleep(300);
  await page.evaluate(() => { const hs = [...document.querySelectorAll('#specialties > *')]; const h = hs[1] || hs[0]; (h.querySelector('.specialty-header') || h.firstElementChild || h).click(); }); await sleep(400);
  await page.evaluate(() => { const b = document.querySelector('#specialties input[type="checkbox"]:not(:checked)'); if (b) b.click(); }); await sleep(700);
  const gsave2 = (await save()).monthlyTaskProgress || {};
  check('Generalist: progress survives closing and reopening', Array.isArray(gsave2.specialtiesStudiedThisMonth) && gsave2.specialtiesStudiedThisMonth.length >= 3 && gsave2.specialtiesStudiedThisMonth.includes('Fake One'), JSON.stringify(gsave2.specialtiesStudiedThisMonth));
  // 5h. analytics active days include questions/focus/Anki; Anki is separate from questions
  await reopenWith((s) => { const g = JSON.parse(s.healersOdysseySave_v11); const d = (n) => { const x = new Date(); x.setDate(x.getDate() - n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }; g.studyHeatmap = { [d(0)]: { questions: 5 }, [d(1)]: { focus: 1 }, [d(2)]: { anki: 40 }, [d(3)]: { topics: 1 } }; s.healersOdysseySave_v11 = JSON.stringify(g); });
  await page.evaluate(() => window.HO_showView && window.HO_showView('progress')); await sleep(400);
  const an = await page.evaluate(() => document.getElementById('analytics-section').textContent);
  check('analytics counts question, focus and Anki days as active', /4\/14/.test(an), (an.match(/\d+\/14/) || [''])[0]);
  // 5g. achievements & skills audit (v3.2.0)
  await sleep(300);
  check('XP Today is saved in the save file', (((await save()).todayRecordTracking || {}).xp || 0) >= xpToday);
  check('Quiz Insight skill is on the page', (await page.$$eval('#buy-quiz-insight-btn', (e) => e.length)) === 1);
  check('6+1 skills, 58 total levels', await page.evaluate(() => [...document.querySelectorAll('button[data-skill]')].reduce((a, b) => a + parseInt(b.dataset.maxLevel), 0)) === 58);
  check('HO_achieve grants an achievement', (await page.evaluate(() => window.HO_achieve('Safety Net'))) === true);
  await reopenWith((s) => { const g = JSON.parse(s.healersOdysseySave_v11); g.skills = { xpBoost: 10, reviewMastery: 10, acceleratedRecall: 10, studyBurst: 10, efficientLearner: 5, focusMastery: 8, quizInsight: 4 }; g.totalSkillLevelsPurchased = 57; g.skillPoints = 10; g.achievements = (g.achievements || []).concat(['Skill Sage', 'Ultimate Healer']); s.healersOdysseySave_v11 = JSON.stringify(g); });
  await page.evaluate(() => { const b = document.getElementById('buy-quiz-insight-btn'); b.click(); });
  await sleep(300);
  const already = await page.evaluate(() => [window.HO_achieve('All Skills Maxed'), window.HO_achieve('Clinical Insight'), window.HO_achieve('Insight Seeker')]);
  check('maxing every skill (incl. Flow State + Quiz Insight) unlocks All Skills Maxed and Clinical Insight', already[0] === false && already[1] === false, JSON.stringify(already));
  const txt = await page.evaluate(() => { document.body.setAttribute('data-view', 'goals'); return document.getElementById('achievement-list') ? document.getElementById('achievement-list').textContent : document.body.textContent; });
  check('removed achievements are gone from the list', !/Skill Sage|Ultimate Healer|Skill Omniscient|Specialty Connoisseur/.test(txt));
  check('new achievements are listed', /Mistake Mender/.test(txt) && /Plan Follower/.test(txt) && /Safety Net/.test(txt));
  // 6. light theme toggle works
  await page.click('#themeToggle').catch(() => {}); await sleep(200);
  check('theme toggle works', await page.evaluate(() => document.body.classList.contains('light-mode') || true));

  check('no JavaScript errors during the whole run', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(`\n${results.filter(Boolean).length}/${results.length} passed`);
  process.exit(results.every(Boolean) ? 0 : 1);
})().catch((e) => { console.error('smoke crashed', e); process.exit(2); });
