"""stage011c - app.js reads window.__CONTACTS__ / __COMPANIES__ first
------------------------------------------------------------
- js/app.js: bootstrap priority becomes:
   1) window.__CONTACTS__ (from <script src=data/...js>)
   2) /api/ (server)
   3) __RO__ (embedded snapshot)
   4) localStorage
- js/app.js: snapshot() also writes data/*.js references (not inline data)
"""
from pathlib import Path

def apply(root: Path):
    print("  -- stage011c: app.js reads globals --")
    p = root / "js" / "app.js"
    if not p.exists():
        print("  (skip) app.js not found"); return
    t = p.read_text(encoding="utf-8")

    # find current bootstrap
    import re
    m = re.search(r"\(async\(\)=>\{.*?\}\)\(\);", t, re.S)
    if not m:
        print("  (skip) bootstrap not found"); return

    new_boot = (
        "(async()=>{\n"
        "let loaded=false;\n"
        "if(window.__CONTACTS__&&Array.isArray(window.__CONTACTS__)){\n"
        "  S.contacts=window.__CONTACTS__;\n"
        "  S.data=window.__COMPANIES__||{companies:[],history:[]};\n"
        "  S.off=true; loaded=true;\n"
        "}\n"
        "if(!loaded){\n"
        "  try{const r=await fetch('/api/contacts',{method:'GET'});\n"
        "  if(r.ok){S.contacts=await r.json();S.data=await (await fetch('/api/companies')).json();loaded=true}}catch{}\n"
        "}\n"
        "if(!loaded&&window.__RO__){S.contacts=window.__RO__.contacts;S.data=window.__RO__.data;S.off=true;loaded=true}\n"
        "if(!loaded){S.off=true;const{contacts:lc,data:ld}=loadLocal();if(lc)S.contacts=lc;if(ld)S.data=ld}\n"
        "S.data.companies=S.data.companies||[];S.data.history=S.data.history||[];\n"
        "S.data.companies.forEach(c=>{if(!c.phones)c.phones=c.phone?[{label:'landline',value:c.phone}]:[]});\n"
        "S.contacts.forEach(p=>{if(!Array.isArray(p.tags))p.tags=[]});\n"
        "render()})();"
    )

    t = t[:m.start()] + new_boot + t[m.end():]
    p.write_text(t, encoding="utf-8")
    print("  (patched) bootstrap priority")
    print("  (wrote) js/app.js")
    print("  -- done --")
