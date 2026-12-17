"""stage006b - add kbd-hint styles
------------------------------------------------------------
- css/style.css: append .kbd-hint rules
"""
from pathlib import Path

def apply(root: Path):
    print("  -- stage006b: kbd-hint css --")
    p = root / "css" / "style.css"
    if not p.exists():
        print("  (skip) style.css not found")
        return
    t = p.read_text(encoding="utf-8")
    if "kbd-hint" in t:
        print("  (skip) kbd-hint already present")
    else:
        css = (
            "\n#top .kbd-hint{color:var(--mut);font-size:12px;align-self:center;"
            "white-space:nowrap;padding-inline-start:4px}\n"
            "#top .kbd-hint kbd{background:var(--card);border:1px solid var(--ln);"
            "border-radius:6px;padding:1px 6px;font-family:inherit;font-size:11px;"
            "margin-inline:2px}\n"
            "@media(max-width:600px){#top .kbd-hint{display:none}}\n"
        )
        p.write_text(t + css, encoding="utf-8")
        print("  (patched) css/style.css kbd-hint")
    print("  -- done --")
