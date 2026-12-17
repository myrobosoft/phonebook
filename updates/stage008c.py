"""stage008c - snapshot() uses document, not fetch
------------------------------------------------------------
- js/app.js: rewrite snapshot() to rebuild HTML from live DOM
             (works in file:// because no fetch)
- js/app.js: add 'resnap' button in transfer dialog
"""
from pathlib import Path

def apply(root: Path):
    print("  -- stage008c: snapshot without fetch --")
    p = root / "js" / "app.js"
    if not p.exists():
        print("  (skip) app.js not found"); return
    t = p.read_text(encoding="utf-8")
    changed = 0

    # 1) replace snapshot() implementation
    old_snap = ("async function snapshot(){try{const[css,i18n,app]=await Promise.all(['css/style.css','js/i18n.js','js/app.js'].map(u=>fetch(u).then(r=>r.text())));"
                " const code=(i18n.replace('export const T','const T')+'\\n'+app.replace(/^import .*\\n/m,'')).replace(/<\\/script/gi,'<\\\\/script');"
                " const data=JSON.stringify({contacts:S.contacts,data:S.data,at:Date.now()}).replace(/</g,'\\\\u003c');"
                " dl(`<!doctype html><html lang=\"fa\" dir=\"rtl\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>${t('app')}</title><style>${css.replace(/,url\\([^)]*\\)/,'')}</style></head><body><aside id=\"side\"></aside><div id=\"wrap\"><header id=\"top\"></header><main id=\"main\"></main></div><dialog id=\"dlg\"></dialog><div id=\"toast\"></div><script>window.__RO__=${data}</script><script type=\"module\">${code}</script></body></html>`,'phonebook-readonly-'+new Date().toISOString().slice(0,10)+'.html','text/html')}catch{toast(t('err'))}}")

    new_snap = ("async function snapshot(){"
                "try{"
                "const css=$('style')?$('style').textContent:'';"
                "const scripts=[...document.querySelectorAll('script[type=\"module\"]')].map(s=>s.textContent).join('\\n');"
                "const code=scripts.replace(/<\\/script/gi,'<\\\\/script');"
                "const data=JSON.stringify({contacts:S.contacts,data:S.data,at:Date.now()}).replace(/</g,'\\\\u003c');"
                "const head=`<!doctype html><html lang=\"fa\" dir=\"rtl\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>${t('app')}</title><style>${css}</style></head><body><aside id=\"side\"></aside><div id=\"wrap\"><header id=\"top\"></header><main id=\"main\"></main></div><dialog id=\"dlg\"></dialog><div id=\"toast\"></div><script>window.__RO__=${data}<\\/script><script type=\"module\">`;"
                "dl(head+code+'<\\/script></body></html>','phonebook-readonly-'+new Date().toISOString().slice(0,10)+'.html','text/html');"
                "toast('new snapshot saved')"
                "}catch(e){toast('snapshot failed')}}")

    if old_snap in t:
        t = t.replace(old_snap, new_snap, 1); changed += 1
        print("  (patched) snapshot() rewritten")
    else:
        print("  (skip) snapshot() pattern not found")

    # 2) in snapshot mode, show 'Save snapshot' button in transfer dialog
    old_t = "    if(a==='offdl')exportOfflineJSON();"
    new_t = ("    if(a==='offdl')exportOfflineJSON();\n"
             "    if(a==='resnap')snapshot();")
    if "if(a==='resnap')" not in t and old_t in t:
        t = t.replace(old_t, new_t, 1); changed += 1
        print("  (patched) resnap handler")
    else:
        print("  (skip) resnap handler pattern")

    # 3) add resnap button next to offdl
    old_btn = "<button class=\"b p\" data-x-a=\"offdl\">Save JSON for data/ folder</button>"
    new_btn = ("<button class=\"b p\" data-x-a=\"offdl\">Save JSON for data/ folder</button>"
               "<button class=\"b p\" data-x-a=\"resnap\">Save new snapshot (.html)</button>")
    if "data-x-a=\"resnap\"" not in t and old_btn in t:
        t = t.replace(old_btn, new_btn, 1); changed += 1
        print("  (patched) resnap button")
    else:
        print("  (skip) resnap button pattern")

    if changed:
        p.write_text(t, encoding="utf-8")
        print(f"  (wrote) js/app.js ({changed})")
    print("  -- done --")
