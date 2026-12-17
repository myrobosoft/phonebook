"""stage008b - allow edit in snapshot UI
------------------------------------------------------------
- js/app.js: click handler no longer blocks edit when S.ro
- js/app.js: render() shows snapshot hint in sidebar
"""
from pathlib import Path

def apply(root: Path):
    print("  -- stage008b: snapshot edit UI --")
    p = root / "js" / "app.js"
    if not p.exists():
        print("  (skip) app.js not found"); return
    t = p.read_text(encoding="utf-8")
    changed = 0

    # 1) click handler: remove S.ro blocking
    old = "if(S.ro&&['addP','editP','addC','editC','delP2','delC','fav','addDept','addPos','ren','ext','delD','link','delP','imp','impv','impCsv','impAuto','clrH','rmph','snap','transfer'].includes(a))return;"
    new = "/* edit enabled even in snapshot; data goes to localStorage */"
    if new not in t and old in t:
        t = t.replace(old, new, 1); changed += 1
        print("  (patched) click handler unblock")
    else:
        print("  (skip) click handler pattern")

    # 2) sidebar: add snapshot hint
    old_s = "${S.ro?`<small style=\"padding:0 8px 8px\">${t('roNote')}<br>${date(window.__RO__.at)}</small>`:''}"
    new_s = "${S.ro?`<small style=\"padding:0 8px 8px;color:#e8c97a\">snapshot editable — changes in localStorage. Use Transfer to export.</small>`:''}"
    if new_s not in t and old_s in t:
        t = t.replace(old_s, new_s, 1); changed += 1
        print("  (patched) sidebar snapshot hint")
    else:
        print("  (skip) sidebar hint pattern")

    if changed:
        p.write_text(t, encoding="utf-8")
        print(f"  (wrote) js/app.js ({changed})")
    print("  -- done --")
