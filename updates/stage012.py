"""stage012 - fix snapshot() so script tags close properly
------------------------------------------------------------
- js/app.js: snapshot() rewritten
  - SCRIPT_CLOSE built as '</'+'script>' (no backslash)
  - reads CSS/JS from DOM (works in file://)
  - embeds current S.contacts and S.data
"""
from pathlib import Path
import re

def apply(root: Path):
    print("  -- stage012: fix snapshot --")
    p = root / "js" / "app.js"
    if not p.exists():
        print("  (skip) app.js not found"); return
    t = p.read_text(encoding="utf-8")

    # find snapshot() function
    m = re.search(r"async function snapshot\(\)\{.*?\}(?=\s*(?:async function importFile|function exportJSON|function pickFile))", t, re.S)
    if not m:
        print("  (skip) snapshot() not found"); return

    new_snap = (
        "async function snapshot(){"
        "try{"
        # try fetch first (works on http://)
        "let css='',code='';"
        "try{"
        "const [c,i,a]=await Promise.all(['css/style.css','js/i18n.js','js/app.js'].map(u=>fetch(u).then(r=>r.text())));"
        "css=c;"
        "code=(i.replace('export const T','const T')+'\\n'+a.replace(/^import .*\\n/m,''));"
        "}catch{"
        # fallback: read from DOM
        "css=[...document.querySelectorAll('style')].map(s=>s.textContent).join('\\n');"
        "code=[...document.querySelectorAll('script[type=\"module\"]')].map(s=>s.textContent).join('\\n');"
        "if(!code){toast('cannot rebuild snapshot from this file');return}"
        "}"
        # escape only what is inside the JS code (end of script block)
        # we do NOT use backslash for the actual closing tag
        "code=code.split('</'+'script>').join('<\\\\/'+'script>');"
        "const data=JSON.stringify({contacts:S.contacts,data:S.data,at:Date.now()}).replace(/</g,'\\\\u003c');"
        # build closing tag pieces so we don't accidentally break the outer HTML
        "const SO='<'+'script>';"
        "const SOM='<'+'script type=\"module\">';"
        "const SC='</'+'script>';"
        "const html='<!doctype html><html lang=\"fa\" dir=\"rtl\"><head><meta charset=\"utf-8\">'+"
        "'<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">'+"
        "'<title>'+t('app')+'</title><style>'+css+'</style></head><body>'+"
        "'<aside id=\"side\"></aside><div id=\"wrap\"><header id=\"top\"></header><main id=\"main\"></main></div>'+"
        "'<dialog id=\"dlg\"></dialog><div id=\"toast\"></div>'+"
        "SO+'window.__RO__='+data+SC+"
        "SOM+code+SC+"
        "'</body></html>';"
        "dl(html,'phonebook-readonly-'+new Date().toISOString().slice(0,10)+'.html','text/html');"
        "toast('snapshot saved')"
        "}catch(e){toast('snapshot failed: '+e.message)}}"
    )

    t = t[:m.start()] + new_snap + t[m.end():]
    p.write_text(t, encoding="utf-8")
    print("  (patched) snapshot()")
    print("  (wrote) js/app.js")
    print("  -- done --")
