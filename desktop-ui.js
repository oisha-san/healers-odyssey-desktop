// Desktop-only UI: a "Backups" card in Settings. Runs only inside the Electron app (window.desktop exists).
(function () {
  if (!window.desktop || !window.desktop.isDesktop) return;

  const css = document.createElement('style');
  css.textContent = `
    .bk-row{display:flex;align-items:center;gap:10px;padding:9px 12px;border:1px solid var(--border,#2a2e36);border-radius:10px;margin-bottom:6px;background:var(--bg,#0e1014)}
    .bk-row .bk-main{flex:1;min-width:0}
    .bk-row .bk-when{font-size:.92em;font-weight:600}
    .bk-row .bk-meta{font-size:.78em;color:var(--text-3,#8a8f99)}
    .bk-tag{font-size:.68em;padding:2px 7px;border-radius:20px;border:1px solid var(--border-gold,rgba(244,196,48,.3));color:var(--gold,#f4c430);white-space:nowrap}
    .bk-tag.bk-safety{color:var(--warning,#f59e0b);border-color:var(--warning,#f59e0b)}
    .bk-bad{opacity:.55}
    .bk-status{font-size:.85em;color:var(--text-2,#b8bcc6);margin:0 0 10px}
    .bk-msg{font-size:.85em;margin-top:8px;min-height:1.2em}
    .dk-opt{display:flex;gap:8px;align-items:flex-start;font-size:.88em;margin-top:10px;color:var(--text-2,#b8bcc6)}
  `;
  document.head.appendChild(css);

  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let showAll = false;

  function build() {
    const grid = document.querySelector('#settings-section .settings-grid');
    if (!grid || document.getElementById('backup-card')) return;
    const card = document.createElement('div');
    card.id = 'backup-card';
    card.className = 'setting-card setting-card-full';
    card.innerHTML = `
      <div class="setting-card-header">
        <span class="setting-card-icon">💾</span>
        <div>
          <div class="setting-card-title">Backups &amp; Restore</div>
          <div class="setting-card-sub">Automatic backups of your progress · one-click restore</div>
        </div>
      </div>
      <div class="setting-card-body">
        <p class="bk-status" id="bk-status">Loading…</p>
        <div class="setting-btn-row">
          <button id="bk-now">💾 Back up now</button>
          <button id="bk-open">📂 Open backup folder</button>
        </div>
        <div id="bk-list" style="margin-top:12px"></div>
        <p class="bk-msg" id="bk-msg"></p>
      </div>`;
    grid.parentElement.insertBefore(card, grid);
    if (window.HO_applySettingsGroups) window.HO_applySettingsGroups();   // adds the Backup tab
    card.querySelector('#bk-now').addEventListener('click', async () => {
      const r = await window.desktop.backupNow();
      msg(r.ok ? '✅ Backup created.' : '⚠️ ' + r.error, !r.ok);
      if (r.ok && window.HO_achieve) window.HO_achieve('Safety Net');
      refresh();
    });
    card.querySelector('#bk-open').addEventListener('click', () => window.desktop.openBackupFolder());
    refresh();
  }

  function msg(t, bad) { const m = document.getElementById('bk-msg'); if (m) { m.textContent = t; m.style.color = bad ? 'var(--error,#ef4444)' : 'var(--success,#22c55e)'; } }

  async function refresh() {
    const list = document.getElementById('bk-list'); if (!list) return;
    let data;
    try { data = await window.desktop.listBackups(); } catch (e) { list.textContent = 'Could not load backups.'; return; }
    const items = data.items;
    const st = document.getElementById('bk-status');
    st.innerHTML = items.length
      ? `${items.length} backup${items.length === 1 ? '' : 's'} · latest ${esc(new Date(items[0].date).toLocaleString())}<br><span style="color:var(--text-3)">Saved in ${esc(data.folder)}</span>`
      : 'No backups yet. The first one is created automatically shortly after you start making progress.';
    const shown = showAll ? items : items.slice(0, 6);
    list.innerHTML = shown.map((b) => {
      const s = b.summary;
      const meta = s ? `Level ${s.level} · ${s.totalQuestions} questions · ${s.streak}-day streak` : esc(b.error || 'Unreadable');
      return `<div class="bk-row ${b.valid ? '' : 'bk-bad'}">
        <div class="bk-main"><div class="bk-when">${esc(new Date(b.date).toLocaleString())}</div><div class="bk-meta">${meta}</div></div>
        <span class="bk-tag ${b.reason === 'safety' ? 'bk-safety' : ''}">${esc(b.label)}</span>
        <button data-restore="${esc(b.name)}" ${b.valid ? '' : 'disabled title="This backup is damaged"'}>↩ Restore</button>
      </div>`;
    }).join('');
    if (items.length > 6) {
      const more = document.createElement('button');
      more.textContent = showAll ? 'Show fewer' : `Show all ${items.length}`;
      more.addEventListener('click', () => { showAll = !showAll; refresh(); });
      list.appendChild(more);
    }
    list.querySelectorAll('[data-restore]').forEach((btn) => btn.addEventListener('click', async () => {
      const r = await window.desktop.restoreBackup(btn.dataset.restore);
      if (!r.ok && !r.cancelled) msg('⚠️ ' + r.error, true);       // on success the window reloads
    }));
  }


  // ---- Desktop App card: version, updates, tray, reminders ----
  async function buildDesktopCard() {
    const grid = document.querySelector('#settings-section .settings-grid');
    if (!grid || document.getElementById('desktop-card')) return;
    let s; try { s = await window.desktop.getSettings(); } catch (e) { return; }
    const card = document.createElement('div');
    card.id = 'desktop-card'; card.className = 'setting-card setting-card-full';
    card.innerHTML = `
      <div class="setting-card-header"><span class="setting-card-icon">🖥</span><div>
        <div class="setting-card-title">Desktop App</div>
        <div class="setting-card-sub">Updates, tray and reminders</div></div></div>
      <div class="setting-card-body">
        <p class="bk-status">Version <b>${esc(s.version)}</b>${s.portable ? ' (portable - updates open the download page)' : ''}</p>
        <div class="setting-btn-row"><button id="dk-update">🔄 Check for updates</button><button id="dk-test">🔔 Test reminder</button></div>
        <label class="dk-opt"><input type="checkbox" id="dk-reminders" ${s.reminders ? 'checked' : ''}> Remind me when reviews are due (while the app is open in the background or tray)</label>
        <label class="dk-opt"><input type="checkbox" id="dk-tray" ${s.trayOnClose ? 'checked' : ''} ${s.tray ? '' : 'disabled'}> Keep running in the tray when I close the window${s.tray ? '' : ' (tray not available here)'}</label>
        <p class="bk-msg" id="dk-msg"></p>
      </div>`;
    grid.parentElement.insertBefore(card, grid);
    if (window.HO_applySettingsGroups) window.HO_applySettingsGroups();
    const say = (t) => { const m = card.querySelector('#dk-msg'); m.textContent = t; m.style.color = 'var(--text-2,#b8bcc6)'; };
    card.querySelector('#dk-update').onclick = async () => { say('Checking…'); const r = await window.desktop.checkUpdates(); say(r && r.dev ? 'Updates work in the installed app.' : ''); };
    card.querySelector('#dk-test').onclick = async () => say((await window.desktop.testReminder()) ? 'Sent - look for the notification.' : 'Notifications are not available on this system.');
    card.querySelector('#dk-reminders').onchange = (e) => window.desktop.setSettings({ reminders: e.target.checked });
    card.querySelector('#dk-tray').onchange = (e) => window.desktop.setSettings({ trayOnClose: e.target.checked });
  }

  // build once Settings exists, and keep the list fresh when the user opens Settings
  const start = () => { build(); buildDesktopCard(); document.addEventListener('click', (e) => { if (e.target.closest('[data-view="settings"]')) setTimeout(refresh, 50); }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
