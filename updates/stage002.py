"""stage002 - Undo for person/company delete
------------------------------------------------------------
- js/app.js: add toastAction() after toast()
- js/app.js: rewrite delP2 and delC with snapshot + undo
- js/i18n.js: add 'undo' key (fa/en)
- css/style.css: style .toast-act button
"""
from pathlib import Path
from _template import patch, ensure_once

def apply(root: Path):
    print("  -- stage002: undo for delete --")

    patch(root, "js/app.js",
        "const toast=m=>{const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>e.classList.remove('on'),1800)};",
        "const toast=m=>{const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>e.classList.remove('on'),1800)};\n"
        "const toastAction=(m,label,fn,ms=6000)=>{const e=$('#toast');"
        "e.innerHTML='<span>'+m+'</span> <button class=\"toast-act\" type=\"button\">'+label+'</button>';"
        "e.classList.add('on');clearTimeout(toast.h);"
        "const b=e.querySelector('.toast-act');"
        "b.onclick=()=>{clearTimeout(toast.h);e.classList.remove('on');fn()};"
        "toast.h=setTimeout(()=>e.classList.remove('on'),ms)};",
        "toastAction")

    patch(root, "js/app.js",
        " if(a==='delP2'&&confirm(t('confirm'))){S.contacts=S.contacts.filter(p=>p.id!==id);S.data.companies.forEach(c=>walk(c.tree,n=>n.positions.forEach(p=>p.people=p.people.filter(x=>x!==id))));await saveC();await saveD();set({})}",
        " if(a==='delP2'){const snap={contacts:JSON.parse(JSON.stringify(S.contacts)),data:JSON.parse(JSON.stringify(S.data))};"
        "S.contacts=S.contacts.filter(p=>p.id!==id);"
        "S.data.companies.forEach(c=>walk(c.tree,n=>n.positions.forEach(p=>p.people=p.people.filter(x=>x!==id))));"
        "await saveC();await saveD();set({});"
        "toastAction(t('deleted'),t('undo'),async()=>{S.contacts=snap.contacts;S.data=snap.data;await saveC();await saveD();set({})})}",
        "delP2 undo")

    patch(root, "js/app.js",
        " if(a==='delC'&&confirm(t('confirm'))){const c=co(id);S.data.companies=S.data.companies.filter(x=>x!==c);await saveD(`${t('del')}: ${c.name}`);set({open:null})}",
        " if(a==='delC'){const c=co(id);const snap=JSON.parse(JSON.stringify(S.data));"
        "S.data.companies=S.data.companies.filter(x=>x!==c);"
        "await saveD(`${t('del')}: ${c.name}`);set({open:null});"
        "toastAction(t('deleted')+' '+c.name,t('undo'),async()=>{S.data=snap;await saveD();set({})})}",
        "delC undo")

    patch(root, "js/i18n.js",
        "deleted:'حذف شد',err:",
        "deleted:'حذف شد',undo:'بازگرداندن',err:",
        "i18n fa undo")

    patch(root, "js/i18n.js",
        "deleted:'Deleted',err:",
        "deleted:'Deleted',undo:'Undo',err:",
        "i18n en undo")

    ensure_once(root, "css/style.css",
        "\n#toast .toast-act{all:unset;cursor:pointer;margin-inline-start:10px;padding:3px 12px;border-radius:14px;background:var(--acc);color:#fff;font-weight:600}\n"
        "#toast .toast-act:hover{filter:brightness(1.1)}\n",
        "toast-act style")

    print("  -- done --")
