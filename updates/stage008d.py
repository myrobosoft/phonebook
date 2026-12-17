"""stage008d - unhide snap/transfer in .ro
------------------------------------------------------------
- css/style.css: remove snap and transfer from .ro hide list
"""
from pathlib import Path

def apply(root: Path):
    print("  -- stage008d: unhide in .ro --")
    p = root / "css" / "style.css"
    if not p.exists():
        print("  (skip) style.css not found"); return
    t = p.read_text(encoding="utf-8")
    old = (".ro [data-a=addP],.ro [data-a=editP],.ro [data-a=addC],.ro [data-a=editC],"
           ".ro [data-a=delP2],.ro [data-a=delC],.ro [data-a=addDept],.ro [data-a=addPos],"
           ".ro [data-a=ren],.ro [data-a=ext],.ro [data-a=delD],.ro [data-a=link],"
           ".ro [data-a=delP],.ro [data-a=imp],.ro [data-a=impv],.ro [data-a=clrH],"
           ".ro [data-a=snap]{display:none!important}.ro [data-a=fav]{pointer-events:none}")
    # in snapshot, we now ALLOW editing: hide nothing
    new = "/* snapshot is editable: data goes to localStorage */"
    if new not in t and old in t:
        t = t.replace(old, new, 1)
        p.write_text(t, encoding="utf-8")
        print("  (patched) css .ro rules removed")
    else:
        print("  (skip) .ro rule pattern")
    print("  -- done --")
