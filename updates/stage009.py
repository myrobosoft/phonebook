"""stage009 - hybrid snapshot: fetch or DOM, whichever works
------------------------------------------------------------
- js/app.js: snapshot() tries fetch first; on failure uses inline DOM
"""
from pathlib import Path

def apply(root: Path):
    print("  -- stage009: hybrid snapshot --")
    p = root / "js" / "app.js"
    if not p.exists():
        print("  (skip) app.js not found"); return
    t = p.read_text(encoding="utf-8")

    # find current snapshot() and replace it entirely
    import re
    # match 'async function snapshot(){' ... up to next 'async function importFile' or 'function exportJSON'
    m = re.search(r"async function snapshot\(\)\{.*?\}(?=\s*(?:async function importFile|function exportJSON|function pickFile))", t, re.S)
    if not m:
        print("  (skip) snapshot() not found")
        print("  -- done --")
        return

    new_snap = (
        "async function snapshot(){"
        "try{"
        "let css='',code='';"
        # try fetch first (works on http://)
        "try{"
        "const [c,i,a]=await Promise.all(['css/style.css','js/i18n.js','js/app.js'].map(u=>fetch(u).then(r=>r.text())));"
        "css=c;code=(i.replace('export const T','const T')+'\\n'+a.replace(/^import .*\\n/m,''));"
        "}catch{"
        # fallback: read from DOM (works on file:// snapshot)
        "css=[...document.querySelectorAll('style')].map(s=>s.textContent).join('\\n');"
        "code=[...document.querySelectorAll('script[type=\"module\"]')].map(s=>s.textContent).join('\\n');"
        "if(!code&&window.__RO__){toast('cannot rebuild snapshot from this file');return}"
        "}"
        "code=code.replace(/<\\/script/gi,'<\\\\/script');"
        "const data=JSON.stringify({contacts:S.contacts,data:S.data,at:Date.now()}).replace(/</g,'\\\\u003c');"
        "const SCRIPT_OPEN='<'+'script>';"
        "const SCRIPT_OPEN_M='<'+'script type=\"module\">';"
        "const SCRIPT_CLOSE='<'+'\\\\/script>';"
        "const html='<!doctype html><html lang=\"fa\" dir=\"rtl\"><head><meta charset=\"utf-8\">'"
        "+'<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">'"
        "+'<title>'+t('app')+'</title><style>'+css+'</style></head><body>'"
        "+'<aside id=\"side\"></aside><div id=\"wrap\"><header id=\"top\"></header><main id=\"main\"></main></div>'"
        "+'<dialog id=\"dlg\"></dialog><div id=\"toast\"></div>'"
        "+SCRIPT_OPEN+'window.__RO__='+data+SCRIPT_CLOSE"
        "+SCRIPT_OPEN_M+code+SCRIPT_CLOSE"
        "+'</body></html>';"
        "dl(html,'phonebook-readonly-'+new Date().toISOString().slice(0,10)+'.html','text/html');"
        "toast('snapshot saved')"
        "}catch(e){toast('snapshot failed: '+e.message)}}"
    )

    t = t[:m.start()] + new_snap + t[m.end():]
    p.write_text(t, encoding="utf-8")
    print("  (patched) snapshot() hybrid")
    print("  (wrote) js/app.js")
    print("  -- done --")
