/* Internal directory plugin: builds a printable phone directory from the org chart (unit > position > person). */
PB.register({
  id: 'directory', name: 'Internal Directory',
  i18n: {
    fa: {title: 'دفترچه تلفن داخلی', company: 'سازمان', unit: 'واحد', position: 'سمت', person: 'نام', ext: 'داخلی', mobile: 'موبایل', landline: 'ثابت', email: 'ایمیل', vacant: 'خالی', orphans: 'بدون سمت در چارت', showVac: 'سمت‌های خالی', print: 'چاپ / PDF', csv: 'CSV', filter: 'جستجو…', cols: 'ستون‌ها', none: 'سازمانی ثبت نشده', head: 'دفترچه تلفن داخلی', empty: 'مخاطبی نیست'},
    en: {title: 'Internal Directory', company: 'Company', unit: 'Unit', position: 'Position', person: 'Name', ext: 'Ext.', mobile: 'Mobile', landline: 'Landline', email: 'Email', vacant: 'Vacant', orphans: 'Not in the chart', showVac: 'Vacant positions', print: 'Print / PDF', csv: 'CSV', filter: 'Filter…', cols: 'Columns', none: 'No companies', head: 'Internal phone directory', empty: 'No contacts'}
  },
  setup(app) {
    const T = k => app.t(k), st = {co: '', ext: true, mobile: true, landline: false, email: false, vacant: true, orphans: true};
    const first = (p, k) => (app.phones(p)[k] || [])[0] || '';
    // rows grouped by unit: [{path, ext, rows:[{pos, p|null}]}]
    const build = c => {
      const groups = [], used = new Set();
      app.walk(c.tree || [], (n, path) => {
        const rows = [];
        (n.positions || []).forEach(q => {
          const ps = (q.people || []).map(app.getContact).filter(Boolean);
          if (ps.length) ps.forEach(p => { rows.push({pos: q.title, p}); used.add(p.id) });
          else if (st.vacant) rows.push({pos: q.title, p: null});
        });
        if (!rows.length && n.ext) rows.push({pos: '', p: null, unit: true});      // a unit with only an extension still belongs in the directory
        if (rows.length) groups.push({path: [...path.map(x => x.name), n.name].join(' › '), ext: n.ext || '', rows});
      });
      if (st.orphans) {
        const rows = app.contacts().filter(p => p.company === c.name && !used.has(p.id)).map(p => ({pos: p.title || '', p}));
        if (rows.length) groups.push({path: T('orphans'), ext: '', rows});
      }
      return groups;
    };
    const cell = (p, k, unitExt) => !p ? (k === 'ext' ? app.nf(unitExt) : '') : k === 'ext' ? app.nf(first(p, 'ext') || unitExt) : app.nf(first(p, k));
    const cols = () => ['ext', 'mobile', 'landline', 'email'].filter(k => st[k]);
    app.registerView({id: 'dir', title: T('title'), icon: '📒',
      render() {
        const cs = app.companies(); if (!cs.length) return `<p class="empty">${T('none')}</p>`;
        if (!cs.some(c => c.id === st.co)) st.co = cs[0].id;
        const c = cs.find(x => x.id === st.co), groups = build(c), cl = cols();
        const chk = (k, l) => `<label class="chip dr-chk"><input type="checkbox" data-k="${k}" ${st[k] ? 'checked' : ''}> ${l}</label>`;
        return `<div class="bar noprint dr-ctl"><select id="dr-co">${cs.map(x => `<option value="${x.id}" ${x.id === c.id ? 'selected' : ''}>${app.esc(x.name)}</option>`).join('')}</select>
          <input id="dr-q" type="search" placeholder="${T('filter')}"><span class="sp"></span>
          <button class="b" id="dr-csv">${T('csv')}</button><button class="b p" id="dr-print">${T('print')}</button></div>
        <div class="bar noprint dr-ctl"><small class="mut">${T('cols')}:</small>${chk('ext', T('ext'))}${chk('mobile', T('mobile'))}${chk('landline', T('landline'))}${chk('email', T('email'))}${chk('vacant', T('showVac'))}${chk('orphans', T('orphans'))}</div>
        <div class="dr-page"><h2 style="margin:6px 0">${app.esc(c.name)} — ${T('head')}</h2><small class="mut">${app.date.show(Date.now())}</small>
        ${groups.map(g => `<table class="dr"><caption>${app.esc(g.path)}${g.ext ? ` <small>(${T('ext')} ${app.nf(g.ext)})</small>` : ''}</caption>
          <thead><tr><th>${T('position')}</th><th>${T('person')}</th>${cl.map(k => `<th>${T(k)}</th>`).join('')}</tr></thead>
          <tbody>${g.rows.map(r => `<tr data-s="${app.esc((g.path + ' ' + r.pos + ' ' + (r.p ? app.contactName(r.p) : '')).toLowerCase())}"><td>${app.esc(r.pos)}</td><td>${r.p ? app.esc(app.contactName(r.p)) : r.unit ? '—' : `<em class="vac">${T('vacant')}</em>`}</td>${cl.map(k => `<td dir="ltr" style="text-align:start">${app.esc(cell(r.p, k, g.ext))}</td>`).join('')}</tr>`).join('')}</tbody></table>`).join('') || `<p class="empty">${T('empty')}</p>`}</div>`;
      },
      onMount(root) {
        root.querySelector('#dr-co').onchange = e => { st.co = e.target.value; app.refresh() };
        root.querySelectorAll('.dr-chk input').forEach(i => i.onchange = () => { st[i.dataset.k] = i.checked; app.refresh() });
        root.querySelector('#dr-print').onclick = () => window.print();
        root.querySelector('#dr-q').oninput = e => {
          const q = e.target.value.trim().toLowerCase();
          root.querySelectorAll('table.dr').forEach(t => { let any = false; t.querySelectorAll('tbody tr').forEach(r => { const ok = !q || (r.dataset.s || '').includes(q); r.style.display = ok ? '' : 'none'; if (ok) any = true }); t.style.display = any ? '' : 'none' });
        };
        root.querySelector('#dr-csv').onclick = () => {
          const c = app.companies().find(x => x.id === st.co); if (!c) return;
          const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"', out = [[T('company'), T('unit'), T('position'), T('person'), T('ext'), T('mobile'), T('landline'), T('email')].map(q).join(',')];
          build(c).forEach(g => g.rows.forEach(r => out.push([c.name, g.path, r.pos, r.p ? app.contactName(r.p) : r.unit ? '' : T('vacant'), r.p ? (first(r.p, 'ext') || g.ext) : g.ext, r.p ? first(r.p, 'mobile') : '', r.p ? first(r.p, 'landline') : '', r.p ? first(r.p, 'email') : ''].map(q).join(','))));
          const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\uFEFF' + out.join('\r\n')], {type: 'text/csv;charset=utf-8'})); a.download = 'directory-' + c.name + '.csv'; a.click();
        };
      }});
    if (!document.getElementById('pb-dir-css')) {
      const s = document.createElement('style'); s.id = 'pb-dir-css';
      s.textContent = 'table.dr{width:100%;border-collapse:collapse;margin:14px 0;background:var(--card)}table.dr caption{text-align:start;font-weight:700;padding:6px 4px;color:var(--pri)}table.dr th,table.dr td{border:1px solid var(--ln);padding:4px 8px;font-size:13px;text-align:start}table.dr th{background:var(--bg);color:var(--mut)}@media print{table.dr{page-break-inside:avoid;background:#fff}table.dr th{background:#eee}.dr-ctl{display:none!important}body,#wrap{background:#fff;color:#000}}';
      document.head.appendChild(s);
    }
  }
});
