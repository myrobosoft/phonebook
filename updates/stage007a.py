"""stage007a - offline detect + localStorage persistence
------------------------------------------------------------
- js/app.js: add S.off flag
- js/app.js: rewrite api() to use localStorage when offline
- js/app.js: add loadLocal/saveLocal helpers
- js/app.js: bootstrap detects server; if offline, use localStorage
"""
from pathlib import Path

def apply(root: Path):
    print("  -- stage007a: offline mode + localStorage --")
    p = root / "js" / "app.js"
    if not p.exists():
        print("  (skip) app.js not found")
        return
    t = p.read_text(encoding="utf-8")
    changed = 0

    # 1) add off flag to S
    old_s = "const S={ro:!!window.__RO__,lang:localStorage.lang||'fa',theme:localStorage.theme||'light',view:'persons',q:'',co:'',tag:'',sort:'name',open:null,contacts:[],data:{companies:[],history:[]}};"
    new_s = "const S={ro:!!window.__RO__,off:false,lang:localStorage.lang||'fa',theme:localStorage.theme||'light',view:'persons',q:'',co:'',tag:'',sort:'name',open:null,contacts:[],data:{companies:[],history:[]}};"
    if new_s not in t and old_s in t:
        t = t.replace(old_s, new_s, 1); changed += 1
        print("  (patched) S.off flag")
    else:
        print("  (skip) S definition")

    # 2) add localStorage helpers + rewrite api(), right before const api=
    old_api = "const api=async(m,n,b)=>{try{const r=await fetch('/api/'+n,{method:m,body:b&&JSON.stringify(b)});if(!r.ok)throw Error(r.status);return m==='GET'?r.json():0}catch(e){toast(t('err'));throw e}};"
    new_api = (
        "const LS={get k(){return 'phonebook_'+k},c:'phonebook_contacts',d:'phonebook_companies',at:'phonebook_offline_at'};\n"
        "const loadLocal=()=>{try{const c=localStorage.getItem(LS.c),d=localStorage.getItem(LS.d);"
        "return{contacts:c?JSON.parse(c):null,data:d?JSON.parse(d):null}}catch{return{contacts:null,data:null}}};\n"
        "const saveLocal=()=>{try{localStorage.setItem(LS.c,JSON.stringify(S.contacts));"
        "localStorage.setItem(LS.d,JSON.stringify(S.data));"
        "localStorage.setItem(LS.at,String(Date.now()))}catch{}};\n"
        "const clearLocal=()=>{localStorage.removeItem(LS.c);localStorage.removeItem(LS.d);localStorage.removeItem(LS.at)};\n"
        "const api=async(m,n,b)=>{"
        "if(S.off){"
        "if(m==='GET')return n==='contacts'?S.contacts:S.data;"
        "saveLocal();return 0}"
        "try{const r=await fetch('/api/'+n,{method:m,body:b&&JSON.stringify(b)});if(!r.ok)throw Error(r.status);"
        "return m==='GET'?r.json():0}catch(e){toast(t('err'));throw e}};"
    )
    if new_api not in t and old_api in t:
        t = t.replace(old_api, new_api, 1); changed += 1
        print("  (patched) api() + localStorage helpers")
    else:
        print("  (skip) api() pattern")

    # 3) rewrite bootstrap: detect server, fallback to localStorage
    old_boot = "(async()=>{try{if(window.__RO__){S.contacts=window.__RO__.contacts;S.data=window.__RO__.data}else[S.contacts,S.data]=await Promise.all([api('GET','contacts'),api('GET','companies')]);S.data.companies.forEach(c=>{if(!c.phones)c.phones=c.phone?[{label:'landline',value:c.phone}]:[]});S.contacts.forEach(p=>{if(!Array.isArray(p.tags))p.tags=[]})}catch{}render()})();"
    new_boot = (
        "(async()=>{"
        "if(window.__RO__){S.contacts=window.__RO__.contacts;S.data=window.__RO__.data}"
        "else{"
        "let ok=false;"
        "try{const r=await fetch('/api/contacts',{method:'GET'});if(r.ok){S.contacts=await r.json();"
        "S.data=await (await fetch('/api/companies')).json();ok=true}}catch{}"
        "if(!ok){"
        "S.off=true;"
        "const{contacts:lc,data:ld}=loadLocal();"
        "if(lc)S.contacts=lc;"
        "if(ld)S.data=ld;"
        "if(!S.contacts.length){try{const r=await fetch('data/contacts.json');if(r.ok)S.contacts=await r.json()}catch{}}"
        "if(!S.data.companies.length){try{const r=await fetch('data/companies.json');if(r.ok)S.data=await r.json()}catch{}}"
        "}"
        "}"
        "S.data.companies=S.data.companies||[];S.data.history=S.data.history||[];"
        "S.data.companies.forEach(c=>{if(!c.phones)c.phones=c.phone?[{label:'landline',value:c.phone}]:[]});"
        "S.contacts.forEach(p=>{if(!Array.isArray(p.tags))p.tags=[]});"
        "render()})();"
    )
    if new_boot not in t and old_boot in t:
        t = t.replace(old_boot, new_boot, 1); changed += 1
        print("  (patched) bootstrap detect")
    else:
        print("  (skip) bootstrap pattern")

    if changed:
        p.write_text(t, encoding="utf-8")
        print(f"  (wrote) js/app.js ({changed} change(s))")
    print("  -- done --")
