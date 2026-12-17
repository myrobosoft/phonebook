/* Calendar + reminders. One calendar for EVERYTHING dated: its own reminders, contact follow-ups (core) and To-Do tasks.
   It declares `replaces: ['followups']`, so the separate core "Follow-ups" menu is hidden while this plugin is enabled. */
PB.register({
  id: 'reminders', name: 'Reminders', replaces: ['followups'],
  i18n: {
    fa: {title: 'یادآوری و پیگیری', add: 'افزودن', what: 'یادآوری جدید…', contact: 'مخاطب (اختیاری)', upcoming: 'پیش‌رو و دیرکرد', day: 'روز', perm: 'فعال‌سازی اعلان', due: 'یادآوری', label: 'یادآوری', none: 'موردی نیست'},
    en: {title: 'Reminders & follow-ups', add: 'Add', what: 'New reminder…', contact: 'Contact (optional)', upcoming: 'Upcoming & overdue', day: 'Day', perm: 'Enable notifications', due: 'Reminder', label: 'Reminder', none: 'Nothing here'}
  },
  merge(local, inc) {
    const m = new Map((local.items || []).map(x => [x.id, x])); (inc.items || []).forEach(x => { if (!m.has(x.id)) m.set(x.id, x) });
    return {items: [...m.values()]};
  },
  setup(app) {
    const T = k => app.t(k), D = () => app.date, get = () => app.store.get() || {items: []};
    let view = null, sel = null;
    app.registerItemSource({
      id: 'reminders', label: T('label'),
      list: () => get().items.map(x => ({id: x.id, title: x.title, date: x.date, time: x.time, cid: x.cid, done: !!x.done})),
      toggle: async (id, v) => { const s = get(), x = s.items.find(y => y.id === id); if (x) { x.done = v; await app.store.set(s) } },
      remove: async id => { const s = get(); s.items = s.items.filter(y => y.id !== id); await app.store.set(s) }
    });
    // one notifier for every source: date-only items fire at 09:00 on their day, timed ones at their time (once, remembered locally)
    const seen = () => { try { return new Set(JSON.parse(localStorage.pb_rem_seen || '[]')) } catch { return new Set() } };
    const check = () => {
      const now = new Date(), done = seen(); let ch = false;
      app.items().filter(x => !x.done && x.date).forEach(x => {
        const key = x.src + '|' + x.id + '|' + x.date; if (done.has(key)) return;
        const [y, m, d] = x.date.split('-').map(Number), [hh, mm] = (x.time || '09:00').split(':').map(Number);
        if (new Date(y, m - 1, d, hh, mm).getTime() <= now.getTime()) {
          done.add(key); ch = true; app.toast('⏰ ' + x.title);
          try { if (window.Notification && Notification.permission === 'granted') new Notification(x.srcLabel || T('due'), {body: x.title}) } catch {}
        }
      });
      if (ch) localStorage.pb_rem_seen = JSON.stringify([...done].slice(-1000));
    };
    setInterval(check, 30000); app.on('ready', check);
    app.registerView({id: 'cal', title: T('title'), icon: '🗓',
      render() {
        const td = D().today(); if (!view) view = {y: td.y, m: td.m};
        const all = app.items().filter(x => x.date), todayIso = D().iso(Date.now()), byDay = {};
        all.forEach(x => { if (!x.done) (byDay[x.date] = byDay[x.date] || []).push(x) });
        const len = D().len(view.y, view.m), fc = D().firstCol(view.y, view.m); let cells = '';
        for (let i = 0; i < fc; i++) cells += '<div></div>';
        for (let d = 1; d <= len; d++) {
          const iso = D().toIso(view.y, view.m, d), n = (byDay[iso] || []).length, isT = view.y === td.y && view.m === td.m && d === td.d;
          cells += `<div class="cell ${isT ? 'td' : ''} ${sel === iso ? 'sel' : ''}" data-day="${iso}">${app.nf(d)} ${n ? `<span class="dot">${app.nf(n)}</span>` : ''}</div>`;
        }
        const shown = (sel ? all.filter(x => x.date === sel) : all.filter(x => !x.done && x.date >= D().iso(Date.now() - 30 * 864e5)))
          .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))).slice(0, 60);
        return `<div class="bar"><h3 style="margin:0">${D().monthName(view.m)} ${app.nf(view.y)}</h3><span class="sp"></span><button class="b" id="rm-prev">›</button><button class="b" id="rm-next">‹</button>${window.Notification && Notification.permission === 'default' ? `<button class="b" id="rm-perm">${T('perm')}</button>` : ''}</div>
        <div class="plcal">${D().weekdays().map(w => `<div class="hd">${w}</div>`).join('')}${cells}</div>
        <div class="row"><input id="rm-t" placeholder="${T('what')}">${D().dateField('rm-d', sel || todayIso)}<input id="rm-h" type="time" value="09:00"><input id="rm-c" list="rm-cl" placeholder="${T('contact')}"><datalist id="rm-cl">${app.contacts().map(p => `<option value="${app.esc(app.contactName(p))}">`).join('')}</datalist><button class="b p" id="rm-add">${T('add')}</button></div>
        <h4>${sel ? T('day') + ' ' + D().showIso(sel) : T('upcoming')}</h4>
        ${shown.map(app.ui.row).join('') || `<p class="empty">${T('none')}</p>`}`;
      },
      onMount(root) {
        const nav = n => () => { view.m += n; if (view.m > 12) { view.m = 1; view.y++ } if (view.m < 1) { view.m = 12; view.y-- } app.refresh() };
        root.querySelector('#rm-prev').onclick = nav(-1); root.querySelector('#rm-next').onclick = nav(1);
        const pm = root.querySelector('#rm-perm'); if (pm) pm.onclick = () => Notification.requestPermission().then(() => app.refresh());
        root.querySelector('#rm-add').onclick = async () => {
          const title = root.querySelector('#rm-t').value.trim(), date = D().dv(root.querySelector('#rm-d')); if (!title || !date) return;
          const cn = root.querySelector('#rm-c').value.trim(), c = app.contacts().find(p => app.contactName(p) === cn);
          const s = get(); s.items.push({id: 'r' + Date.now().toString(36), title, date, time: root.querySelector('#rm-h').value || '09:00', cid: c ? c.id : '', done: false});
          await app.store.set(s); app.refresh();
        };
        root.onclick = e => { const day = e.target.closest && e.target.closest('[data-day]'); if (day) { sel = sel === day.dataset.day ? null : day.dataset.day; app.refresh() } };
      }});
  }
});
