"""stage006a - add fa shortcutHint
------------------------------------------------------------
- js/i18n.js: add shortcutHint for fa
"""
from pathlib import Path

def apply(root: Path):
    print("  -- stage006a: fa shortcutHint --")
    p = root / "js" / "i18n.js"
    if not p.exists():
        print("  (skip) i18n.js not found")
        return
    t = p.read_text(encoding="utf-8")
    old = "close:'بستن'}}"
    new = "close:'بستن',shortcutHint:'میان‌بر: / جستجو، N مخاطب جدید، Esc پاک‌کردن جستجو'}}"
    if "shortcutHint:'میان‌بر" in t:
        print("  (skip) fa shortcutHint already present")
    elif old in t:
        t = t.replace(old, new, 1)
        p.write_text(t, encoding="utf-8")
        print("  (patched) js/i18n.js fa shortcutHint")
    else:
        print("  (skip) fa pattern not found")
    print("  -- done --")
