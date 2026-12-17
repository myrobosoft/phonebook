/* Today plugin: a read-only home page. It only reads: items() (follow-ups, reminders, tasks...), the org chart and the change history. */
PB.register({
  id: 'today', name: 'Today',
  i18n: {
    fa: {title: 'خلاصهٔ امروز', overdue: 'دیرکرد', today: 'امروز', soon: '۷ روز آینده', nothing: 'موردی نیست', vacant: 'سمت‌های خالی', recent: 'آخرین تغییرها', stats: 'وضعیت کلی', people: 'مخاطب', companies: 'سازمان', units: 'واحد', positions: 'سمت', more: 'و موارد دیگر'},
    en: {title: 'Today', overdue: 'Overdue', today: 'Today', soon: 'Next 7 days', nothing: 'Nothing here', vacant: 'Vacant positions', recent: 'Recent changes', stats: 'Overview', people: 'Contacts', companies: 'Companies', units: 'Units', positions: 'Positions', more: 'and more'}
  },
  setup(app) {
    const T = k => app.t(k), D = () => app.date;
    app.registerView({id: 'home', title: T('title'), icon: '🏠',
      render() {
        const todayIso = D().iso(Date.now()), weekIso = D().iso(Date.now() + 7 * 864e5);
        const open = app.items().filter(x => x.date && !x.done).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
        const overdue = open.filter(x => x.date < todayIso), today = open.filter(x => x.date === todayIso), soon = open.filter(x => x.date > todayIso && x.date <= weekIso);
        const block = (title, list, cls) => `<section class="tdb ${cls || ''}"><h4>${title} <span class="bdg2">${app.nf(list.length)}</span></h4>${list.slice(0, 15).map(app.ui.row).join('') || `<p class="mut">${T('nothing')}</p>`}${list.length > 15 ? `<p class="mut">… ${T('more')}</p>` : ''}</section>`;
        let units = 0, positions = 0; const vac = [];
        app.companies().forEach(c => app.walk(c.tree || [], (n, path) => { units++; (n.positions || []).forEach(q => { positions++; if (!(q.people || []).filter(app.getContact).length) vac.push({co: c, path: [...path.map(x => x.name), n.name].join(' › '), title: q.title}) }) }));
        const hist = (app.history() || []).slice(0, 8);
        return `<div class="bar"><h3 style="margin:0">${T('title')} <small class="mut">${D().show(Date.now())}</small></h3></div>
        <div class="tdgrid">
          <div>${block(T('overdue'), overdue, 'bad')}${block(T('today'), today)}${block(T('soon'), soon)}</div>
          <div>
            <section class="tdb"><h4>${T('stats')}</h4><div class="stats"><span>${app.nf(app.contacts().length)} ${T('people')}</span><span>${app.nf(app.companies().length)} ${T('companies')}</span><span>${app.nf(units)} ${T('units')}</span><span>${app.nf(positions)} ${T('positions')}</span><span class="vac">${app.nf(vac.length)} ${app.t('vacant')}</span></div></section>
            <section class="tdb"><h4>${T('vacant')} <span class="bdg2">${app.nf(vac.length)}</span></h4>${vac.slice(0, 10).map(v => `<div class="pltask"><a href="#" data-co="${v.co.id}" style="flex:1">${app.esc(v.co.name)} › ${app.esc(v.path)} › <b>${app.esc(v.title)}</b></a></div>`).join('') || `<p class="mut">${T('nothing')}</p>`}${vac.length > 10 ? `<p class="mut">… ${T('more')}</p>` : ''}</section>
            <section class="tdb"><h4>${T('recent')}</h4>${hist.map(h => `<div class="pltask"><small>${D().show(h.t)}</small><span style="flex:1">${app.esc(h.what)}</span><small>${app.esc(h.who || '')}</small></div>`).join('') || `<p class="mut">${T('nothing')}</p>`}</section>
          </div></div>`;
      },
      onMount(root) {
        root.onclick = e => { const a = e.target.closest && e.target.closest('[data-co]'); if (a) { e.preventDefault(); app.openCompany(a.dataset.co) } };
      }});
    if (!document.getElementById('pb-today-css')) {
      const st = document.createElement('style'); st.id = 'pb-today-css';
      st.textContent = '.tdgrid{display:grid;grid-template-columns:3fr 2fr;gap:16px}@media(max-width:900px){.tdgrid{grid-template-columns:1fr}}.tdb{background:var(--card);border:1px solid var(--ln);border-radius:10px;padding:10px 14px;margin-bottom:14px}.tdb h4{margin:0 0 6px}.tdb.bad{border-color:#b3402f}.bdg2{background:var(--bg);border-radius:10px;padding:0 8px;font-size:12px;color:var(--mut)}';
      document.head.appendChild(st);
    }
  }
});
