"""stage011b - index.html loads data/*.js via script tags
------------------------------------------------------------
- index.html: add <script src="data/contacts.js"> and companies.js
              before js/app.js
"""
from pathlib import Path

def apply(root: Path):
    print("  -- stage011b: index.html script tags --")
    p = root / "index.html"
    if not p.exists():
        print("  (skip) index.html not found"); return
    t = p.read_text(encoding="utf-8")

    old = '<script type="module" src="js/app.js"></script>'
    new = (
        '<script src="data/contacts.js"></script>\n'
        '<script src="data/companies.js"></script>\n'
        '<script type="module" src="js/app.js"></script>'
    )
    if 'data/contacts.js' in t:
        print("  (skip) already patched")
    elif old in t:
        t = t.replace(old, new, 1)
        p.write_text(t, encoding="utf-8")
        print("  (patched) index.html")
    else:
        print("  (skip) pattern not found")
    print("  -- done --")
