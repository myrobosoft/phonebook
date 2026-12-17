"""stage001 - Persian search normalization + clickable phones"""
from pathlib import Path
from _template import patch, ensure_once

def apply(root: Path):
    print("  -- stage001: search + clickable phones --")

    patch(root, "js/app.js",
        "const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-3);",
        "const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-3);\n"
        "const norm=s=>String(s??'').toLowerCase()\n"
        "  .replace(/[\\u064A\\u0649]/g,'\\u06CC')\n"
        "  .replace(/\\u0643/g,'\\u06A9')\n"
        "  .replace(/[\\u0623\\u0625\\u0622\\u0627]/g,'\\u0627')\n"
        "  .replace(/\\u0629/g,'\\u0647')\n"
        "  .replace(/[\\u064B-\\u065F\\u0670]/g,'')\n"
        "  .replace(/[\\u200C\\u200D]/g,' ')\n"
        "  .replace(/\\d/g,d=>'\\u06F0\\u06F1\\u06F2\\u06F3\\u06F4\\u06F5\\u06F6\\u06F7\\u06F8\\u06F9'[d])\n"
        "  .replace(/\\s+/g,' ').trim();",
        "insert norm() after uid()")

    patch(root, "js/app.js",
        "const words=()=>S.q.trim().toLowerCase().split(/\\s+[\u203a>]?\\s*|[\u203a>]/).filter(Boolean);\nconst match=s=>{const w=words();s=s.toLowerCase();return w.every(x=>s.includes(x))};",
        "const words=()=>norm(S.q).split(/[\\s\u203a>]+/).filter(Boolean);\n"
        "const match=s=>{const w=words();if(!w.length)return true;const t=norm(s);return w.every(x=>t.includes(x))};",
        "words+match")

    patch(root, "js/app.js",
        "const phones=p=>(p.phones||[]).map(x=>`<div class=\"ph\"><span>${esc(lbl(x.label))}</span><b>${hl(nf(x.value))}</b>${ib('copy','copy',`data-v=\"${esc(x.value)}\"`,'',t('copied'))}</div>`).join('');",
        "const digits=s=>String(s??'').replace(/[\\u06F0-\\u06F9]/g,d=>'\\u06F0\\u06F1\\u06F2\\u06F3\\u06F4\\u06F5\\u06F6\\u06F7\\u06F8\\u06F9'.indexOf(d)).replace(/[^\\d+]/g,'');\n"
        "const phoneHref=x=>{const k=lblKey(x.label),v=String(x.value||'').trim();\n"
        "  if(k==='email')return 'mailto:'+v;\n"
        "  if(k==='web')return /^https?:\\/\\//i.test(v)?v:'https://'+v;\n"
        "  if(['mobile','landline','fax','whatsapp','ext'].includes(k)){const d=digits(v);return d?'tel:'+d:''}\n"
        "  if(k==='telegram')return 'https://t.me/'+v.replace(/^@/,'');\n"
        "  if(k==='instagram')return 'https://instagram.com/'+v.replace(/^@/,'');\n"
        "  if(k==='linkedin')return /^https?:\\/\\//i.test(v)?v:'https://'+v;\n"
        "  return ''};\n"
        "const phones=p=>(p.phones||[]).map(x=>{const h=phoneHref(x);const body=hl(nf(x.value));"
        "const inner=h?`<a href=\"${esc(h)}\" ${h.startsWith('http')?'target=\"_blank\" rel=\"noopener\"':''}>${body}</a>`:body;"
        "return `<div class=\"ph\"><span>${esc(lbl(x.label))}</span><b>${inner}</b>${ib('copy','copy',`data-v=\"${esc(x.value)}\"`,'',t('copied'))}</div>`}).join('');",
        "phones()")

    ensure_once(root, "css/style.css",
        "\n.ph a{color:inherit;text-decoration:none;border-bottom:1px dotted var(--ln)}\n"
        ".ph a:hover{color:var(--pri);border-bottom-color:var(--pri)}\n",
        "ph link styles")

    print("  -- done --")
