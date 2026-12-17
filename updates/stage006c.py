"""stage006c - add kbd-hint next to search input
------------------------------------------------------------
- js/app.js: inject <span class="kbd-hint"> next to #q input
"""
from pathlib import Path

def apply(root: Path):
    print("  -- stage006c: kbd-hint in top bar --")
    p = root / "js" / "app.js"
    if not p.exists():
        print("  (skip) app.js not found")
        return
    t = p.read_text(encoding="utf-8")
    if "kbd-hint" in t:
        print("  (skip) kbd-hint already present")
        print("  -- done --")
        return
    old = '$(\'#top\').innerHTML=`<input type="search" placeholder="" id="q">`;'
    new = ('$(\'#top\').innerHTML=`<input type="search" placeholder="" id="q">'
           '<span class="kbd-hint"><kbd>/</kbd> <kbd>N</kbd></span>`;')
    if old in t:
        t = t.replace(old, new, 1)
        p.write_text(t, encoding="utf-8")
        print("  (patched) js/app.js top hint")
    else:
        print("  (skip) pattern not found in app.js")
    print("  -- done --")
