/* To-Do plugin. Tasks are an "item source": they share rows, colors, checkboxes and the calendar with follow-ups and reminders. */
PB.register({
  id: 'todo', name: 'To-Do',
  i18n: {
    fa: {title: 'کارها', add: 'افزودن', text: 'کار جدید…', contact: 'مخاطب (اختیاری)', empty: 'کاری ثبت نشده', open: 'باز', done: 'انجام‌شده'},
    en: {title: 'To-Do', add: 'Add', text: 'New task…', contact: 'Contact (optional)', empty: 'No tasks', open: 'Open', done: 'Done'}
  },
  merge(local, inc) {                       // sync: union by id, "done" wins
    const m = new Map((local.tasks || []).map(x => [x.id, x]));
    (inc.tasks || []).forEach(x => { const o = m.get(x.id); m.set(x.id, o ? {...o, done: o.done || x.done} : x) });
    return {tasks: [...m.values()]};
  },
  setup(app) {
    const T = k => app.t(k), get = () => app.store.get() || {tasks: []};
    const item = x => ({id: x.id, title: x.text, date: x.due, cid: x.cid, done: x.done});
    app.registerItemSource({
      id: 'todo', label: T('title'),
      list: () => get().tasks.filter(x => x.due).map(item),          // only dated tasks appear in the shared calendar
      toggle: async (id, v) => { const s = get(), x = s.tasks.find(y => y.id === id); if (x) { x.done = v; await app.store.set(s) } },
      remove: async id => { const s = get(); s.tasks = s.tasks.filter(y => y.id !== id); await app.store.set(s) }
    });
    const row = x => app.ui.row({...item(x), src: 'todo', srcLabel: T('title'), canToggle: true, canRemove: true});
    app.registerView({id: 'list', title: T('title'), icon: '☑',
      render() {
        const s = get(), open = s.tasks.filter(x => !x.done).sort((a, b) => (a.due || '9').localeCompare(b.due || '9')), done = s.tasks.filter(x => x.done);
        return `<div class="bar"><h3 style="margin:0">${T('title')}</h3></div>
        <div class="row"><input id="td-text" placeholder="${T('text')}">${app.date.dateField('td-due', '')}<input id="td-c" list="td-cl" placeholder="${T('contact')}"><datalist id="td-cl">${app.contacts().map(p => `<option value="${app.esc(app.contactName(p))}">`).join('')}</datalist><button class="b p" id="td-add">${T('add')}</button></div>
        <h4>${T('open')} (${app.nf(open.length)})</h4>${open.map(row).join('') || `<p class="empty">${T('empty')}</p>`}
        ${done.length ? `<h4>${T('done')} (${app.nf(done.length)})</h4>${done.map(row).join('')}` : ''}`;
      },
      onMount(root) {
        root.querySelector('#td-add').onclick = async () => {
          const text = root.querySelector('#td-text').value.trim(); if (!text) return;
          const cn = root.querySelector('#td-c').value.trim(), c = app.contacts().find(p => app.contactName(p) === cn);
          const s = get(); s.tasks.push({id: 't' + Date.now().toString(36), text, due: app.date.dv(root.querySelector('#td-due')), cid: c ? c.id : '', done: false});
          await app.store.set(s); app.refresh();
        };
      }});
    app.addCardWidget(p => { const n = get().tasks.filter(x => x.cid === p.id && !x.done).length; return n ? `<small class="ocl">☑ ${app.nf(n)}</small>` : '' });
  }
});
