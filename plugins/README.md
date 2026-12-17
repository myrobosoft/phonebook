# Phonebook plugins

A plugin is a folder `plugins/<id>/` with `plugin.json` ({name, version, description, entry}) and a plain script (`plugin.js`) that calls `PB.register({...})`.
Enable it from the sidebar: 🧩 Plugins (admin). Enabled plugins are embedded into offline HTML copies automatically.
**Plugins run with full page privileges — only enable code you trust.**

```js
PB.register({
  id: 'myplugin', name: 'My plugin',
  i18n: {fa: {title: '...'}, en: {title: '...'}},     // optional strings, read with app.t('title')
  merge(local, incoming) { return local },             // optional: how to merge your data during sync (reviewed by the admin)
  setup(app) { ... }
});
```

`app` API: `t(k)`, `esc`, `nf`, `toast(msg)`, `lang`, `role()`, `contacts()`, `getContact(id)`, `contactName(p)`, `openContact(id)`,
`store.get()` / `await store.set(value)` (saved with the data: backups and sync include it), `registerView({id,title,icon,render(),onMount(root)})`,
`addCardWidget(p => html)`, `addSidebarButton({label,icon,onclick})`, `on('ready'|'render', fn)`, `refresh()`, `dialog(html, onSave)`,
`registerItemSource({id,label,list(),toggle?(id,done),remove?(id)})` (anything with a date: it shows up in the shared calendar with the same row look) and `items()` (all sources, incl. contact follow-ups), `companies()`, `history()`, `walk(tree,(node,path)=>...)`, `openCompany(id)`, `phones(contact)` (grouped by kind: mobile/landline/ext/email…), `ui.row(item)` (the shared row), plugin option `replaces:['followups']` to hide a core menu you take over,
`date` = calendar of the UI language (Jalali when Persian): `today()`, `parts(ms)`, `ms(y,m,d)`, `len(y,m)`, `firstCol(y,m)`, `monthName(m)`, `weekdays()`, `iso(ms)`, `fromIso(iso)`, `toIso(y,m,d)`, `show(ts)`, `showIso(iso)`, `dateField(id, iso, attrs)` + `dv(el)` (read its ISO value).

See `todo/` and `reminders/` for working examples.

Examples: `todo/` (tasks), `reminders/` (shared calendar), `today/` (read-only home page), `directory/` (printable phone directory from the chart).
