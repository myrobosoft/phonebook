"""stage010 - snapshot reads from data/*.json first, __RO__ as fallback
------------------------------------------------------------
- js/app.js: rewrite bootstrap so data/*.json takes precedence
             over embedded __RO__; __RO__ only used if files missing
"""
from pathlib import Path

def apply(root: Path):
    print("  -- stage010: bootstrap reads data/ first --")
    p = root / "js" / "app.js"
    if not p.exists():
        print("  (skip) app.js not found"); return
    t = p.read_text(encoding="utf-8")

    old_boot = (
        "(async()=>{if(window.__RO__){S.contacts=window.__RO__.contacts;S.data=window.__RO__.data;S.off=true}"
        "else{let ok=false;try{const r=await fetch('/api/contacts',{method:'GET'});"
        "if(r.ok){S.contacts=await r.json();S.data=await (await fetch('/api/companies')).json();ok=true}}catch{}"
        "if(!ok){S.off=true;const{contacts:lc,data:ld}=loadLocal();if(lc)S.contacts=lc;if(ld)S.data=ld;"
        "if(!S.contacts.length){try{const r=await fetch('data/contacts.json');if(r.ok)S.contacts=await r.json()}catch{}}"
        "if(!S.data.companies.length){try{const r=await fetch('data/companies.json');if(r.ok)S.data=await r.json()}catch{}}}}"
        "S.data.companies=S.data.companies||[];S.data.history=S.data.history||[];"
        "S.data.companies.forEach(c=>{if(!c.phones)c.phones=c.phone?[{label:'landline',value:c.phone}]:[]});"
        "S.contacts.forEach(p=>{if(!Array.isArray(p.tags))p.tags=[]});render()})();"
    )

    new_boot = (
        "(async()=>{"
        "let loaded=false;"
        # 1) try /api/ (server)
        "try{const r=await fetch('/api/contacts',{method:'GET'});"
        "if(r.ok){S.contacts=await r.json();S.data=await (await fetch('/api/companies')).json();loaded=true}}catch{}"
        # 2) try data/*.json relative to snapshot (works even with file://)
        "if(!loaded){"
        "try{const r=await fetch('data/contacts.json');if(r.ok){S.contacts=await r.json();"
        "const r2=await fetch('data/companies.json');if(r2.ok)S.data=await r2.json();"
        "loaded=true;S.off=true}}catch{}"
        "}"
        # 3) fallback: embedded __RO__
        "if(!loaded&&window.__RO__){S.contacts=window.__RO__.contacts;S.data=window.__RO__.data;S.off=true;loaded=true}"
        # 4) fallback: localStorage
        "if(!loaded){S.off=true;const{contacts:lc,data:ld}=loadLocal();if(lc)S.contacts=lc;if(ld)S.data=ld}"
        "S.data.companies=S.data.companies||[];S.data.history=S.data.history||[];"
        "S.data.companies.forEach(c=>{if(!c.phones)c.phones=c.phone?[{label:'landline',value:c.phone}]:[]});"
        "S.contacts.forEach(p=>{if(!Array.isArray(p.tags))p.tags=[]});render()})();"
    )

    if new_boot in t:
        print("  (skip) already patched")
    elif old_boot in t:
        t = t.replace(old_boot, new_boot, 1)
        p.write_text(t, encoding="utf-8")
        print("  (patched) bootstrap priority")
        print("  (wrote) js/app.js")
    else:
        print("  (skip) bootstrap pattern not found")
    print("  -- done --")
