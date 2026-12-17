"""stage008a - allow editing in snapshot (__RO__)
------------------------------------------------------------
- js/app.js: api() uses localStorage when S.ro too
- js/app.js: bootstrap sets off=true when __RO__
"""
from pathlib import Path

def apply(root: Path):
    print("  -- stage008a: edit-in-snapshot logic --")
    p = root / "js" / "app.js"
    if not p.exists():
        print("  (skip) app.js not found"); return
    t = p.read_text(encoding="utf-8")
    changed = 0

    # 1) api() : S.off -> (S.off || S.ro)
    old = "const api=async(m,n,b)=>{if(S.off){"
    new = "const api=async(m,n,b)=>{if(S.off||S.ro){"
    if new not in t and old in t:
        t = t.replace(old, new, 1); changed += 1
        print("  (patched) api() off-or-ro")
    else:
        print("  (skip) api() pattern")

    # 2) bootstrap: when __RO__, also set off=true
    old_b = "if(window.__RO__){S.contacts=window.__RO__.contacts;S.data=window.__RO__.data}"
    new_b = "if(window.__RO__){S.contacts=window.__RO__.contacts;S.data=window.__RO__.data;S.off=true}"
    if new_b not in t and old_b in t:
        t = t.replace(old_b, new_b, 1); changed += 1
        print("  (patched) bootstrap sets off for __RO__")
    else:
        print("  (skip) bootstrap pattern")

    if changed:
        p.write_text(t, encoding="utf-8")
        print(f"  (wrote) js/app.js ({changed})")
    print("  -- done --")
