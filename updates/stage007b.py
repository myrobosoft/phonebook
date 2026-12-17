"""stage007b - offline UI: download JSON, clear local, offline banner
------------------------------------------------------------
- js/app.js: transferDialog gets offline buttons
- js/app.js: exportOfflineJSON() downloads data/contacts.json + companies.json
- js/app.js: render() shows offline banner in sidebar
"""
from pathlib import Path

def apply(root: Path):
    print("  -- stage007b: offline UI --")
    p = root / "js" / "app.js"
    if not p.exists():
        print("  (skip) app.js not found")
        return
    t = p.read_text(encoding="utf-8")
    changed = 0

    # 1) inject exportOfflineJSON() before exportJSON()
    old_exp = "function exportJSON(){"
    new_exp = (
        "function exportOfflineJSON(){"
        "const dl1=(txt,fn)=>{const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([txt],{type:'application/json'}));l.download=fn;l.click()};"
        "dl1(JSON.stringify(S.contacts,null,2),'contacts.json');"
        "setTimeout(()=>dl1(JSON.stringify(S.data,null,2),'companies.json'),300);"
        "toast('JSON saved: contacts.json + companies.json')}\n"
        "function clearOffline(){if(!confirm('Clear offline memory? This cannot be undone.'))return;clearLocal();toast('offline memory cleared')}\n"
        "function exportJSON(){"
    )
    if "exportOfflineJSON" not in t and old_exp in t:
        t = t.replace(old_exp, new_exp, 1); changed += 1
        print("  (patched) exportOfflineJSON + clearOffline")
    else:
        print("  (skip) exportJSON anchor")

    # 2) transferDialog: add offline buttons after importSec div
    old_td = "  <div class=\"ft\"><button class=\"b\" data-x-a=\"close\">${t('close')}</button></div>`;"
    new_td = (
        "  ${S.off?`<h3 style=\"margin-top:14px;color:var(--mut);font-size:13px\">Offline</h3>"
        "<div style=\"display:flex;flex-direction:column;gap:6px\">"
        "<button class=\"b p\" data-x-a=\"offdl\">Save JSON for data/ folder</button>"
        "<button class=\"b d\" data-x-a=\"offclr\">Clear offline memory</button>"
        "</div>`:''}\n"
        "  <div class=\"ft\"><button class=\"b\" data-x-a=\"close\">${t('close')}</button></div>`;"
    )
    if "data-x-a=\"offdl\"" not in t and old_td in t:
        t = t.replace(old_td, new_td, 1); changed += 1
        print("  (patched) transferDialog offline buttons")
    else:
        print("  (skip) transferDialog anchor")

    # 3) wire buttons in transferDialog onclick
    old_on = "    if(a==='impAuto')pickFile();"
    new_on = (
        "    if(a==='impAuto')pickFile();\n"
        "    if(a==='offdl')exportOfflineJSON();\n"
        "    if(a==='offclr')clearOffline();"
    )
    if "offdl" not in t.split("if(a==='impAuto')pickFile();")[1][:100] and old_on in t:
        t = t.replace(old_on, new_on, 1); changed += 1
        print("  (patched) transferDialog handlers")
    else:
        print("  (skip) transferDialog handlers")

    # 4) render() sidebar: add offline note + hint
    old_side = "'</small>`:''}${nav('persons','persons')}"
    new_side = (
        "'</small>`:''}${S.off?`<small style=\"padding:0 8px 8px;color:#e8c97a\">OFFLINE — changes saved locally. Use Transfer → Save JSON.</small>`:''}"
        "${nav('persons','persons')}"
    )
    if "OFFLINE —" not in t and old_side in t:
        t = t.replace(old_side, new_side, 1); changed += 1
        print("  (patched) sidebar offline note")
    else:
        print("  (skip) sidebar anchor")

    if changed:
        p.write_text(t, encoding="utf-8")
        print(f"  (wrote) js/app.js ({changed} change(s))")
    print("  -- done --")
