// Phonebook app: state (observer pattern), API, views. Vanilla ES modules.
import {T} from './i18n.js';
const S={ro:!!window.__RO__,ocv:'list',asof:'',zoom:1,unit:'',unitCo:'',ver:'',pend:0,role:'admin',off:false,dirty:false,base:'',pw:false,sel:new Set(),selMode:false,lang:localStorage.lang||'fa',theme:localStorage.theme||'light',view:'persons',q:'',co:'',tag:'',sort:'name',open:null,contacts:[],data:{companies:[],history:[]}};
const subs=[];let IDX=null;const set=p=>{IDX=null;Object.assign(S,p);subs.forEach(f=>f())};
const t=k=>T[S.lang][k]??k, $=s=>document.querySelector(s);
const nf=s=>S.lang==='fa'?String(s).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]):String(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const hl=s=>{s=esc(s);const w=S.q.trim().split(/\s+/).filter(Boolean).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));return w.length?s.replace(new RegExp('('+w.join('|')+')','gi'),'<mark>$1</mark>'):s};
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-3);
const norm=s=>String(s??'').toLowerCase()
  .replace(/[\u064A\u0649]/g,'\u06CC')
  .replace(/\u0643/g,'\u06A9')
  .replace(/[\u0623\u0625\u0622\u0627]/g,'\u0627')
  .replace(/\u0629/g,'\u0647')
  .replace(/[\u064B-\u065F\u0670]/g,'')
  .replace(/[\u200C\u200D]/g,' ')
  .replace(/\d/g,d=>'\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9'[d])
  .replace(/\s+/g,' ').trim();
const lev=(a,b)=>{const m=a.length,n=b.length;if(!m)return n;if(!n)return m;
  const d=new Array(n+1);for(let j=0;j<=n;j++)d[j]=j;
  for(let i=1;i<=m;i++){let prev=d[0];d[0]=i;for(let j=1;j<=n;j++){const tmp=d[j];
    d[j]=Math.min(d[j]+1,d[j-1]+1,prev+(a[i-1]===b[j-1]?0:1));prev=tmp}}
  return d[n]};
const fuzz=(tok,word)=>{const tol=tok.length<=4?1:tok.length<=8?2:3;return lev(tok,word)<=tol};
const avColor=s=>{const str=String(s??'?');let h=0;for(let i=0;i<str.length;i++){h=(h*31+str.charCodeAt(i))>>>0}
  const hue=h%360, sat=42+(h%20), light=S.theme==='dark'?42:48;
  return `hsl(${hue} ${sat}% ${light}%)`};
const date=ts=>new Date(ts).toLocaleString(S.lang==='fa'?'fa-IR':'en-GB');
const ico={star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',copy:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 012-2h9"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',del:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',plus:'<path d="M12 5v14M5 12h14"/>',link:'<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7L12 6M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7L12 18"/>',back:'<path d="M15 5l-7 7 7 7"/>'};
const I=n=>`<svg viewBox="0 0 24 24">${ico[n]}</svg>`;
const ib=(a,n,d='',on='',tip='')=>`<button class="ib ${on}" data-a="${a}" ${d} title="${esc(tip)}">${I(n)}</button>`;
const toast=m=>{const e=$('#toast');e.innerHTML='';e.textContent=m;e.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>e.classList.remove('on'),1800)};
const toastAction=(m,label,fn,ms=6000)=>{const e=$('#toast');e.innerHTML='<span>'+esc(m)+'</span> <button class="toast-act" type="button">'+esc(label)+'</button>';e.classList.add('on');clearTimeout(toast.h);const b=e.querySelector('.toast-act');b.onclick=()=>{clearTimeout(toast.h);e.classList.remove('on');fn()};toast.h=setTimeout(()=>e.classList.remove('on'),ms)};
const LS={c:'phonebook_contacts',d:'phonebook_companies',at:'phonebook_offline_at'};
const lk=k=>k+(S.base?'@'+S.base:'');
const loadLocal=()=>{try{const c=localStorage.getItem(lk(LS.c)),d=localStorage.getItem(lk(LS.d));return{contacts:c?JSON.parse(c):null,data:d?JSON.parse(d):null}}catch{return{contacts:null,data:null}}};
const saveLocal=()=>{try{localStorage.setItem(lk(LS.c),JSON.stringify(S.contacts));localStorage.setItem(lk(LS.d),JSON.stringify(S.data));localStorage.setItem(lk(LS.at),String(Date.now()));S.dirty=true}catch{toast(t('err'))}};
const clearLocal=()=>{[LS.c,LS.d,LS.at].forEach(k=>localStorage.removeItem(lk(k)));S.dirty=false};
const api=async(m,n,b)=>{if(S.off||S.ro){if(m==='GET')return n==='contacts'?S.contacts:S.data;saveLocal();return 0}try{const r=await fetch('/api/'+n,{method:m,body:b&&JSON.stringify(b)});if(r.status===401){loginScreen();throw Error('401')}if(r.status===403){toast(t('readOnly'));throw Error('403')}if(!r.ok)throw Error(r.status);return m==='GET'?r.json():0}catch(e){if(!['401','403'].includes(e.message))toast(t('err'));throw e}};
const saveC=async quiet=>{await api('PUT','contacts',S.contacts);if(!quiet)toast(t('saved'))};
const saveD=async(w,quiet)=>{if(w)S.data.history.unshift({t:Date.now(),who:localStorage.user||(localStorage.user=prompt(t('you'))||'-'),what:w});await api('PUT','companies',S.data);if(!quiet)toast(t('saved'))};
const co=id=>S.data.companies.find(c=>c.id===id);
const name=p=>`${p.first||''} ${p.last||''}`.trim();
const walk=(ns,f,path=[])=>ns.forEach(n=>{f(n,path);walk(n.children||[],f,[...path,n])});
const find=(ns,id)=>{for(const n of ns){if(n.id===id)return n;const r=find(n.children||[],id);if(r)return r}};
const listOf=(ns,id)=>ns.some(n=>n.id===id)?ns:ns.reduce((r,n)=>r||listOf(n.children||[],id),0);
const person=id=>S.contacts.find(p=>p.id===id);

// ---------- dialogs ----------
const ask=(html,onSave)=>{const d=$('#dlg');d.innerHTML=`<form method="dialog" id="f">${html}<div class="ft"><button class="b" type="button" data-x>${t('cancel')}</button><button class="b p">${t('save')}</button></div></form>`;
 d.querySelector('[data-x]').onclick=()=>d.close();$('#f').onsubmit=async e=>{e.preventDefault();if(await onSave(new FormData(e.target))!==false)d.close()};d.showModal()};
const fld=(k,v='',lbl,req,type='text',extra='')=>`<label>${t(lbl)}</label><input name="${k}" type="${type}" value="${esc(v)}" ${req?'required':''} ${extra}>`;
const img=f=>new Promise(res=>{if(!f||!f.size)return res(null);const r=new FileReader();r.onload=()=>{const i=new Image();i.onload=()=>{const s=Math.min(1,160/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*s;c.height=i.height*s;c.getContext('2d').drawImage(i,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.8))};i.src=r.result};r.readAsDataURL(f)});
const types=['mobile','landline','ext','fax','whatsapp','email','addr'];
const std=['mobile','landline','ext','fax','whatsapp','email','telegram','instagram','linkedin','web','addr'];
const lblKey=l=>std.find(k=>l===k||l===T.fa[k]||l===T.en[k])||l;
const lbl=l=>{const k=lblKey(l);return std.includes(k)?t(k):l};
const phRow=(p={})=>{const c=lblKey(p.label||'mobile'),s=std.includes(c);return `<div class="row"><select data-l>${std.map(k=>`<option value="${k}" ${k===c?'selected':''}>${t(k)}</option>`).join('')}<option value="__c" ${s?'':'selected'}>${t('other')}</option></select><input placeholder="${t('label')}" value="${s?'':esc(c)}" style="${s?'display:none':''}"><input dir="ltr" placeholder="${t('value')}" value="${esc(p.value)}"><button type="button" class="ib" data-a="rmph" title="${t('del')}">${I('del')}</button></div>`};
const phBlock=l=>`<label>${t('phones')}</label><div id="ph">${(l||[]).map(phRow).join('')}</div><button class="b" type="button" id="addph">${t('newPhone')}</button>`;
const readPh=()=>[...document.querySelectorAll('#ph .row')].map(r=>{const[s,c,v]=r.children;return{label:s.value==='__c'?c.value.trim():s.value,value:v.value.trim()}}).filter(x=>x.value);
const bindPh=()=>$('#addph').onclick=()=>$('#ph').insertAdjacentHTML('beforeend',phRow());
const tagsOf=p=>Array.isArray(p.tags)?p.tags:[];
const parseTags=s=>String(s||'').split(/[,،]/).map(x=>x.trim()).filter(Boolean).filter((v,i,a)=>a.indexOf(v)===i);
const inTag=p=>!S.tag||(S.tag==='__none'?!tagsOf(p).length:tagsOf(p).includes(S.tag));
const PAL=['#0f5c5c','#c98a1b','#a85a3a','#5a5f9a','#2f7d6d','#b0457a','#3b7dd8','#7a8f1f','#8a5cc2','#d1593c'];
const catColor=n=>(S.data.cats&&S.data.cats[n])||PAL[[...String(n)].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,0)%PAL.length];
const allCats=()=>[...new Set([...Object.keys(S.data.cats||{}),...S.contacts.flatMap(tagsOf)])].sort((a,b)=>a.localeCompare(b,S.lang));
const catCount=c=>S.contacts.filter(p=>c==='__none'?!tagsOf(p).length:tagsOf(p).includes(c)).length;
const safe=x=>String(x).replace(/[\\/:*?"<>|\s]+/g,'_');
const stamp=()=>new Date().toISOString().slice(0,10);
// ===== calendar: Jalali (Shamsi) when the UI is Persian, Gregorian otherwise =====
const JM=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'],GMN=['January','February','March','April','May','June','July','August','September','October','November','December'];
const jfmt=new Intl.DateTimeFormat('en-u-ca-persian-nu-latn',{timeZone:'UTC',year:'numeric',month:'numeric',day:'numeric'});
const toJ=ms=>{const o={};jfmt.formatToParts(new Date(ms)).forEach(x=>{if(x.type!=='literal'&&x.type!=='era')o[x.type]=+x.value});return{y:o.year,m:o.month,d:o.day}};
const jToMs=(jy,jm,jd)=>{let ms=Date.UTC(jy+621,2,21,12)+((jm-1)*30.4+jd-1)*864e5;const key=(a,b,c)=>a*372+(b-1)*31+c,tg=key(jy,jm,jd);for(let i=0;i<90;i++){const q=toJ(ms),c=key(q.y,q.m,q.d);if(c===tg)return ms;ms+=(c<tg?1:-1)*864e5}return ms};
const jLen=(y,m)=>m<=6?31:m<=11?30:Math.round((jToMs(y+1,1,1)-jToMs(y,12,1))/864e5);
const isFa=()=>S.lang==='fa';
const localMs=ts=>{const d=new Date(ts);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate(),12)};
const isoD=ts=>{if(!ts)return '';const d=new Date(ts);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const cal={
  parts:ms=>isFa()?toJ(ms):{y:new Date(ms).getUTCFullYear(),m:new Date(ms).getUTCMonth()+1,d:new Date(ms).getUTCDate()},
  ms:(y,m,d)=>isFa()?jToMs(y,m,d):Date.UTC(y,m-1,d,12),
  len:(y,m)=>isFa()?jLen(y,m):new Date(Date.UTC(y,m,0)).getUTCDate(),
  firstCol:(y,m)=>{const wd=new Date(cal.ms(y,m,1)).getUTCDay();return isFa()?(wd+1)%7:wd},
  monthName:m=>(isFa()?JM:GMN)[m-1],
  weekdays:()=>isFa()?['ش','ی','د','س','چ','پ','ج']:['S','M','T','W','T','F','S'],
  iso:ms=>new Date(ms).toISOString().slice(0,10),
  fromIso:iso=>{const[y,m,d]=iso.split('-').map(Number);return cal.parts(Date.UTC(y,m-1,d,12))},
  toIso:(y,m,d)=>cal.iso(cal.ms(y,m,d)),
  today:()=>cal.parts(localMs(Date.now()))
};
const pad2=n=>String(n).padStart(2,'0');
const showIso=iso=>{if(!iso)return '';const q=cal.fromIso(iso);return isFa()?nf(`${q.y}/${pad2(q.m)}/${pad2(q.d)}`):`${q.y}-${pad2(q.m)}-${pad2(q.d)}`};
const fmtD=ts=>ts?showIso(isoD(ts)):'';
const dateField=(id,iso,attr='')=>isFa()?`<span class="jdw"><input class="jd" readonly ${id?`id="${id}"`:''} data-iso="${iso||''}" value="${esc(showIso(iso))}" placeholder="${t('pickDate')}" ${attr}></span>`:`<input type="date" ${id?`id="${id}"`:''} value="${iso||''}" ${attr}>`;
const dv=el=>String(el.className||'').includes('jd')?(el.dataset.iso||''):el.value;
function openCal(inp){
  document.querySelectorAll('.jpop').forEach(x=>x.remove());
  let q=cal.fromIso(inp.dataset.iso||isoD(Date.now())),vy=q.y,vm=q.m;const pop=document.createElement('div');pop.className='jpop';
  const draw=()=>{const len=cal.len(vy,vm),fc=cal.firstCol(vy,vm),sel=inp.dataset.iso,td=isoD(Date.now());let c='';for(let i=0;i<fc;i++)c+='<span></span>';
    for(let d=1;d<=len;d++){const iso=cal.toIso(vy,vm,d);c+=`<button type="button" data-d="${d}" class="${iso===sel?'sel':''} ${iso===td?'td':''} ${(fc+d-1)%7===6?'fr':''}">${nf(d)}</button>`}
    pop.innerHTML=`<div class="jh"><button type="button" data-n="-1">›</button><b>${cal.monthName(vm)} ${nf(vy)}</b><button type="button" data-n="1">‹</button></div><div class="jg jw">${cal.weekdays().map(x=>`<i>${x}</i>`).join('')}</div><div class="jg">${c}</div><div class="jf"><button type="button" data-t="1">${t('today')}</button><button type="button" data-c="1">${t('clear')}</button></div>`};
  pop.onclick=e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();
    if(b.dataset.n){vm+=+b.dataset.n;if(vm>12){vm=1;vy++}if(vm<1){vm=12;vy--}draw();return}
    let iso;if(b.dataset.d)iso=cal.toIso(vy,vm,+b.dataset.d);else if(b.dataset.t)iso=isoD(Date.now());else if(b.dataset.c)iso='';else return;
    inp.dataset.iso=iso;inp.value=iso?showIso(iso):'';pop.remove();inp.dispatchEvent(new Event('change',{bubbles:true}))};
  draw();inp.parentNode.appendChild(pop);
}
document.addEventListener('click',e=>{const i=e.target.closest&&e.target.closest('input.jd');if(i){openCal(i);return}if(!(e.target.closest&&e.target.closest('.jpop')))document.querySelectorAll('.jpop').forEach(x=>x.remove())});
// ===== plugins =====
window.PB=window.PB||{q:[],register(p){this.q.push(p)}};
const PLUG=new Map(),PLV={},CARDW=[],SIDEB=[],EV={},PLUGMETA={};
const emit=(ev,...a)=>(EV[ev]||[]).forEach(f=>{try{f(...a)}catch(e){console.error(e)}});
const cardW=p=>CARDW.map(f=>{try{return f(p)||''}catch{return ''}}).join('');
const plNav=()=>Object.keys(PLV).map(k=>`<button data-a="plv" data-v="${k}" class="${S.view===k&&!S.q?'on':''}">${PLV[k].icon||'🧩'} ${esc(PLV[k].title)}</button>`).join('')+SIDEB.map((b,i)=>`<button data-a="plb" data-i="${i}">${b.icon||'🧩'} ${esc(b.label)}</button>`).join('');
const plView=()=>PLV[S.view]?PLV[S.view].render():persons();
function setupPlugin(pl){
  if(!pl||!pl.id||PLUG.has(pl.id))return;
  const own=k=>(pl.i18n&&pl.i18n[S.lang]&&pl.i18n[S.lang][k]);
  const app={id:pl.id,get lang(){return S.lang},role:()=>S.role,t:k=>own(k)??t(k),esc,nf,toast,
    contacts:()=>S.contacts,contactName:name,getContact:person,openContact:id=>{const c=person(id);if(c)set({view:'persons',q:name(c),open:null})},
    store:{get:()=>(S.data.plug||{})[pl.id],set:async v=>{(S.data.plug=S.data.plug||{})[pl.id]=v;await saveD(null,true)}},
    registerView:v=>{PLV['pl:'+pl.id+':'+v.id]={...v,title:v.title||pl.name||pl.id}},
    addCardWidget:f=>CARDW.push(f),registerItemSource:src=>ITEMSRC.push(src),items:itemsAll,ui:{row:itemRow},companies:()=>S.data.companies,history:()=>S.data.history,walk,openCompany:id=>set({view:'companies',open:id,q:'',unit:''}),phones:p=>{const o={};(p.phones||[]).forEach(x=>{const k=lblKey(x.label);(o[k]=o[k]||[]).push(x.value)});return o},addSidebarButton:b=>SIDEB.push(b),on:(ev,f)=>{(EV[ev]=EV[ev]||[]).push(f)},refresh:()=>render(),dialog:(html,onSave)=>ask(html,onSave),
    date:{...cal,dateField,dv,show:fmtD,showIso,isoD,localMs},
  };
  (pl.replaces||[]).forEach(r=>REPL.add(r));
  PLUG.set(pl.id,{pl,app});
  try{pl.setup(app)}catch(e){console.error('plugin',pl.id,e);toast(`${t('pluginErr')}: ${pl.id}`)}
}
async function loadPlugins(){
  window.PB.register=pl=>setupPlugin(pl);window.PB.q.splice(0).forEach(setupPlugin);
  if(S.off)return;
  try{const r=await fetch('/api/plugins');if(!r.ok)return;const list=await r.json();S.plugList=list;const on=new Set(S.data.plugOn||[]);
    for(const m of list){PLUGMETA[m.id]=m;if(!on.has(m.id)||PLUG.has(m.id))continue;
      await new Promise(res=>{const sc=document.createElement('script');sc.src=`/plugins/${m.id}/${m.entry}`;sc.dataset.plugin=m.id;sc.onload=sc.onerror=res;document.head.appendChild(sc)})}}catch{}
}
async function pluginDialog(){
  const d=$('#dlg'),list=S.plugList||[],on=new Set(S.data.plugOn||[]);
  d.innerHTML=`<h2>${t('plugins')}</h2><p class="mut">${t('plugNote')}</p><div class="pickl">${list.map(m=>`<label class="pickrow"><input type="checkbox" data-pl="${m.id}" ${on.has(m.id)?'checked':''}><span><b>${esc(m.name)}</b> <small>${esc(m.version||'')}</small><br><small>${esc(m.description||'')}</small></span></label>`).join('')||`<p class="empty">${t('noRes')}</p>`}</div><div class="ft"><button class="b" type="button" data-x>${t('cancel')}</button><button class="b p" type="button" id="plsave">${t('save')}</button></div>`;
  d.querySelector('[data-x]').onclick=()=>d.close();
  d.onchange=e=>{const i=e.target&&e.target.dataset&&e.target.dataset.pl;if(i===undefined)return;e.target.checked?on.add(i):on.delete(i)};
  $('#plsave').onclick=async()=>{S.data.plugOn=[...on];try{await saveD(null,true)}catch{}d.close();location.reload()};
  d.showModal();
}
// ===== sync wizard (one file, same on both sides) =====
const exportSyncFile=()=>dl(JSON.stringify({format:'phonebook-sync',v:1,origin:S.off?'offline':'server',at:Date.now(),contacts:S.contacts,companies:S.data},null,2),'phonebook-sync-'+stamp()+'.json','application/json');
function syncDialog(){
  const d=$('#dlg');
  d.innerHTML=`<h2>${t('sync')}</h2><p class="mut">${t('syncIntro')}</p>
  <div class="card" style="margin:8px 0"><b>① ${t('syncOut')}</b><p class="mut">${t('syncOutNote')}</p><button class="b p" type="button" data-a="syncExp">${t('syncExp')}</button></div>
  <div class="card" style="margin:8px 0"><b>② ${t('syncIn')}</b><p class="mut">${t(S.role==='viewer'?'syncInViewer':'syncInNote')}</p><button class="b" type="button" data-a="impAuto">${t('syncImp')}</button></div>
  ${S.off&&!S.ro?`<div class="card" style="margin:8px 0"><b>③ ${t('syncHtml')}</b><p class="mut">${t('syncHtmlNote')}</p><button class="b" type="button" data-a="snap">${t('snapNow')}</button></div>`:''}
  <div class="ft"><button class="b" type="button" data-x>${t('close')}</button></div>`;
  d.querySelector('[data-x]').onclick=()=>d.close();d.showModal();
}

const COUNTRIES=[['IR','ایران','Iran',98],['AF','افغانستان','Afghanistan',93],['IQ','عراق','Iraq',964],['TR','ترکیه','Turkey',90],['AE','امارات','UAE',971],['SA','عربستان','Saudi Arabia',966],['QA','قطر','Qatar',974],['KW','کویت','Kuwait',965],['BH','بحرین','Bahrain',973],['OM','عمان','Oman',968],['AZ','آذربایجان','Azerbaijan',994],['AM','ارمنستان','Armenia',374],['GE','گرجستان','Georgia',995],['TM','ترکمنستان','Turkmenistan',993],['UZ','ازبکستان','Uzbekistan',998],['KZ','قزاقستان','Kazakhstan',7],['RU','روسیه','Russia',7],['PK','پاکستان','Pakistan',92],['IN','هند','India',91],['CN','چین','China',86],['JP','ژاپن','Japan',81],['KR','کره جنوبی','South Korea',82],['DE','آلمان','Germany',49],['FR','فرانسه','France',33],['GB','بریتانیا','United Kingdom',44],['IT','ایتالیا','Italy',39],['ES','اسپانیا','Spain',34],['NL','هلند','Netherlands',31],['SE','سوئد','Sweden',46],['CH','سوئیس','Switzerland',41],['AT','اتریش','Austria',43],['BE','بلژیک','Belgium',32],['US','آمریکا','United States',1],['CA','کانادا','Canada',1],['MX','مکزیک','Mexico',52],['BR','برزیل','Brazil',55],['AU','استرالیا','Australia',61],['EG','مصر','Egypt',20],['ZA','آفریقای جنوبی','South Africa',27],['SY','سوریه','Syria',963],['LB','لبنان','Lebanon',961],['JO','اردن','Jordan',962],['PS','فلسطین','Palestine',970],['YE','یمن','Yemen',967],['TH','تایلند','Thailand',66],['MY','مالزی','Malaysia',60],['SG','سنگاپور','Singapore',65],['ID','اندونزی','Indonesia',62],['UA','اوکراین','Ukraine',380],['PL','لهستان','Poland',48],['GR','یونان','Greece',30]];
const DIALS=[...new Set(COUNTRIES.map(r=>String(r[3])))].sort((a,b)=>b.length-a.length);
const nat=v=>{let d=lat(String(v||'')).replace(/[^\d+]/g,'');if(!/\d{5}/.test(d))return '';const intl=d.startsWith('+')||d.startsWith('00');d=d.replace(/\D/g,'').replace(/^00/,'');if(intl||d.length>=12){const c=DIALS.find(x=>d.startsWith(x)&&d.length-x.length>=7);if(c)d=d.slice(c.length)}return d.replace(/^0+/,'')};
const pkey=v=>{const n=nat(v);return n.length>10?n.slice(-10):n};
const ccRow=c=>COUNTRIES.find(x=>x[0]===c);
const ccLabel=c=>{const r=ccRow(c);return r?`${S.lang==='fa'?r[1]:r[2]} (+${r[3]})`:(c||'')};
const ccNorm=v=>{v=String(v||'').trim().toUpperCase();if(!v)return '';if(ccRow(v))return v;const d=lat(v).replace(/\D/g,'');const r=d&&COUNTRIES.find(x=>String(x[3])===d);return r?r[0]:''};
const ccSel=v=>`<label>${t('country')}</label><select name="cc"><option value="">—</option>${COUNTRIES.map(r=>`<option value="${r[0]}" ${v===r[0]?'selected':''}>${S.lang==='fa'?r[1]:r[2]} (+${r[3]})</option>`).join('')}</select>`;
const itl=(p,v)=>{const d=lat(v).replace(/[^\d+]/g,'');const r=ccRow(p.cc);return r&&/^0(?!0)/.test(d)?'+'+r[3]+d.slice(1):d};
const validNid=x=>{if(!/^\d{10}$/.test(x)||/^(\d)\1{9}$/.test(x))return false;const c=+x[9],m=[...x.slice(0,9)].reduce((a,d,i)=>a+d*(10-i),0)%11;return m<2?c===m:c===11-m};
const padNid=x=>/^\d{8,9}$/.test(x)?x.padStart(10,'0'):x;
const asofTs=()=>S.asof?new Date(S.asof+'T23:59:59').getTime():0;
const hist=q=>{if(!q.history)q.history=(q.people||[]).map(id=>({id,name:name(person(id)||{}),from:null,to:null}));return q.history};
const hAdd=(q,id,from=Date.now())=>{const h=hist(q);if(!q.people.includes(id))q.people.push(id);if(!h.some(e=>e.id===id&&e.to==null))h.push({id,name:name(person(id)||{}),from,to:null})};
const hEnd=(q,id,to=Date.now())=>{hist(q).forEach(e=>{if(e.id===id&&e.to==null)e.to=to});q.people=q.people.filter(i=>i!==id)};
const holdersAt=(q,ts)=>(!ts||!q.history)?(q.people||[]).filter(person).map(i=>name(person(i))):q.history.filter(e=>(e.from==null||e.from<=ts)&&(e.to==null||e.to>ts)).map(e=>person(e.id)?name(person(e.id)):e.name);
const holdersAtIds=(q,ts)=>(!ts||!q.history)?(q.people||[]).filter(person).map(i=>({id:i,name:name(person(i))})):q.history.filter(e=>(e.from==null||e.from<=ts)&&(e.to==null||e.to>ts)).map(e=>({id:person(e.id)?e.id:'',name:person(e.id)?name(person(e.id)):e.name}));
const headsOf=nd=>(nd.positions||[]).filter(x=>x.head).flatMap(x=>(x.people||[]).filter(person).map(i=>name(person(i))));
const mgrFor=(path,n,q)=>{for(const nd of(q.head?[...path].reverse():[n,...[...path].reverse()])){const h=headsOf(nd);if(h.length)return h.join('، ')}return ''};
const parseD=v=>v?new Date(v+'T12:00:00').getTime():null;
const chartOf=id=>{if(!IDX){IDX={};S.data.companies.forEach(c=>walk(c.tree||[],(n,path)=>(n.positions||[]).forEach(q=>{const mg=mgrFor(path,n,q);(q.people||[]).forEach(i=>(IDX[i]=IDX[i]||[]).push({co:c.name,mgr:mg,path:[c.name,...path.map(x=>x.name),n.name,q.title].join(' › ')}))})))}return IDX[id]||[]};
const idLine=p=>{const a=[p.nid&&`${t('nid')}: ${hl(nf(p.nid))}`,p.pno&&`${t('pno')}: ${hl(nf(p.pno))}`,p.cc&&esc(p.cc)].filter(Boolean);return a.length?`<small class="ids">${a.join(' · ')}</small>`:''};
const chartLine=p=>chartOf(p.id).map(x=>`<small class="ocl"><a href="#" data-a="openCo" data-n="${esc(x.co)}">${hl(x.path)}</a></small>${x.mgr?`<small class="ocl">↑ ${t('manager')}: ${esc(x.mgr)}</small>`:''}`).join('');

function personForm(id){
 const p=person(id)||{phones:[{label:'mobile',value:''}],cc:localStorage.cc||'IR',tags:S.tag&&S.tag!=='__none'?[S.tag]:[]};
 ask(`<h2>${t(id?'edit':'add')}</h2>${fld('first',p.first,'first',1)}${fld('last',p.last,'last')}${fld('title',p.title,'title')}${fld('company',p.company,'company',0,'text','list="cl"')}<datalist id="cl">${S.data.companies.map(c=>`<option value="${esc(c.name)}">`).join('')}</datalist>${fld('dept',p.dept,'dept')}${fld('nid',p.nid,'nid',0,'text','inputmode="numeric" dir="ltr"')}${fld('pno',p.pno,'pno',0,'text','dir="ltr"')}${ccSel(p.cc)}
 <label>${t('cats')}</label><div class="catpick">${allCats().map(c=>`<label class="chip" style="--tc:${catColor(c)}"><input type="checkbox" name="cat" value="${esc(c)}" ${tagsOf(p).includes(c)?'checked':''}>${esc(c)}</label>`).join('')}</div><input name="newtags" placeholder="${t('tagHint')}">
 ${phBlock(p.phones)}
 <label>${t('note')}</label><textarea name="note">${esc(p.note)}</textarea><label>${t('photo')}</label><input type="file" name="photo" accept="image/*">`,
 async fd=>{const phones=readPh();
  const nid=lat(fd.get('nid')).replace(/\D/g,''),pno=lat(fd.get('pno')).trim(),cc=fd.get('cc')||'';
  if(nid){const o=S.contacts.find(x=>x.nid===nid&&x.id!==id);if(o){toast(t('nidDup')+': '+name(o));return false}
    if((!cc||cc==='IR')&&!validNid(nid)&&!confirm(t('nidBad')))return false}
  if(pno){const o=S.contacts.find(x=>x.pno===pno&&(x.company||'')===(fd.get('company')||'')&&x.id!==id);if(o){toast(t('pnoDup')+': '+name(o));return false}}
  if(cc)localStorage.cc=cc;
  const ph=await img(fd.get('photo')),now=Date.now(),o=person(id)||{id:uid(),created:now,fav:false};
  Object.assign(o,{first:fd.get('first').trim(),last:fd.get('last').trim(),title:fd.get('title'),company:fd.get('company'),dept:fd.get('dept'),nid,pno,cc,tags:[...new Set([...fd.getAll('cat'),...parseTags(fd.get('newtags'))])],note:fd.get('note'),phones,updated:now});if(ph)o.photo=ph;
  if(!id)S.contacts.push(o);await saveC();set({})});
 bindPh()}
function coForm(id){const c=co(id)||{tree:[]};
 ask(`<h2>${t(id?'edit':'add')}</h2>${fld('name',c.name,'name',1)}${fld('address',c.address,'address')}${ccSel(c.cc)}${phBlock(c.phones||[{label:'landline',value:''}])}${fld('web',c.web,'web')}${fld('desc',c.desc,'desc')}<label>${t('logo')}</label><input type="file" name="logo" accept="image/*">`,
 async fd=>{const lg=await img(fd.get('logo')),o=co(id)||{id:uid(),tree:[]},old=o.name;Object.assign(o,{name:fd.get('name').trim(),address:fd.get('address'),cc:fd.get('cc')||'',phones:readPh(),web:fd.get('web'),desc:fd.get('desc')});if(lg)o.logo=lg;if(id&&old!==o.name){S.contacts.forEach(p=>{if(p.company===old)p.company=o.name});await saveC()}
  if(!id){S.data.companies.push(o)}await saveD(`${t(id?'edit':'add')}: ${o.name}`);set({})});bindPh()}

// VCARD-START
const soc=['whatsapp','telegram','instagram','linkedin'];
const lat=s=>String(s??'').replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const vesc=s=>String(s??'').replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/([;,])/g,'\\$1');
const unesc=s=>s.replace(/\\([nN,;\\])/g,(m,c)=>/n/i.test(c)?'\n':c);
const dl=(txt,fn,type)=>{const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([txt],{type}));l.download=fn;l.click()};
const toVcf=p=>{const L=['BEGIN:VCARD','VERSION:3.0',`N:${vesc(p.last)};${vesc(p.first)};;;`,`FN:${vesc(name(p))}`],extra=[];let n=0;
 const grp=(prop,v,label)=>{n++;L.push(`item${n}.${prop}:${v}`,`item${n}.X-ABLabel:${vesc(label)}`)};
 if(p.company||p.dept)L.push(`ORG:${vesc(p.company)};${vesc(p.dept)}`);if(p.title)L.push('TITLE:'+vesc(p.title));
 if(p.nid)L.push('X-NATIONAL-ID:'+vesc(p.nid));if(p.pno)L.push('X-PERSONNEL-NO:'+vesc(p.pno));if(p.cc)L.push('X-COUNTRY:'+p.cc);
 if(tagsOf(p).length)L.push('CATEGORIES:'+tagsOf(p).map(vesc).join(','));
 (p.phones||[]).forEach(x=>{const k=lblKey(x.label),v=x.value;
  if(k==='mobile')L.push('TEL;TYPE=CELL:'+itl(p,v));else if(k==='landline')L.push('TEL;TYPE=WORK,VOICE:'+itl(p,v));else if(k==='fax')L.push('TEL;TYPE=WORK,FAX:'+itl(p,v));
  else if(k==='ext')grp('TEL',lat(v),t('ext'));else if(k==='email')L.push('EMAIL;TYPE=INTERNET:'+v);else if(k==='web')L.push('URL:'+v);
  else if(k==='addr')L.push('ADR;TYPE=WORK:;;'+vesc(v)+';;;;');else if(soc.includes(k))L.push(`X-SOCIALPROFILE;TYPE=${k}:${v}`);
  else if(/^[\d+\s()\-]+$/.test(lat(v)))grp('TEL',lat(v),k);else extra.push(k+': '+v)});
 const note=[p.note,...extra].filter(Boolean).join('\n');if(note)L.push('NOTE:'+vesc(note));
 if(p.photo)L.push('PHOTO;ENCODING=b;TYPE=JPEG:'+p.photo.split(',')[1]);L.push('END:VCARD');return L.join('\r\n')};
const parseVcf=txt=>txt.replace(/\r?\n[ \t]/g,'').split(/BEGIN:VCARD/i).slice(1).map(b=>{
 const p={id:uid(),created:Date.now(),updated:Date.now(),fav:false,first:'',last:'',title:'',company:'',dept:'',tags:[],note:'',phones:[]},lab={},rows=[];let fn='';
 b.split(/\r?\n/).forEach(l=>{const i=l.indexOf(':');if(i<0||/^END:/i.test(l))return;const[h,...par]=l.slice(0,i).split(';'),g=h.includes('.')?h.split('.')[0]:'',key=h.split('.').pop().toUpperCase();
  const r={g,key,par:par.join(';'),ty:par.join(';').toUpperCase(),v:l.slice(i+1)};if(key==='X-ABLABEL')lab[g]=r.v.replace(/_\$!<|>!\$_/g,'');else rows.push(r)});
 const push=(label,value)=>{if(value&&value.trim())p.phones.push({label,value:value.trim()})};
 rows.forEach(({g,key,par,ty,v})=>{const parts=v.split(/(?<!\\);/).map(unesc);
  if(key==='N'){p.last=parts[0]||'';p.first=parts[1]||''}else if(key==='FN')fn=unesc(v);else if(key==='ORG'){p.company=parts[0]||'';p.dept=parts[1]||''}
  else if(key==='TITLE')p.title=unesc(v);else if(key==='NOTE')p.note=unesc(v);
  else if(key==='X-NATIONAL-ID')p.nid=unesc(v);else if(key==='X-PERSONNEL-NO')p.pno=unesc(v);else if(key==='X-COUNTRY')p.cc=ccNorm(v);
  else if(key==='CATEGORIES')p.tags=String(v).split(',').map(x=>unesc(x).trim()).filter(Boolean);
  else if(key==='TEL')push(/FAX/.test(ty)?'fax':/CELL|MOBILE|IPHONE/.test(ty)?'mobile':lab[g]||'landline',v);
  else if(key==='EMAIL')push('email',v);
  else if(key==='URL'){const m=v.match(/instagram|t\.me|telegram|linkedin|wa\.me/i);push(m?{instagram:'instagram','t.me':'telegram',telegram:'telegram',linkedin:'linkedin','wa.me':'whatsapp'}[m[0].toLowerCase()]:lab[g]||'web',v)}
  else if(key==='ADR')push('addr',parts.filter(Boolean).join(' '));
  else if(key==='X-SOCIALPROFILE'||key==='IMPP'||key==='X-WHATSAPP'||key==='X-TELEGRAM'){const m=(par+key+v).match(/whatsapp|telegram|instagram|linkedin|twitter|facebook/i);const k=m?m[0].toLowerCase():'web';push(k,v.replace(/^(https?:\/\/|x-apple-)?/i,(mm,g1)=>g1?mm:'https://'))}
  else if(key==='PHOTO'&&/B(ASE)?64/.test(ty))p.photo='data:image/'+(/PNG/.test(ty)?'png':'jpeg')+';base64,'+v.trim()});
 if(!p.first&&!p.last&&fn){const w=fn.split(/\s+/);p.first=w.shift();p.last=w.join(' ')}return p}).filter(p=>p.first||p.last||p.phones.length);
// VCARD-END

// ---------- CSV ----------
const csvEsc = s => { s = String(s ?? ''); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s };
const csvRow = a => a.map(csvEsc).join(',');
const csvParse = txt => {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) {
      if (c === '"' && txt[i + 1] === '"') { cur += '"'; i++ }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = '' }
    else if (c === '\n' || c === '\r') {
      if (cur || row.length) { row.push(cur); rows.push(row); row = []; cur = '' }
      if (c === '\r' && txt[i + 1] === '\n') i++;
    } else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row) }
  return rows;
};

const P_COLS = ['first','last','title','company','dept','nid','pno','cc','tags','mobile','landline','ext','fax','whatsapp','email','telegram','instagram','linkedin','web','addr','note','fav'];
const P_MULTI = new Set(['mobile','landline','ext','fax','whatsapp','email','telegram','instagram','linkedin','web','addr']);

const exportContactsCSV = (list=S.contacts,base='contacts') => {
  const head = P_COLS.map(k => t(k));
  const lines = [csvRow(head)];
  list.forEach(p => {
    const byLabel = {};
    (p.phones || []).forEach(x => {
      const k = lblKey(x.label);
      (byLabel[k] ||= []).push(x.value);
    });
    lines.push(csvRow(P_COLS.map(k => {
      if (k === 'first') return p.first;
      if (k === 'last') return p.last;
      if (k === 'title') return p.title;
      if (k === 'company') return p.company;
      if (k === 'dept') return p.dept;
      if (k === 'tags') return tagsOf(p).join(' | ');
      if (k === 'note') return p.note;
      if (k === 'nid') return p.nid || '';
      if (k === 'pno') return p.pno || '';
      if (k === 'cc') return p.cc || '';
      if (k === 'fav') return p.fav ? '✓' : '';
      return (byLabel[k] || []).join(' | ');
    })));
  });
  dl('\uFEFF' + lines.join('\r\n'),
     base + '-' + stamp() + '.csv',
     'text/csv;charset=utf-8');
};

const exportCompaniesCSV = () => {
  const head = ['نام','آدرس','تلفن','فکس','وب‌سایت','توضیحات','ساختار'];
  const lines = [csvRow(head)];
  const dumpTree = ns => ns.map(n => n.name + (n.children?.length ? ' > ' + dumpTree(n.children) : '')).join(' | ');
  S.data.companies.forEach(c => {
    const ph = c.phones || [];
    const pick = lbl => ph.filter(x => lblKey(x.label) === lbl).map(x => x.value).join(' | ');
    lines.push(csvRow([c.name, c.address, pick('landline'), pick('fax'), c.web, c.desc, dumpTree(c.tree || [])]));
  });
  dl('\uFEFF' + lines.join('\r\n'),
     'companies-' + new Date().toISOString().slice(0, 10) + '.csv',
     'text/csv;charset=utf-8');
};

// ---------- org chart actions (with undo for delD/delP) ----------
async function orgAct(a,el){
  const c=co(S.open); if(!c) return;
  const dept=find(c.tree,el.dataset.d);
  let w=null, snap=null;

  if(a==='delD'){
    snap=JSON.parse(JSON.stringify(S.data));
    const parent=listOf(c.tree,dept.id);
    parent.splice(parent.indexOf(dept),1);
    w=`${t('del')}: ${dept.name}`;
    await saveD(w,true); set({});
    return toastAction(t('deptDel')+' '+dept.name, t('undo'), async()=>{
      S.data=snap; await saveD(null,true); set({}); toast(t('restored'))
    })
  }
  if(a==='delP'){
    snap=JSON.parse(JSON.stringify(S.data));
    const p=dept.positions.find(x=>x.id===el.dataset.p);
    dept.positions=dept.positions.filter(x=>x!==p);
    w=`${t('del')}: ${p.title}`;
    await saveD(w,true); set({});
    return toastAction(t('deptDel')+' '+p.title, t('undo'), async()=>{
      S.data=snap; await saveD(null,true); set({}); toast(t('restored'))
    })
  }

  if(a==='addDept'){const n=prompt(t('newDept'));if(!n)return;const d={id:uid(),name:n,ext:'',positions:[],children:[]};(dept?dept.children:c.tree).push(d);w=`${t('addDept')}: ${c.name} › ${n}`}
  if(a==='addPos'){const n=prompt(t('newPos'));if(!n)return;dept.positions.push({id:uid(),title:n,people:[]});w=`${t('addPos')}: ${dept.name} › ${n}`}
  if(a==='ren'||a==='ext')return unitDialog(dept.id);
  if(a==='link')return assignDialog(el.dataset.d,el.dataset.p);
  if(a==='renP')return posDialog(el.dataset.d,el.dataset.p);
  if(a==='posH')return posHistDialog(el.dataset.d,el.dataset.p);
  if(a==='moveD')return moveDialog(dept.id);
  if(a==='up'||a==='dn'){const l=listOf(c.tree,dept.id),i=l.indexOf(dept),j=a==='up'?i-1:i+1;if(j<0||j>=l.length)return;[l[i],l[j]]=[l[j],l[i]]}
  if(a==='unlink'){const p=dept.positions.find(x=>x.id===el.dataset.p);hEnd(p,el.dataset.id);w=`${t('unlinkT')}: ${p.title}`}
  await saveD(w); set({})
}
const tree=(ns,l=0)=>ns.map(n=>`<details open class="nd" data-l="${l%5}"><summary><b>${esc(n.name)}</b>${n.kind?`<small class="kind">${esc(n.kind)}</small>`:''}${n.ext?`<small>${t('ext')} ${nf(n.ext)}</small>`:''}<span class="acts">${ib('addDept','plus',`data-d="${n.id}"`,'',t('addDept'))}${ib('addPos','link',`data-d="${n.id}"`,'',t('addPos'))}${ib('ext','star',`data-d="${n.id}"`,'',t('ext'))}${ib('ren','edit',`data-d="${n.id}"`,'',t('rename'))}<button class="ib" type="button" data-a="unitSel" data-u="${n.id}" title="${t('filterUnit')}">👥</button><button class="ib" type="button" data-a="up" data-d="${n.id}">▲</button><button class="ib" type="button" data-a="dn" data-d="${n.id}">▼</button><button class="ib" type="button" data-a="moveD" data-d="${n.id}" title="${t('moveTo')}">⇄</button>${ib('delD','del',`data-d="${n.id}"`,'',t('del'))}</span></summary>
 ${n.positions.map(p=>{const ts=asofTs(),pp=p.people.filter(person),pa=`data-d="${n.id}" data-p="${p.id}"`;return `<div class="pos"><span class="pt">${p.head?'★ ':''}${esc(p.title)}</span>${ts?(holdersAt(p,ts).map(x=>`<u>${esc(x)}</u>`).join('')||`<em class="vac">${t('vacant')}</em>`):pp.length?pp.map(i=>`<u>${esc(name(person(i)))}<button class="xb" type="button" data-a="unlink" ${pa} data-id="${i}" title="${t('unlinkT')}">×</button></u>`).join(''):`<em class="vac">${t('vacant')}</em>`}${ts?'':ib('link','plus',pa,'',t('assign'))+ib('renP','edit',pa,'',t('renP'))+ib('delP','del',pa,'',t('del'))}<button class="ib" type="button" data-a="posH" ${pa} title="${t('tenure')}">🕘</button></div>`}).join('')}${tree(n.children,l+1)}</details>`).join('');

const ocTabs=()=>`<div class="bar noprint"><button class="b ${S.ocv!=='chart'?'p':''}" data-a="ocv" data-v="list">${t('ocList')}</button><button class="b ${S.ocv==='chart'?'p':''}" data-a="ocv" data-v="chart">${t('ocChart')}</button><span class="sp"></span><label class="asof">${t('asof')} ${dateField('',S.asof||'','data-f="asof"')}</label>${S.asof?`<button class="b" data-a="asofClr">✕</button>`:''}${S.ocv==='chart'?`<button class="b" data-a="zoom" data-z="-0.1">−</button><button class="b" data-a="zoom" data-z="0">${nf(Math.round((S.zoom||1)*100))}%</button><button class="b" data-a="zoom" data-z="0.1">+</button>`:`<button class="b" data-a="exAll" data-o="1" title="${t('expandAll')}">⊞</button><button class="b" data-a="exAll" data-o="0" title="${t('collapseAll')}">⊟</button>`}<button class="b" data-a="svgC">SVG</button></div>`;
const ocNode=(n,l)=>`<li><div class="nb ${S.unit===n.id?'sel':''}" data-a="unitSel" data-u="${n.id}" data-l="${l%5}"><b>${esc(n.name)}</b>${n.kind?`<small>${esc(n.kind)}</small>`:''}${n.ext?`<small>${t('ext')} ${nf(n.ext)}</small>`:''}${(n.positions||[]).map(q=>{const hs=holdersAtIds(q,asofTs());return `<div class="np"><span>${q.head?'★ ':''}${esc(q.title)}</span>${hs.length?hs.map(x=>`<u ${x.id?`data-a="openPerson" data-id="${x.id}"`:''}>${esc(x.name)}</u>`).join(''):`<em class="vac">${t('vacant')}</em>`}</div>`}).join('')}</div>${(n.children||[]).length?`<ul>${n.children.map(x=>ocNode(x,l+1)).join('')}</ul>`:''}</li>`;
const chart=c=>`<div class="ocw"><div class="oc" style="zoom:${S.zoom||1}"><ul><li><div class="nb root" data-a="unitClr" data-l="0"><b>${esc(c.name)}</b></div>${curTree(c).length?`<ul>${curTree(c).map(x=>ocNode(x,1)).join('')}</ul>`:''}</li></ul></div></div>`;
// ---------- views (fuzzy fallback + dynamic avatar) ----------
const words=()=>norm(S.q).split(/[\s›>]+/).filter(Boolean).map(w=>{const l=lat(w);return /^[+\d\-()]+$/.test(l)&&l.replace(/\D/g,'').length>=5?(norm(nat(l))||w):w});
const matchStrict=(hay,w)=>{const h=norm(hay);return w.every(x=>h.includes(x))};
const matchFuzzy=(hay,w)=>{const h=norm(hay);const toks=h.split(/\s+/);return w.every(x=>{
  if(h.includes(x))return true;
  return toks.some(tok=>fuzz(x,tok));
})};
const match=s=>{const w=words();if(!w.length)return true;return matchStrict(s,w)};
const matchSoft=s=>{const w=words();if(!w.length)return true;return matchFuzzy(s,w)};
const pHay=p=>[name(p),p.title,p.company,p.dept,p.note,p.nid,p.pno,ccLabel(p.cc),...chartOf(p.id).map(x=>x.path),...tagsOf(p),...(p.phones||[]).map(x=>x.value),...(p.phones||[]).map(x=>nat(x.value))].join(' ');
const digits=s=>String(s??'').replace(/[\u06F0-\u06F9]/g,d=>'\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9'.indexOf(d)).replace(/[^\d+]/g,'');
const phoneHref=x=>{const k=lblKey(x.label),v=String(x.value||'').trim();
  if(k==='email')return 'mailto:'+v;
  if(k==='web')return /^https?:\/\//i.test(v)?v:'https://'+v;
  if(['mobile','landline','fax','whatsapp','ext'].includes(k)){const d=digits(v);return d?'tel:'+d:''}
  if(k==='telegram')return 'https://t.me/'+v.replace(/^@/,'');
  if(k==='instagram')return 'https://instagram.com/'+v.replace(/^@/,'');
  if(k==='linkedin')return /^https?:\/\//i.test(v)?v:'https://'+v;
  return ''};
const phones=p=>(p.phones||[]).map(x=>{const h=phoneHref(x);const body=hl(nf(x.value));const inner=h?`<a href="${esc(h)}" ${h.startsWith('http')?'target="_blank" rel="noopener"':''}>${body}</a>`:body;return `<div class="ph"><span>${esc(lbl(x.label))}</span><b>${inner}</b>${ib('copy','copy',`data-v="${esc(x.value)}"`,'',t('copied'))}</div>`}).join('');
const tagChips=p=>{const ts=tagsOf(p);return ts.length?`<div class="tags">${ts.map(x=>`<button class="tag" style="--tc:${catColor(x)}" type="button" data-a="tagFilter" data-t="${esc(x)}">${esc(x)}</button>`).join('')}</div>`:''};
const avatar=(p,size='')=>{const ch=(p.first||p.name||'?')[0];
  if(p.photo||p.logo)return `<img class="av ${size}" src="${p.photo||p.logo}" alt="">`;
  return `<div class="av ${size}" style="background:${avColor(name(p)||p.name||'?')}">${esc(ch)}</div>`};
const card=p=>`<article class="card"><div class="head">${S.selMode?`<input type="checkbox" class="sel" data-a="sel" data-id="${p.id}" ${S.sel.has(p.id)?'checked':''}>`:''}${avatar(p)}<div style="flex:1"><h3>${hl(name(p))}</h3><small>${hl(p.title||'')}${p.title&&p.company?' · ':''}${p.company?`<a href="#" data-a="openCo" data-n="${esc(p.company)}">${hl(p.company)}</a>`:''}${p.dept?' · '+hl(p.dept):''}</small></div>${ib('fav','star',`data-id="${p.id}"`,p.fav?'on':'')}${ib('editP','edit',`data-id="${p.id}"`,'',t('edit'))}${ib('delP2','del',`data-id="${p.id}"`,'',t('del'))}<button class="ib" type="button" data-a="log" data-id="${p.id}" title="${t('interactions')}">📝${(p.log||[]).length?'<small>'+nf(p.log.length)+'</small>':''}</button></div>${tagChips(p)}${idLine(p)}${chartLine(p)}${phones(p)}${p.note?`<small>${hl(p.note)}</small><br>`:''}${lastLine(p)}${cardW(p)}<small>${t('updated')}: ${date(p.updated)}</small></article>`;
const personList=()=>{
  let l=S.contacts.filter(p=>(!S.co||p.company===S.co)&&inTag(p)&&match(pHay(p)));
  if(!l.length&&S.q.trim()){l=S.contacts.filter(p=>(!S.co||p.company===S.co)&&inTag(p)&&matchSoft(pHay(p)))}
  return l.sort((a,b)=>b.fav-a.fav||(S.sort==='date'?b.updated-a.updated:S.sort==='co'?(a.company||'').localeCompare(b.company||'',S.lang):name(a).localeCompare(name(b),S.lang)))};
const persons=()=>{
  const l=personList(),cos=[...new Set(S.contacts.map(p=>p.company).filter(Boolean))],tgs=allCats(),n=S.sel.size,dis=n?'':'disabled';
  const sb=S.selMode?`<div class="bar"><button class="b" data-a="selAll">${t('selAll')}</button><button class="b" data-a="selNone">${t('selNone')}</button><span class="selc">${nf(n)} ${t('selected')}</span><span class="sp"></span><button class="b p" data-a="bulkAdd" ${dis}>${t('addToCat')}</button><button class="b" data-a="bulkRm" ${dis}>${t('rmFromCat')}</button><button class="b" data-a="bulkExp" ${dis}>${t('exportSec')}</button><button class="b" data-a="merge" ${n===2?'':'disabled'}>${t('merge')}</button><button class="b" data-a="dups">${t('dups')}</button></div>`:'';
  return `<div class="bar"><select data-f="co"><option value="">${t('all')}</option>${cos.map(c=>`<option ${c===S.co?'selected':''}>${esc(c)}</option>`).join('')}</select><select data-f="tag"><option value="">${t('allTags')}</option>${tgs.map(g=>`<option ${g===S.tag?'selected':''}>${esc(g)}</option>`).join('')}<option value="__none" ${S.tag==='__none'?'selected':''}>${t('noCat')}</option></select><select data-f="sort">${['name','co','date'].map(k=>`<option value="${k}" ${k===S.sort?'selected':''}>${t('s_'+k)}</option>`).join('')}</select><span class="sp"></span><button class="b ${S.selMode?'p':''}" data-a="selMode">${S.selMode?t('cancel'):t('select')}</button><button class="b" data-a="expCat">${t('expByCat')}</button><button class="b p" data-a="addP">${t('add')}</button></div>${sb}${l.length?`<div class="grid">${l.map(card).join('')}</div>`:`<p class="empty">${t(S.q?'noRes':'empty')}</p>`}`};
const unitPeople=(c,uid)=>{const n=find(c.tree,uid);if(!n)return null;const ids=new Set(),names=[];walk([n],x=>{names.push(norm(x.name));(x.positions||[]).forEach(q=>(q.people||[]).forEach(i=>ids.add(i)))});return{n,ids,names}};
const staff=c=>{if(S.unitCo!==c.id){S.unit='';S.unitCo=c.id}
  let l=S.contacts.filter(p=>p.company===c.name),hd=t('people'),clr='';
  if(S.unit){const u=unitPeople(c,S.unit);if(u){l=S.contacts.filter(p=>u.ids.has(p.id)||(p.company===c.name&&u.names.includes(norm(p.dept||''))));hd=`${t('people')}: ${esc(u.n.name)}`;clr=`<button class="b" data-a="unitClr">✕ ${t('clearFilter')}</button>`}}
  if(!l.length&&!S.unit)return '';
  return `<h3 class="stf">${hd} <small>(${nf(l.length)})</small> ${clr}</h3>${l.length?`<div class="grid">${l.map(card).join('')}</div>`:`<p class="empty">${t('noRes')}</p>`}`};
const coStats=x=>{let u=0,pos=0,vac=0;walk(x.tree||[],n=>{u++;(n.positions||[]).forEach(q=>{pos++;if(!(q.people||[]).filter(person).length)vac++})});const n=S.contacts.filter(p=>p.company===x.name).length;return `<div class="stats"><span>${nf(n)} ${t('persons')}</span><span>${nf(u)} ${t('unitsW')}</span><span>${nf(pos)} ${t('posCnt')}</span>${vac?`<span class="vac">${nf(vac)} ${t('vacant')}</span>`:''}</div>`};
const companies=()=>{const c=co(S.open);
 if(c)return `<div class="bar"><button class="b" data-a="close">${t('companies')}</button><span class="sp"></span><button class="b" data-a="editC" data-id="${c.id}">${t('edit')}</button><button class="b d" data-a="delC" data-id="${c.id}">${t('del')}</button><button class="b noprint" data-a="verDlg">${t('versions')}</button><button class="b noprint" data-a="print">${t('print')}</button><button class="b p" data-a="addDept">${t('addDept')}</button></div><div class="card"><div class="head">${avatar(c)}<div><h3>${esc(c.name)}</h3><small>${esc([c.address,c.web].filter(Boolean).join(' · '))}</small></div></div><small>${esc(c.desc)}</small>${phones(c)}${ocTabs()}${S.ver?verBanner(c):''}${S.ocv==='chart'||S.ver?chart(c):(tree(c.tree)||`<p class="empty">${t('empty')}</p>`)}${staff(c)}</div>`;
 let l=S.data.companies.filter(x=>match([x.name,x.address,...(x.phones||[]).map(q=>q.value),x.desc].join(' ')));
 if(!l.length&&S.q.trim()){l=S.data.companies.filter(x=>matchSoft([x.name,x.address,...(x.phones||[]).map(q=>q.value),x.desc].join(' ')))}
 return `<div class="bar"><span class="sp"></span><button class="b" data-a="sampleChart">${t('chartSample')}</button><button class="b" data-a="expChart">${t('chartExport')}</button><button class="b" data-a="impAuto">${t('chartImport')}</button><button class="b p" data-a="addC">${t('add')}</button></div>${l.length?`<div class="grid">${l.map(x=>`<article class="card" data-a="open" data-id="${x.id}" style="cursor:pointer"><div class="head">${avatar(x)}<h3>${hl(x.name)}</h3></div><small>${hl(x.address||'')} ${hl(nf((x.phones||[]).map(q=>q.value).join(' · ')))}</small>${coStats(x)}</article>`).join('')}</div>`:`<p class="empty">${t('empty')}</p>`}`};
const history=()=>`<div class="bar"><span class="sp"></span><button class="b d" data-a="clrH">${t('clearH')}</button></div><table class="hist"><tr><th>${t('when')}</th><th>${t('who')}</th><th>${t('what')}</th></tr>${S.data.history.map(h=>`<tr><td>${date(h.t)}</td><td>${esc(h.who)}</td><td>${esc(h.what)}</td></tr>`).join('')}</table>`;
const results=()=>{
 const rows=[];S.data.companies.forEach(c=>walk(c.tree,(n,path)=>{const base=[c.name,...path.map(x=>x.name),n.name],ph=n.ext?` (${t('ext')} ${nf(n.ext)})`:'';
  const add=s=>{if(match(s))rows.push(s+ph)};add(base.join(' › '));n.positions.forEach(p=>{add([...base,p.title].join(' › '));p.people.forEach(i=>person(i)&&add([...base,p.title,name(person(i))].join(' › ')))})}));
 let ps=S.contacts.filter(p=>match(pHay(p)));
 let cs=S.data.companies.filter(x=>match([x.name,x.address,...(x.phones||[]).map(q=>q.value)].join(' ')));
 let fuzzy=false;
 if(S.q.trim()&&!ps.length&&!cs.length&&!rows.length){
   fuzzy=true;
   ps=S.contacts.filter(p=>matchSoft(pHay(p)));
   cs=S.data.companies.filter(x=>matchSoft([x.name,x.address,...(x.phones||[]).map(q=>q.value)].join(' ')));
 }
 const banner=fuzzy?`<p class="fuzzy-note">${t('fuzzyNote')}</p>`:'';
 return `${banner}${ps.length?`<h3>${t('persons')}</h3><div class="grid">${ps.map(card).join('')}</div>`:''}${cs.length?`<h3>${t('companies')}</h3><div class="grid">${cs.map(x=>`<article class="card" data-a="open" data-id="${x.id}" style="cursor:pointer"><h3>${hl(x.name)}</h3></article>`).join('')}</div>`:''}${rows.length?`<h3>${t('dept')}</h3>${rows.slice(0,60).map(r=>`<div class="card" style="margin:6px 0">${hl(r)}</div>`).join('')}`:''}${ps.length+cs.length+rows.length?'':`<p class="empty">${t('noRes')}</p>`}`};

// ---------- transfer dialog ----------
function transferDialog(){
  const d=$('#dlg');
  d.innerHTML=`<h2>${t('transferTitle')}</h2>
  <h3 style="margin-top:12px;color:var(--mut);font-size:13px">${t('exportSec')}</h3>
  <div style="display:flex;flex-direction:column;gap:6px">
    <button class="b p" data-x-a="expCat">${t('expByCat')}</button>
    <button class="b" data-x-a="exp">${t('export')}</button>
    <button class="b" data-x-a="expCsv">${t('csvExport')}</button>
    <button class="b" data-x-a="expCsvC">${t('exportCsvC')}</button>
    <button class="b" data-x-a="expChart">${t('chartExport')}</button>
    <button class="b" data-x-a="sampleChart">${t('chartSample')}</button>
    <button class="b" data-x-a="expv">${t('expv')}</button>
    <button class="b" data-x-a="expvF">${t('expvFiltered')}</button>
    <button class="b" data-x-a="snap">${t('snap')}</button>
  </div>
  <h3 style="margin-top:14px;color:var(--mut);font-size:13px">${t('importSec')}</h3>
  <div style="display:flex;flex-direction:column;gap:6px">
    <button class="b p" data-x-a="impAuto">${t('importAuto')}</button>
  </div>
  ${S.off?`<h3 style="margin-top:14px;color:var(--mut);font-size:13px">Offline</h3><div style="display:flex;flex-direction:column;gap:6px"><button class="b p" data-x-a="offdl">Save JSON for data/ folder</button><button class="b p" data-x-a="resnap">Save new snapshot (.html)</button><button class="b d" data-x-a="offclr">Clear offline memory</button></div>`:''}
  <div class="ft"><button class="b" data-x-a="close">${t('close')}</button></div>`;
  d.querySelectorAll('[data-x-a]').forEach(b=>b.onclick=()=>{
    const a=b.dataset.xA;
    if(a==='close')return d.close();
    if(a==='expCat'){d.close();return exportDialog()}
    if(a==='expChart')exportChartCSV();
    if(a==='sampleChart')sampleChartCSV();
    if(a==='exp')exportJSON();
    if(a==='expCsv')exportContactsCSV();
    if(a==='expCsvC')exportCompaniesCSV();
    if(a==='expv')dl(S.contacts.map(toVcf).join('\r\n')+'\r\n','contacts.vcf','text/vcard');
    if(a==='expvF')exportFilteredVcf();
    if(a==='snap')snapshot();
    if(a==='impAuto')pickFile();
    if(a==='offdl')exportOfflineJSON();
    if(a==='resnap')snapshot();
    if(a==='offclr')clearOffline();
    d.close();
  });
  d.showModal();
}
function exportFilteredVcf(){
  const l=personList();
  if(!l.length){toast(t('noRes'));return}
  exportList(l,'vcf','contacts-filtered');
}
function exportList(list,fmt,base){
  if(fmt==='vcf')dl(list.map(toVcf).join('\r\n')+'\r\n',`${base}-${stamp()}.vcf`,'text/vcard');
  else if(fmt==='csv')exportContactsCSV(list,base);
  else{const nm=new Set(list.map(p=>p.company).filter(Boolean)),cats={};
    allCats().forEach(c=>{if(list.some(p=>tagsOf(p).includes(c)))cats[c]=catColor(c)});
    dl(JSON.stringify({contacts:list,companies:{companies:S.data.companies.filter(c=>nm.has(c.name)),history:[],cats}},null,2),`${base}-${stamp()}.json`,'application/json')}
}
function exportDialog(def){
  const d=$('#dlg'),cats=allCats(),none=catCount('__none');
  let sc=def||(S.tag&&S.tag!=='__none'?'cats':'all');if(sc==='sel'&&!S.sel.size)sc='all';
  const rad=(v,l)=>`<label class="chip"><input type="radio" name="sc" value="${v}" ${v===sc?'checked':''}>${l}</label>`;
  const chk=(v,l,c,col)=>`<label class="chip" style="--tc:${col}"><input type="checkbox" name="xc" value="${esc(v)}" ${S.tag===v?'checked':''}>${esc(l)} <small>${nf(c)}</small></label>`;
  d.innerHTML=`<h2>${t('expByCat')}</h2><form id="xf"><label>${t('scope')}</label>
  <div class="catpick">${rad('all',t('scopeAll'))}${rad('cats',t('scopeCats'))}${rad('view',t('scopeView'))}${S.sel.size?rad('sel',`${t('scopeSel')} (${nf(S.sel.size)})`):''}</div>
  <div class="catpick" id="xc">${cats.map(c=>chk(c,c,catCount(c),catColor(c))).join('')}${none?chk('__none',t('noCat'),none,'var(--mut)'):''}</div>
  <label>${t('format')}</label><select name="fmt"><option value="vcf">vCard (.vcf)</option><option value="csv">Excel (CSV)</option><option value="json">JSON</option></select>
  <div class="catpick" id="xs"><label class="chip"><input type="checkbox" name="split">${t('splitFiles')}</label></div>
  <p class="mut" id="xn"></p>
  <div class="ft"><button class="b" type="button" data-x>${t('cancel')}</button><button class="b p" id="xg">${t('doExport')}</button></div></form>`;
  const f=$('#xf');
  const inC=(p,c)=>c==='__none'?!tagsOf(p).length:tagsOf(p).includes(c);
  const pick=()=>{const fd=new FormData(f),k=fd.get('sc'),xs=fd.getAll('xc');
    const l=k==='all'?S.contacts:k==='view'?personList():k==='sel'?S.contacts.filter(p=>S.sel.has(p.id)):S.contacts.filter(p=>xs.some(c=>inC(p,c)));
    return{k,xs,l,fmt:fd.get('fmt'),split:!!fd.get('split')}};
  const upd=()=>{const r=pick();$('#xc').style.display=r.k==='cats'?'':'none';$('#xs').style.display=r.k==='cats'&&r.xs.length>1?'':'none';
    $('#xn').textContent=nf(r.l.length)+' '+t('persons');$('#xg').disabled=!r.l.length};
  f.onsubmit=e=>{e.preventDefault();const r=pick();if(!r.l.length)return;const nmOf=c=>c==='__none'?t('noCat'):c;
    if(r.k==='cats'&&r.split&&r.xs.length>1){r.xs.forEach((c,i)=>{const l=r.l.filter(p=>inC(p,c));if(l.length)setTimeout(()=>exportList(l,r.fmt,'contacts-'+safe(nmOf(c))),i*350)})}
    else exportList(r.l,r.fmt,'contacts-'+(r.k==='cats'?safe(r.xs.map(nmOf).join('+')):{all:'all',view:'filtered',sel:'selected'}[r.k]));
    d.close()};
  f.addEventListener('input',upd);f.addEventListener('change',upd);upd();
  d.querySelector('[data-x]').onclick=()=>d.close();d.showModal();
}
function bulkDialog(kind){
  if(!S.sel.size)return;
  ask(`<h2>${t(kind==='add'?'addToCat':'rmFromCat')} (${nf(S.sel.size)})</h2><div class="catpick">${allCats().map(c=>`<label class="chip" style="--tc:${catColor(c)}"><input type="checkbox" name="cat" value="${esc(c)}">${esc(c)}</label>`).join('')}</div>${kind==='add'?`<input name="newtags" placeholder="${t('tagHint')}">`:''}`,
  async fd=>{const ch=[...fd.getAll('cat'),...(kind==='add'?parseTags(fd.get('newtags')):[])];if(!ch.length)return false;
    S.contacts.forEach(p=>{if(!S.sel.has(p.id))return;const cur=tagsOf(p);p.tags=kind==='add'?[...new Set([...cur,...ch])]:cur.filter(x=>!ch.includes(x));p.updated=Date.now()});
    await saveC(true);await saveD(t('cats')+': '+nf(S.sel.size),true);set({});toast(t('applied'))})}
function catDialog(){
  const d=$('#dlg');
  const row=(o,n,col,c)=>`<div class="row crow" data-o="${esc(o)}"><input type="color" value="${col}"><input value="${esc(n)}"><small>${nf(c)}</small><button type="button" class="ib" data-rm title="${t('del')}">${I('del')}</button></div>`;
  d.innerHTML=`<h2>${t('manageCats')}</h2><div id="crows">${allCats().map(c=>row(c,c,catColor(c),catCount(c))).join('')}</div><div class="row"><input id="cn" placeholder="${t('newCat')}"><button class="b" type="button" id="ca">${t('add')}</button></div><div class="ft"><button class="b" type="button" data-x>${t('cancel')}</button><button class="b p" type="button" data-s>${t('save')}</button></div>`;
  d.querySelector('#crows').onclick=e=>{const b=e.target.closest('[data-rm]');if(b){const r=b.closest('.crow');r.dataset.rm='1';r.style.display='none'}};
  const add=()=>{const n=$('#cn').value.trim();if(!n)return;$('#crows').insertAdjacentHTML('beforeend',row('',n,PAL[Math.floor(Math.random()*PAL.length)],0));$('#cn').value=''};
  $('#ca').onclick=add;$('#cn').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();add()}};
  d.querySelector('[data-x]').onclick=()=>d.close();
  d.querySelector('[data-s]').onclick=async()=>{
    const cats={};let tg=S.tag;
    [...d.querySelectorAll('.crow')].forEach(r=>{const o=r.dataset.o,n=r.children[1].value.trim()||o,col=r.children[0].value;
      if(r.dataset.rm){if(o){S.contacts.forEach(p=>{p.tags=tagsOf(p).filter(x=>x!==o)});if(tg===o)tg=''}return}
      if(!n)return;
      if(o&&n!==o){S.contacts.forEach(p=>{if(tagsOf(p).includes(o))p.tags=[...new Set(tagsOf(p).map(x=>x===o?n:x))]});if(tg===o)tg=n}
      cats[n]=col});
    S.data.cats=cats;
    try{await saveC(true);await saveD(t('cats'),true);d.close();set({tag:tg});toast(t('saved'))}catch{}};
  d.showModal();
}
function exportOfflineJSON(){const dl1=(txt,fn)=>{const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([txt],{type:'application/json'}));l.download=fn;l.click()};dl1(JSON.stringify(S.contacts,null,2),'contacts.json');setTimeout(()=>dl1(JSON.stringify(S.data,null,2),'companies.json'),300);toast('JSON saved: contacts.json + companies.json')}
function clearOffline(){if(!confirm('Clear offline memory? This cannot be undone.'))return;clearLocal();toast('offline memory cleared')}
function exportJSON(){const b=new Blob([JSON.stringify({contacts:S.contacts,companies:S.data},null,2)],{type:'application/json'}),l=document.createElement('a');l.href=URL.createObjectURL(b);l.download='phonebook-'+new Date().toISOString().slice(0,10)+'.json';l.click()}
function pickFile(){const i=document.createElement('input');i.type='file';i.accept='.json,.vcf,.vcard,.csv,text/vcard,application/json,text/csv';i.onchange=()=>importFile(i.files[0]);i.click()}

const catSide=()=>{const cs=allCats();if(!cs.length&&!S.contacts.length)return '';
 const on=c=>S.view==='persons'&&!S.q&&S.tag===c?'on':'';
 const b=(c,label,col)=>`<button data-a="catf" data-t="${esc(c)}" class="${on(c)}"><i class="dot" style="background:${col}"></i><span class="cn">${esc(label)}</span><small>${nf(catCount(c))}</small></button>`;
 return `<div class="catlist"><div class="cath">${t('cats')}</div>${cs.map(c=>b(c,c,catColor(c))).join('')}${cs.length&&catCount('__none')?b('__none',t('noCat'),'var(--mut)'):''}<button data-a="catMgr">⚙ ${t('manageCats')}</button></div>`};
const offNote=()=>!S.off?'':S.dirty?`<div class="offn warn"><small>${t('snapDirty')}</small><button data-a="snap">${t('snapNow')}</button></div>`:`<div class="offn"><small>${t('snapClean')}</small></div>`;
const secBtns=()=>S.off||S.ro?'':`<button data-a="pw">🔒 ${t('security')}</button>${S.pw&&S.role==='admin'?`<button data-a="vpw">👁 ${t('viewerPw')}</button>`:''}${S.pw?`<button data-a="logout">⏏ ${t('logout')}</button>`:''}${S.role==='admin'&&!S.off?`<button data-a="plgs">🧩 ${t('plugins')}</button>`:''}${S.role==='admin'?`<button data-a="rbk">⟲ ${t('rbk')}</button>`:''}${S.role==='admin'&&S.pw?`<button data-a="pend">📥 ${t('pending')}${S.pend?` (${nf(S.pend)})`:''}</button>`:''}`;
const authPost=b=>fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
function loginScreen(msg){
 let e=$('#lock');if(!e){e=document.createElement('div');e.id='lock';document.body.appendChild(e)}
 const h=document.documentElement;h.lang=S.lang;h.dir=S.lang==='fa'?'rtl':'ltr';h.dataset.theme=S.theme;
 e.innerHTML=`<form id="lf"><h2>${t('app')}</h2><label>${t('password')}</label><input type="password" name="pw" autocomplete="current-password" required><p class="err">${msg?esc(msg):''}</p><button class="b p">${t('login')}</button></form>`;
 e.querySelector('input').focus();
 $('#lf').onsubmit=async ev=>{ev.preventDefault();const pw=new FormData(ev.target).get('pw');
  try{const r=await authPost({action:'login',password:pw});if(r.ok){e.remove();return boot()}loginScreen(t(r.status===429?'tooMany':'wrongPw'))}catch{loginScreen(t('err'))}}}
async function logout(){try{await authPost({action:'logout'})}catch{}location.reload()}
const pwCall=async(body,msg,pw)=>{try{const r=await authPost(body);
 if(r.status===403){toast(t('wrongPw'));return false}if(r.status===429){toast(t('tooMany'));return false}if(!r.ok){toast(t('err'));return false}
 S.pw=pw;set({});toast(t(msg))}catch{toast(t('err'));return false}};
function settingsDialog(){
  const d=$('#dlg'),on=!S.off&&!S.ro,adm=S.role==='admin';
  const b=(a,ic,label,extra='')=>`<button class="b sbtn" type="button" data-a="${a}" data-sc="1">${ic} ${label}${extra}</button>`;
  d.innerHTML=`<h2>${t('settings')}</h2>${on?`<div class="sgrid">${b('pw','🔒',t('security'))}${S.pw&&adm?b('vpw','👁',t('viewerPw')):''}${adm?b('plgs','🧩',t('plugins')):''}${adm?b('rbk','⟲',t('rbk')):''}${adm&&S.pw?b('pend','📥',t('pending'),S.pend?` (${nf(S.pend)})`:''):''}${S.pw?b('logout','⏏',t('logout')):''}</div>`:`<p class="mut">${t('needServer')}</p>`}<div class="ft"><button class="b" type="button" data-x>${t('close')}</button></div>`;
  d.querySelector('[data-x]').onclick=()=>d.close();d.showModal();
}
function pwDialog(){
 if(S.off||S.ro)return toast(t('needServer'));
 const on=S.pw;
 ask(`<h2>${t('security')}</h2><p class="mut">${t(on?'pwOnNote':'pwOffNote')}</p>${on?`<label>${t('curPw')}</label><input type="password" name="cur" required autocomplete="current-password">`:''}<label>${t(on?'newPwKeep':'newPw')}</label><input type="password" name="n1" autocomplete="new-password" minlength="4" ${on?'':'required'}><label>${t('newPw2')}</label><input type="password" name="n2" autocomplete="new-password">`,
 async fd=>{const cur=fd.get('cur')||'',n1=fd.get('n1')||'',n2=fd.get('n2')||'';
  if(on&&!n1){if(!confirm(t('rmPwConfirm')))return false;return await pwCall({action:'remove',current:cur},'pwRemoved',false)}
  if(n1!==n2){toast(t('pwMismatch'));return false}
  return await pwCall({action:'set',password:n1,current:cur},on?'pwChanged':'pwSet',true)})}
function render(){{const qi=$('#q');if(qi&&qi.value!==undefined&&qi.value!==S.q&&document.activeElement!==qi)qi.value=S.q}document.body.classList.toggle('ro',S.ro);document.body.classList.toggle('viewer',S.role==='viewer');const h=document.documentElement;h.lang=S.lang;h.dir=S.lang==='fa'?'rtl':'ltr';h.dataset.theme=S.theme;document.title=t('app');
 const nav=(v,k)=>`<button data-a="nav" data-v="${v}" class="${S.view===v&&!S.q&&!(v==='persons'&&S.tag)?'on':''}">${t(k)}</button>`;
 $('#side').innerHTML=`<h1>${t('app')}</h1>${offNote()}${nav('persons','persons')}${nav('companies','companies')}${nav('history','history')}${REPL.has('followups')?'':nav('followups','followups')}${plNav()}${catSide()}<div class="sfoot"><button data-a="sync">⇅ ${t('sync')}</button><button data-a="transfer">⇄ ${t('transfer')}</button><button data-a="settings">⚙ ${t('settings')}${S.pend?`<span class="bdg">${nf(S.pend)}</span>`:''}</button><div class="srow"><button data-a="lang">${S.lang==='fa'?'English':'فارسی'}</button><button data-a="theme">${S.theme==='dark'?'☀':'☾'}</button></div></div>`;
 if(!$('#top input'))$('#top').innerHTML=`<input type="search" placeholder="" id="q"><span class="kbd-hint"><kbd>/</kbd> <kbd>N</kbd></span>`;$('#q').placeholder=t('search');
 $('#main').innerHTML=S.q.trim()?results():(({persons,companies,history,followups})[S.view]||plView)()}
subs.push(render);
subs.push(()=>{if(PLV[S.view]&&PLV[S.view].onMount&&!S.q.trim())PLV[S.view].onMount($('#main'));emit('render')});

async function saveHtml(html,fn){
 if(window.showSaveFilePicker){try{const h=await showSaveFilePicker({suggestedName:fn,types:[{description:'HTML',accept:{'text/html':['.html']}}]});const w=await h.createWritable();await w.write(new Blob([html],{type:'text/html'}));await w.close();S.dirty=false;set({});return toast(t('snapSaved'))}catch(e){if(e&&e.name==='AbortError')return}}
 dl(html,fn,'text/html');S.dirty=false;set({});toast(t('snapSaved'))}
async function snapshot(){try{let css='',code='';try{const [c,i,a]=await Promise.all(['css/style.css','js/i18n.js','js/app.js'].map(u=>fetch(u).then(r=>r.text())));css=c;code=(i.replace('export const T','const T')+'\n'+a.replace(/^import .*\n/m,''));}catch{css=[...document.querySelectorAll('style')].map(s=>s.textContent).join('\n');code=[...document.querySelectorAll('script[type="module"]')].map(s=>s.textContent).join('\n');if(!code){toast('cannot rebuild snapshot from this file');return}}code=code.split('</'+'script>').join('<\\/'+'script>');const data=JSON.stringify({contacts:S.contacts,data:S.data,at:Date.now()}).replace(/</g,'\\u003c');const SO='<'+'script>';let plugHtml='';for(const [id] of PLUG){let txt='';try{const m=PLUGMETA[id];if(m)txt=await fetch(`plugins/${id}/${m.entry}`).then(r=>r.ok?r.text():'')}catch{}if(!txt){const el=document.querySelector(`script[data-plugin="${id}"]`);if(el)txt=el.textContent}if(txt)plugHtml+='<'+`script data-plugin="${id}">`+txt.split('</'+'script>').join('<\\/'+'script>')+'</'+'script>'}const SOM='<'+'script type="module">';const SC='</'+'script>';const html='<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">'+'<meta name="viewport" content="width=device-width,initial-scale=1">'+'<title>'+t('app')+'</title><style>'+css+'</style></head><body>'+'<aside id="side"></aside><div id="wrap"><header id="top"></header><main id="main"></main></div>'+'<dialog id="dlg"></dialog><div id="toast"></div>'+SO+'window.PB={q:[],register(p){this.q.push(p)}}'+SC+plugHtml+SO+'window.__RO__='+data+SC+SOM+code+SC+'</body></html>';await saveHtml(html,'phonebook-offline-'+stamp()+'.html')}catch(e){toast('snapshot failed: '+e.message)}}
async function importFile(f){if(!f)return;try{const x=(await f.text()).replace(/^\uFEFF/,''),kind=detectKind(x,f.name);if(!kind)return toast(t('badFile'));
 if(S.role==='viewer')return propose(f.name,kind,x);
 startImport(kind,x,f.name)}catch{toast(t('badFile'))}}
document.addEventListener('click',async e=>{const el=e.target.closest('[data-a]');if(!el)return;const a=el.dataset.a,id=el.dataset.id;if(el.tagName==='A')e.preventDefault();if(el.dataset.sc)$('#dlg').close();/* edit enabled even in snapshot; data goes to localStorage */
 if(a==='nav')set({view:el.dataset.v,q:'',open:null,co:'',tag:'',selMode:false,ver:''});if(a==='lang'){localStorage.lang=S.lang==='fa'?'en':'fa';set({lang:localStorage.lang})}
 if(a==='theme'){localStorage.theme=S.theme==='dark'?'light':'dark';set({theme:localStorage.theme})}
 if(a==='transfer')transferDialog();
 if(a==='addP')personForm();if(a==='editP')personForm(id);if(a==='addC')coForm();if(a==='editC')coForm(id);
 if(a==='open')set({open:id,view:'companies',q:''});if(a==='close')set({open:null});if(a==='clrH'&&confirm(t('confirm'))){S.data.history=[];await saveD();set({})}if(a==='rmph')el.closest('.row').remove();if(a==='openCo'){e.preventDefault();const c=S.data.companies.find(x=>x.name===el.dataset.n);if(c)set({open:c.id,view:'companies',q:''})}
 if(a==='tagFilter')set({tag:el.dataset.t,view:'persons',q:''});
 if(a==='log')logDialog(id);
 if(a==='fuDone'){const q=person(id);if(q&&q.log[+el.dataset.i]){q.log[+el.dataset.i].done=true;q.updated=Date.now();await saveC(true);set({})}}
 if(a==='verDlg')verDialog();if(a==='verOff')set({ver:''});
 if(a==='pend')pendDialog();
 if(a==='merge'){if(S.sel.size!==2)return toast(t('need2'));const[x,y]=[...S.sel];mergeDialog(x,y)}
 if(a==='dups')dupDialog();
 if(a==='mergePair'){$('#dlg').close();mergeDialog(el.dataset.x1,el.dataset.y1)}
 if(a==='ocv')set({ocv:el.dataset.v});if(a==='asofClr')set({asof:''});if(a==='svgC'&&co(S.open))exportChartSVG(co(S.open));if(a==='print')window.print();
 if(a==='expChart')exportChartCSV();if(a==='sampleChart')sampleChartCSV();
 if(a==='catf')set({tag:el.dataset.t,view:'persons',q:'',open:null,co:''});
 if(a==='catMgr')catDialog();if(a==='expCat')exportDialog();
 if(a==='selMode')set({selMode:!S.selMode,sel:new Set()});
 if(a==='sel'){S.sel.has(id)?S.sel.delete(id):S.sel.add(id);set({})}
 if(a==='selAll')set({sel:new Set(personList().map(p=>p.id))});if(a==='selNone')set({sel:new Set()});
 if(a==='bulkAdd')bulkDialog('add');if(a==='bulkRm')bulkDialog('rm');if(a==='bulkExp')exportDialog('sel');
 if(a==='settings')settingsDialog();
 if(a==='unitSel'){set({unit:el.dataset.u,unitCo:S.open});setTimeout(()=>{const e2=document.querySelector('.stf');if(e2&&e2.scrollIntoView)e2.scrollIntoView({behavior:'smooth',block:'nearest'})},40)}
 if(a==='unitClr')set({unit:''});
 if(a==='openPerson'){const c0=person(id);if(c0)set({view:'persons',q:name(c0),open:null,selMode:false})}
 if(a==='zoom'){const z=+el.dataset.z;set({zoom:z===0?1:Math.min(2,Math.max(.4,(S.zoom||1)+z))})}
 if(a==='exAll')document.querySelectorAll('details.nd').forEach(x=>{x.open=!!+el.dataset.o});
 if(a==='itrm'){const it=el.dataset.it,k=it.indexOf('|');itemAct(it.slice(0,k),it.slice(k+1),'remove')}
 if(a==='pw')pwDialog();if(a==='sync')syncDialog();if(a==='syncExp')exportSyncFile();if(a==='plgs')pluginDialog();
 if(a==='plv')set({view:el.dataset.v,q:'',open:null});if(a==='plb'&&SIDEB[+el.dataset.i])SIDEB[+el.dataset.i].onclick();if(a==='vpw')viewerDialog();if(a==='rbk')backupDialog();if(a==='logout')logout();
 if(a==='copy'){await navigator.clipboard?.writeText(el.dataset.v);toast(t('copied'))}
 if(a==='fav'){const p=person(id);p.fav=!p.fav;await saveC();set({})}
 if(a==='delP2'){const snap={contacts:JSON.parse(JSON.stringify(S.contacts)),data:JSON.parse(JSON.stringify(S.data))};S.data.companies.forEach(c=>walk(c.tree,n=>n.positions.forEach(p=>{if(p.people.includes(id))hEnd(p,id)})));tombAdd(person(id));S.contacts=S.contacts.filter(p=>p.id!==id);await saveC(true);await saveD();set({});toastAction(t('deleted'),t('undo'),async()=>{S.contacts=snap.contacts;S.data=snap.data;await saveC(true);await saveD(null,true);set({});toast(t('restored'))})}
 if(a==='delC'){const c=co(id);const snap=JSON.parse(JSON.stringify(S.data));S.data.companies=S.data.companies.filter(x=>x!==c);await saveD(`${t('del')}: ${c.name}`,true);set({open:null});toastAction(t('deleted')+' '+c.name,t('undo'),async()=>{S.data=snap;await saveD(null,true);set({});toast(t('restored'))})}
 if(['addDept','addPos','ren','ext','delD','link','delP','renP','unlink','posH','moveD','up','dn'].includes(a))orgAct(a,el);
 if(a==='exp')exportJSON();
 if(a==='snap')snapshot();if(a==='expv')dl(S.contacts.map(toVcf).join('\r\n')+'\r\n','contacts.vcf','text/vcard');
 if(a==='expCsv')exportContactsCSV();
 if(a==='expCsvC')exportCompaniesCSV();
 if(a==='impCsv'){const i=document.createElement('input');i.type='file';i.accept='.csv,text/csv';i.onchange=()=>importFile(i.files[0]);i.click()}
 if(a==='impv'){const i=document.createElement('input');i.type='file';i.accept='.vcf,.vcard,text/vcard';i.onchange=()=>importFile(i.files[0]);i.click()}
 if(a==='imp'||a==='impAuto')pickFile();});
document.addEventListener('input',e=>{if(e.target.id==='q'){S.q=e.target.value;const p=e.target.selectionStart;render();$('#q').focus()}});
document.addEventListener('change',e=>{const it=e.target.dataset&&e.target.dataset.it;if(it){const k=it.indexOf('|');itemAct(it.slice(0,k),it.slice(k+1),'toggle',!!e.target.checked);return}if(e.target.matches('select[data-l]'))e.target.nextElementSibling.style.display=e.target.value==='__c'?'':'none';const f=e.target.dataset.f;if(f)set({[f]:dv(e.target)})});

// ---------- keyboard shortcuts ----------
document.addEventListener('keydown',e=>{
  const dlgOpen=$('#dlg')?.open;
  const tag=e.target.tagName;
  const inField=(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'||e.target.isContentEditable);
  if(e.key==='Escape'){
    if(dlgOpen){$('#dlg').close();e.preventDefault();return}
    if(S.q){set({q:''});e.preventDefault();return}
    return;
  }
  if(dlgOpen||inField||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='/'){
    e.preventDefault();
    const q=$('#q');if(q){q.focus();q.select()}
    return;
  }
  if(e.key==='n'||e.key==='N'){
    e.preventDefault();
    if(S.ro)return;
    set({view:'persons',q:''});
    personForm();
    return;
  }
});

function assignDialog(did,pid){
  const c=co(S.open),dept=c&&find(c.tree,did),pos=dept&&dept.positions.find(x=>x.id===pid);if(!pos)return;
  const d=$('#dlg'),chosen=new Set(),taken=new Set(pos.people);
  const list=q=>{const w=norm(q).split(/\s+/).filter(Boolean);
    const l=S.contacts.filter(p=>!taken.has(p.id)&&w.every(x=>norm(pHay(p)).includes(x))).slice(0,60);
    return l.map(p=>`<label class="pickrow"><input type="checkbox" value="${p.id}" ${chosen.has(p.id)?'checked':''}><span>${esc(name(p))}</span><small>${esc([p.title,p.company,p.nid].filter(Boolean).join(' · '))}</small></label>`).join('')||`<p class="empty">${t('noRes')}</p>`};
  d.innerHTML=`<h2>${t('assign')}: ${esc(pos.title)}</h2><input id="aq" type="search" placeholder="${t('search')}"><div id="al" class="pickl">${list('')}</div><label>${t('fromDate')}</label>${dateField('afd',isoD(Date.now()))}<label class="chip" style="display:flex;gap:6px;align-items:center;margin-top:8px"><input type="checkbox" id="asy" checked style="width:auto">${t('syncFill')}</label><div class="ft"><button class="b" type="button" data-x>${t('cancel')}</button><button class="b p" type="button" data-s>${t('save')}</button></div>`;
  $('#aq').oninput=e=>{$('#al').innerHTML=list(e.target.value)};
  $('#al').onchange=e=>{const i=e.target;if(i.type!=='checkbox')return;i.checked?chosen.add(i.value):chosen.delete(i.value)};
  d.querySelector('[data-x]').onclick=()=>d.close();
  d.querySelector('[data-s]').onclick=async()=>{if(!chosen.size)return d.close();
    const sync=$('#asy').checked;
    const fromTs=parseD(dv($('#afd')))||Date.now();chosen.forEach(id=>{hAdd(pos,id,fromTs);const p=person(id);if(p&&sync){if(!p.company)p.company=c.name;if(!p.dept)p.dept=dept.name;if(!p.title)p.title=pos.title}});
    try{await saveC(true);await saveD(`${t('assign')}: ${pos.title} (${chosen.size})`,true);d.close();set({});toast(t('saved'))}catch{}};
  d.showModal();$('#aq').focus();
}
const MF=[['first','first'],['last','last'],['title','title'],['company','company'],['dept','dept'],['nid','nid'],['pno','pno'],['cc','country'],['photo','photo']];
function mergeDialog(ia,ib){
  const a=person(ia),b=person(ib);if(!a||!b)return;
  const disp=(p,k)=>k==='photo'?(p.photo?`<img class="mph" src="${p.photo}">`:''):esc(k==='cc'?ccLabel(p.cc):(p[k]||''));
  const rows=MF.map(([k,l])=>{const va=a[k]||'',vb=b[k]||'';if(!va&&!vb)return '';
    if(!va||!vb||va===vb)return `<div class="mrow"><span>${t(l)}</span><b>${disp(va?a:b,k)}</b><input type="hidden" name="f_${k}" value="${va?'a':'b'}"></div>`;
    return `<div class="mrow conf"><span>${t(l)}</span><label><input type="radio" name="f_${k}" value="a" checked>${disp(a,k)}</label><label><input type="radio" name="f_${k}" value="b">${disp(b,k)}</label></div>`}).join('');
  ask(`<h2>${t('mergeTitle')}</h2><p class="mut">${t('mergeNote')}</p><p><b>${esc(name(a))}</b> + <b>${esc(name(b))}</b></p>${rows}`,
  async fd=>{
    const snap=JSON.parse(JSON.stringify({c:S.contacts,d:S.data}));
    MF.forEach(([k])=>{const v=fd.get('f_'+k)==='b'?b[k]:a[k];if(v)a[k]=v;else delete a[k]});
    const seen=new Set(),phs=[];
    [...(a.phones||[]),...(b.phones||[])].forEach(x=>{const k=lblKey(x.label)+'|'+norm(x.value).replace(/[\s()\-]/g,'');if(!seen.has(k)){seen.add(k);phs.push(x)}});
    a.phones=phs;a.tags=[...new Set([...tagsOf(a),...tagsOf(b)])];a.fav=!!(a.fav||b.fav);
    a.note=[...new Set([a.note,b.note].filter(Boolean))].join('\n');
    a.created=Math.min(a.created||Date.now(),b.created||Date.now());a.updated=Date.now();
    S.contacts=S.contacts.filter(x=>x!==b);
    S.data.companies.forEach(c=>walk(c.tree||[],n=>(n.positions||[]).forEach(q=>{{(q.history||[]).forEach(e=>{if(e.id===b.id)e.id=a.id});if(q.people.includes(b.id))q.people=[...new Set(q.people.map(i=>i===b.id?a.id:i))]}})));
    await saveC(true);await saveD(`${t('merge')}: ${name(a)}`,true);set({sel:new Set(),selMode:false});
    toastAction(t('merged'),t('undo'),async()=>{S.contacts=snap.c;S.data=snap.d;await saveC(true);await saveD(null,true);set({});toast(t('restored'))});
  });
}
function dupDialog(){
  const g=new Map(),add=(k,id,why)=>{const e=g.get(k)||{why,ids:[]};if(!e.ids.includes(id))e.ids.push(id);g.set(k,e)};
  S.contacts.forEach(p=>{if(p.nid)add('n:'+p.nid,p.id,'byNid');const fn=norm(name(p));if(fn)add('m:'+fn,p.id,'byName');
    (p.phones||[]).forEach(x=>{if(['mobile','landline','whatsapp'].includes(lblKey(x.label))){const dg=pkey(x.value);if(dg.length>=7)add('p:'+dg,p.id,'byPhone')}})});
  const pairs=[],seen=new Set();
  g.forEach(e=>{for(let i=1;i<e.ids.length;i++){const x=e.ids[0],y=e.ids[i],k=[x,y].sort().join('|');if(!seen.has(k)){seen.add(k);pairs.push([x,y,e.why])}}});
  const d=$('#dlg');
  d.innerHTML=`<h2>${t('dups')}</h2>${pairs.length?pairs.slice(0,40).map(([x,y,w])=>`<div class="row duprow"><span style="flex:1">${esc(name(person(x)))} ⇄ ${esc(name(person(y)))} <small>(${t(w)})</small></span><button class="b" type="button" data-a="mergePair" data-x1="${x}" data-y1="${y}">${t('merge')}</button></div>`).join(''):`<p class="empty">${t('noDups')}</p>`}<div class="ft"><button class="b" type="button" data-x>${t('close')}</button></div>`;
  d.querySelector('[data-x]').onclick=()=>d.close();d.showModal();
}
// ---------- org chart CSV (import / export / sample) ----------
const OC=['company','unit','ext','position','nid','pno','first','last'];
const ocHead=()=>OC.map(k=>t('oc_'+k));
const ocKey=h=>{h=String(h).trim().toLowerCase();return OC.find(k=>h===k||h===(T.fa['oc_'+k]||'').toLowerCase()||h===(T.en['oc_'+k]||'').toLowerCase())};
const isChartCsv=x=>{const r=csvParse(x.replace(/^\uFEFF/,'').split(/\r?\n/)[0]||'')[0]||[];const ks=r.map(ocKey);return ks.includes('unit')&&ks.includes('position')};
const ocRows=()=>{const rows=[];S.data.companies.forEach(c=>{let any=false;
  walk(c.tree||[],(n,path)=>{const up=[...path.map(x=>x.name),n.name].join(' > ');
    if(!(n.positions||[]).length){rows.push([c.name,up,n.ext||'','','','','','']);any=true;return}
    n.positions.forEach(q=>{any=true;const ps=(q.people||[]).map(person).filter(Boolean);
      if(!ps.length)rows.push([c.name,up,n.ext||'',q.title,'','','','']);
      else ps.forEach(x=>rows.push([c.name,up,n.ext||'',q.title,x.nid||'',x.pno||'',x.first||'',x.last||'']))})});
  if(!any)rows.push([c.name,'','','','','','','']);});return rows};
const dlCsv=(rows,fn)=>dl('\uFEFF'+[csvRow(ocHead()),...rows.map(csvRow)].join('\r\n'),fn,'text/csv;charset=utf-8');
const exportChartCSV=()=>dlCsv(ocRows(),'orgchart-'+stamp()+'.csv');
const sampleChartCSV=()=>{const C=S.lang==='fa'?'شرکت نمونه':'Sample Co';
  const A=S.lang==='fa'?['معاونت فنی','مدیریت نرم‌افزار','سرپرستی توسعه','معاون فنی','مدیر نرم‌افزار','سرپرست توسعه','کارشناس توسعه','علی','رضایی']:['Technical VP','Software Management','Development Lead Unit','Technical VP','Software Manager','Development Lead','Developer','Ali','Rezaei'];
  const [u1,u2,u3,p1,p2,p3,p4,fn,ln]=A;
  dlCsv([[C,'','','','','','',''],[C,u1,'100',p1,'','','',''],[C,`${u1} > ${u2}`,'110',p2,'0499370899','1001',fn,ln],[C,`${u1} > ${u2} > ${u3}`,'111',p3,'','','',''],[C,`${u1} > ${u2} > ${u3}`,'',p4,'','','','']],'orgchart-sample.csv')};
// ================= unified import / sync pipeline =================
// every import (CSV, chart CSV, vCard, offline/backup JSON) -> changeset -> admin review -> apply (+undo)
const normSync=o=>{if(Array.isArray(o))return{contacts:o,companies:{companies:[],history:[]}};if(o&&Array.isArray(o.companies))return{contacts:[],companies:o};if(o&&Array.isArray(o.contacts)&&o.companies&&Array.isArray(o.companies.companies))return o;return null};
const detectKind=(x,fn)=>{x=x.replace(/^\uFEFF/,'');if(/^\s*[\[{]/.test(x)&&!/BEGIN:VCARD/i.test(x))return 'json';if(/BEGIN:VCARD/i.test(x))return 'vcf';if(/\.csv$/i.test(fn||'')||/^[^\n]*,[^\n]*\n/.test(x))return isChartCsv(x)?'chart':'csv';return ''};
const mkIt=(k,title,sub,det,run,o={})=>({k,title,sub,det:det||[],run,on:o.on!==undefined?o.on:!['del','unassign'].includes(k),warn:o.warn||''});
const newCo=n=>({id:uid(),name:n,address:'',web:'',desc:'',phones:[],tree:[]});
const clone=o=>JSON.parse(JSON.stringify(o));
const tombAdd=x=>{if(x)(S.data.tomb=S.data.tomb||[]).push({id:x.id,nid:x.nid||'',name:name(x),t:Date.now()})};
const removeContact=id=>{S.data.companies.forEach(c=>walk(c.tree||[],n=>(n.positions||[]).forEach(q=>{if(q.people.includes(id))hEnd(q,id)})));tombAdd(person(id));S.contacts=S.contacts.filter(x=>x.id!==id)};
const findEx=p=>S.contacts.find(c=>c.id===p.id)||(p.nid&&S.contacts.find(c=>c.nid===p.nid))||(p.pno&&S.contacts.find(c=>c.pno===p.pno&&(c.company||'')===(p.company||'')))||S.contacts.find(c=>name(c)===name(p)&&(c.phones||[]).some(x=>(p.phones||[]).some(y=>pkey(x.value)&&pkey(x.value)===pkey(y.value))));
const phk=x=>lblKey(x.label)+'|'+(pkey(x.value)||x.value);
const SCAL=['first','last','title','company','dept','nid','pno','cc','note','photo'];
// compute what an incoming contact p would change on existing ex (null = nothing)
function diffFill(ex,p,newer){
  const det=[],set1=[];
  SCAL.forEach(k=>{if(p[k]&&p[k]!==ex[k]&&(newer||!ex[k])){det.push(`${t(k==='cc'?'country':k)}: ${k==='photo'?'📷':(ex[k]||'—')} → ${k==='photo'?'📷':p[k]}`);set1.push(k)}});
  const nt=tagsOf(p).filter(x=>!tagsOf(ex).includes(x));if(nt.length)det.push(`${t('cats')}: +${nt.join('، ')}`);
  const have=new Set((ex.phones||[]).map(phk)),np=(p.phones||[]).filter(x=>{const k=phk(x);if(have.has(k))return false;have.add(k);return true});
  np.forEach(x=>det.push(`+ ${lbl(x.label)}: ${x.value}`));
  const lk=e=>e.t+'|'+e.text,hl_=new Set((ex.log||[]).map(lk)),nl=(p.log||[]).filter(e=>!hl_.has(lk(e)));if(nl.length)det.push(`${t('interactions')}: +${nf(nl.length)}`);
  const favCh=newer&&p.fav!==undefined&&!!p.fav!==!!ex.fav;if(favCh)det.push('★');
  if(!det.length)return null;
  return{det,apply(){set1.forEach(k=>ex[k]=p[k]);if(nt.length)ex.tags=[...new Set([...tagsOf(ex),...nt])];ex.phones=(ex.phones||[]).concat(np);if(nl.length)ex.log=(ex.log||[]).concat(nl);if(favCh)ex.fav=!!p.fav;ex.updated=Math.max(ex.updated||0,newer?(p.updated||0):0)||Date.now();if(!newer)ex.updated=Date.now()}};
}
function contactItem(p,warns=[]){
  const ex=findEx(p);
  if(!ex){const w=[...warns];if(p.nid&&(!p.cc||p.cc==='IR')&&!validNid(p.nid))w.push(t('nidBad0'));
    if(p.nid&&S.contacts.some(c=>c.nid===p.nid))w.push(t('nidDup'));
    return mkIt('add',name(p),[p.company,p.title].filter(Boolean).join(' · '),(p.phones||[]).map(x=>`${lbl(x.label)}: ${x.value}`),ctx=>{
      const o=p.id;if(S.contacts.some(c=>c.id===o))p.id=uid();ctx.map[o]=p.id;
      if(p.company&&!S.data.companies.some(c=>norm(c.name)===norm(p.company)))S.data.companies.push(newCo(p.company));S.contacts.push(p)},{warn:w.join(' · ')})}
  const d=diffFill(ex,p,false);if(!d)return null;
  const w=[...warns];if(p.nid&&ex.nid===p.nid&&name(ex)!==name(p)&&name(p))w.push(`${t('nameDiff')}: ${name(p)}`);
  return mkIt('upd',name(ex),[ex.company,ex.title].filter(Boolean).join(' · '),d.det,ctx=>{d.apply();ctx.map[p.id]=ex.id},{warn:w.join(' · ')});
}
const newContact=()=>({id:uid(),created:Date.now(),updated:Date.now(),fav:false,tags:[],first:'',last:'',title:'',company:'',dept:'',note:'',phones:[]});
function csContacts(rows,map){
  const G=(r,k)=>map[k]!==undefined?(r[map[k]]||'').trim():'',items=[],rej=[],seen=new Set();let same=0;
  rows.slice(1).forEach((r,ri)=>{if(!r.some(c=>c&&c.trim()))return;const g=k=>G(r,k);
    const p=newContact();Object.assign(p,{first:g('first'),last:g('last'),title:g('title'),company:g('company'),dept:g('dept'),note:g('note'),
      tags:map.tags!==undefined?g('tags').split(/\s*\|\s*/).filter(Boolean):[],fav:/^(1|✓|true|بله|آری)$/i.test(g('fav')),
      nid:padNid(lat(g('nid')).replace(/\D/g,'')),pno:lat(g('pno')).trim(),cc:ccNorm(g('cc'))});
    P_MULTI.forEach(k=>{const v=g(k);if(v)v.split(/\s*\|\s*/).filter(Boolean).forEach(val=>p.phones.push({label:k,value:val}))});
    const lab=`${nf(ri+2)}: ${name(p)||'?'}`;
    if(!name(p)&&!p.phones.length){rej.push({title:lab,reason:t('rjEmpty')});return}
    if(p.nid&&seen.has(p.nid)){rej.push({title:lab,reason:t('rjDupInFile')});return}if(p.nid)seen.add(p.nid);
    const it=contactItem(p);if(it)items.push(it);else same++});
  return{source:'CSV',items,rej,summary:`${nf(items.length)} ${t('rvChanges')} · ${nf(same)} ${t('unchangedW')} · ${nf(rej.length)} ${t('rejected')}`,map0:{}};
}
function csVcf(x){const items=[];let same=0;parseVcf(x).forEach(p=>{const it=contactItem(p);if(it)items.push(it);else same++});return{source:'vCard',items,rej:[],summary:`${nf(items.length)} ${t('rvChanges')} · ${nf(same)} ${t('unchangedW')}`,map0:{}}}
// ----- org structure helpers (idempotent, so items can be approved independently)
const ensureCo=n=>{let c=S.data.companies.find(x=>norm(x.name)===norm(n));if(!c){c=newCo(n);S.data.companies.push(c)}return c};
const ensureNode=(c,path,meta)=>{let list=c.tree,node=null;path.forEach(un=>{node=list.find(x=>norm(x.name)===norm(un));if(!node){node={id:uid(),name:un,ext:'',positions:[],children:[]};list.push(node)}node.children=node.children||[];node.positions=node.positions||[];list=node.children});return node};
const ensurePos=(node,title)=>{let q=node.positions.find(x=>norm(x.title)===norm(title));if(!q){q={id:uid(),title,people:[]};node.positions.push(q)}return q};
const cloneNode=(n,map)=>({...clone({...n,children:[],positions:[]}),id:uid(),children:(n.children||[]).map(x=>cloneNode(x,map)),positions:(n.positions||[]).map(q=>clonePos(q,map))});
const clonePos=(q,map)=>({...clone({...q,people:[],history:[]}),id:uid(),people:(q.people||[]).map(i=>map[i]).filter(i=>i&&person(i)),history:(q.history||[]).filter(h=>map[h.id]&&person(map[h.id])).map(h=>({...h,id:map[h.id]}))});
const SKIP=()=>{const e=new Error('skip');e.skip=1;return e};
// ----- chart CSV
function csChart(rows){
  const map={};(rows[0]||[]).forEach((h,i)=>{const k=ocKey(h);if(k&&map[k]===undefined)map[k]=i});
  const g=(r,k)=>map[k]!==undefined?(r[map[k]]||'').trim():'',same=(x,y)=>norm(x)===norm(y),items=[],rej=[],seen=new Set();let unchanged=0;
  if(map.company===undefined)return{source:'chart',items:[],rej:[{title:'—',reason:t('badFile')}],summary:'',map0:{}};
  rows.slice(1).forEach((r,ri)=>{if(!r.some(c=>c&&c.trim()))return;
    const cn=g(r,'company'),path=g(r,'unit').split(/\s*[>›]\s*/).filter(Boolean),pt=g(r,'position'),ext=g(r,'ext');
    const nid=padNid(lat(g(r,'nid')).replace(/\D/g,'')),pno=lat(g(r,'pno')),fn=g(r,'first'),ln=g(r,'last'),lab=`${nf(ri+2)}`;
    if(!cn){rej.push({title:lab,reason:t('rjNoCo')});return}
    const dk=[cn,path.join('>'),pt,nid,pno,fn,ln].map(norm).join('|');if(seen.has(dk)){rej.push({title:lab+': '+cn,reason:t('rjDupInFile')});return}seen.add(dk);
    const findP=(c0)=>(nid&&S.contacts.find(x=>x.nid===nid))||(pno&&S.contacts.find(x=>x.pno===pno&&same(x.company||'',cn)))||((fn||ln)&&S.contacts.find(x=>same(name(x),`${fn} ${ln}`.trim())&&(!x.company||same(x.company,cn))))||null;
    // preview against current data (no mutation)
    const c0=S.data.companies.find(x=>same(x.name,cn));let list=c0&&c0.tree,node=null,miss=c0?0:1,posMiss=!!pt;
    path.forEach(un=>{node=list&&list.find(x=>same(x.name,un));if(!node){miss++;list=null}else list=node.children||[]});
    const q0=node&&pt&&(node.positions||[]).find(x=>same(x.title,pt));if(q0)posMiss=false;
    const p0=findP(),hasPerson=!!(nid||pno||fn||ln),already=!!(q0&&p0&&q0.people.includes(p0.id));
    if(!miss&&!posMiss&&(!hasPerson||already)&&!(ext&&node&&!node.ext)){unchanged++;return}
    const det=[];if(!c0)det.push(t('newCompany'));if(miss)det.push(`${nf(miss)} ${t('unitsW')}`);if(posMiss)det.push(t('posW'));
    const who=hasPerson?(p0?name(p0):`${fn} ${ln}`.trim()||nid||pno):'';if(hasPerson&&!p0)det.push(`+ ${t('imported')}`);
    const w=[];if(nid&&(!ln&&!fn||true)&&!validNid(nid))w.push(t('nidBad0'));
    items.push(mkIt('org',[cn,...path,pt].filter(Boolean).join(' › '),who,det,ctx=>{
      const c=ensureCo(cn);let node2=path.length?ensureNode(c,path):null;if(node2&&ext&&!node2.ext)node2.ext=ext;
      if(!node2||!pt)return;const q=ensurePos(node2,pt);
      if(!hasPerson)return;let p=findP();
      if(!p){if(!(fn||ln))throw SKIP();p={...newContact(),first:fn,last:ln,title:pt,company:c.name,dept:node2.name,nid,pno};S.contacts.push(p)}
      else{if(nid&&!p.nid)p.nid=nid;if(pno&&!p.pno)p.pno=pno}
      if(!q.people.includes(p.id))hAdd(q,p.id,null)},{warn:w.join(' · ')}))});
  return{source:'chart',items,rej,summary:`${nf(items.length)} ${t('rvChanges')} · ${nf(unchanged)} ${t('unchangedW')} · ${nf(rej.length)} ${t('rejected')}`,map0:{}};
}
// ----- offline / backup JSON (sync)
function csBackup(d){
  const items=[],map0={},stat={same:0},cos=d.companies.companies,inName=id=>{const x=d.contacts.find(c=>c.id===id);return x?name(x):'?'};
  d.contacts.forEach(p=>{const ex=findEx(p);
    if(!ex){const it=contactItem(p);if(it)items.push(it);return}
    map0[p.id]=ex.id;const newer=(p.updated||0)>(ex.updated||0),df=diffFill(ex,p,newer);
    if(!df){stat.same++;return}
    items.push(mkIt('upd',name(ex),newer?t('inNewer'):t('inFill'),df.det,ctx=>{df.apply()}))});
  (d.companies.tomb||[]).forEach(tb=>{const ex=S.contacts.find(c=>c.id===tb.id||(tb.nid&&c.nid===tb.nid));
    if(!ex||d.contacts.some(c=>c.id===ex.id||(ex.nid&&c.nid===ex.nid)))return;
    items.push(mkIt('del',name(ex),`${t('deletedOn')} ${fmtD(tb.t)}`,[],ctx=>removeContact(ex.id),{on:false,warn:(ex.updated||0)>tb.t?t('localNewer'):''}))});
  cos.forEach(c=>{const ex=S.data.companies.find(x=>norm(x.name)===norm(c.name));
    if(!ex){items.push(mkIt('org','+ '+c.name,t('newCompany'),[],ctx=>{const c2={...clone({...c,tree:[]}),tree:(c.tree||[]).map(n=>cloneNode(n,ctx.map))};c2.id=S.data.companies.some(x=>x.id===c.id)?uid():c.id;c2.phones=c2.phones||[];S.data.companies.push(c2)}));return}
    const rec=(dst,src,path)=>(src||[]).forEach(n=>{const m=(dst||[]).find(x=>norm(x.name)===norm(n.name)),pth=[...path,n.name],lab=[c.name,...pth].join(' › ');
      if(!m){items.push(mkIt('org',lab,t('newUnit'),[],ctx=>{const par=pth.length>1?ensureNode(ensureCo(c.name),pth.slice(0,-1)):null,list=par?par.children:ensureCo(c.name).tree;if(!list.some(x=>norm(x.name)===norm(n.name)))list.push(cloneNode(n,ctx.map))}));return}
      if((!m.ext&&n.ext)||(!m.kind&&n.kind))items.push(mkIt('org',lab,t('attrs'),[n.kind,n.ext].filter(Boolean),ctx=>{const nd=ensureNode(ensureCo(c.name),pth);if(!nd.ext&&n.ext)nd.ext=n.ext;if(!nd.kind&&n.kind)nd.kind=n.kind}));
      (n.positions||[]).forEach(q=>{const e=(m.positions||[]).find(x=>norm(x.title)===norm(q.title)),ttl=lab+' › '+q.title;
        if(!e){items.push(mkIt('org',ttl,t('newPos'),(q.people||[]).map(inName),ctx=>{const nd=ensureNode(ensureCo(c.name),pth);if(!nd.positions.some(x=>norm(x.title)===norm(q.title)))nd.positions.push(clonePos(q,ctx.map))}));return}
        if(q.head&&!e.head)items.push(mkIt('org',ttl,t('headHint'),[],ctx=>{ensurePos(ensureNode(ensureCo(c.name),pth),q.title).head=true}));
        (q.people||[]).forEach(i=>{const lid=map0[i];if(lid&&e.people.includes(lid))return;
          const from=((q.history||[]).find(h=>h.id===i&&h.to==null)||{}).from||null;
          items.push(mkIt('org',ttl,`${t('assign')}: ${inName(i)}`,[],ctx=>{const pid=ctx.map[i]||(person(i)?i:null);if(!pid||!person(pid))throw SKIP();const qq=ensurePos(ensureNode(ensureCo(c.name),pth),q.title);if(!qq.people.includes(pid))hAdd(qq,pid,from)}))});
        (q.history||[]).filter(h=>h.to!=null).forEach(h=>{const lid=map0[h.id];if(!lid||!e.people.includes(lid))return;const open=hist(e).find(x=>x.id===lid&&x.to==null);
          if(open&&h.to>=(open.from||0))items.push(mkIt('unassign',ttl,`${t('unlinkT')}: ${name(person(lid))}`,[`${t('toDate')}: ${fmtD(h.to)}`],ctx=>{const qq=ensurePos(ensureNode(ensureCo(c.name),pth),q.title);if(qq.people.includes(lid))hEnd(qq,lid,h.to)},{on:false}))})});
      rec(m.children,n.children,pth)});
    rec(ex.tree,c.tree,[])});
  Object.keys(d.companies.plug||{}).forEach(id=>{const inc=d.companies.plug[id],loc=(S.data.plug||{})[id],P=PLUG.get(id),same=JSON.stringify(inc)===JSON.stringify(loc);if(same||(loc!=null&&!(P&&P.pl.merge)))return;
    items.push(mkIt('org',`${t('plugins')}: ${(P&&P.pl.name)||id}`,loc==null?t('newCompany'):t('plugMerge'),[],ctx=>{(S.data.plug=S.data.plug||{})[id]=loc==null?inc:P.pl.merge(loc,inc)}))});
  const nc=Object.keys(d.companies.cats||{}).filter(k=>!(k in(S.data.cats||{})));
  if(nc.length)items.push(mkIt('org',t('cats'),'',nc,ctx=>{S.data.cats={...(d.companies.cats||{}),...S.data.cats}}));
  return{source:'sync',items,rej:[],summary:`${nf(items.length)} ${t('rvChanges')} · ${nf(stat.same)} ${t('unchangedW')}`,map0};
}
// ----- review / approval UI
const RVG={add:'rvAdd',upd:'rvUpd',org:'rvOrg',unassign:'rvUn',del:'rvDel'};
function reviewDialog(cs,done){
  const d=$('#dlg'),items=cs.items;
  const cnt=()=>items.filter(i=>i.on).length;
  const sec=k=>{const l=items.map((it,i)=>[it,i]).filter(([it])=>it.k===k);return l.length?`<h3 class="rvh">${t(RVG[k])} (${nf(l.length)})</h3>`+l.map(([it,i])=>`<label class="rv ${it.warn?'warn':''}"><input type="checkbox" data-i="${i}" ${it.on?'checked':''}><span class="rt"><b>${esc(it.title)}</b>${it.sub?`<small>${esc(it.sub)}</small>`:''}${it.warn?`<em>⚠ ${esc(it.warn)}</em>`:''}${(it.det||[]).slice(0,6).map(x=>`<small class="dt">${esc(x)}</small>`).join('')}</span></label>`).join(''):''};
  const needPw=S.pw&&!S.off&&S.role==='admin';
  d.innerHTML=`<h2>${t('review')}</h2><p class="mut">${esc(cs.summary||'')}</p><p class="mut">${t('reviewNote')}</p>${items.length?['add','upd','org','unassign','del'].map(sec).join(''):`<p class="empty">${t('noNew')}</p>`}${cs.rej&&cs.rej.length?`<details><summary>${t('rejected')} (${nf(cs.rej.length)})</summary>${cs.rej.slice(0,100).map(r=>`<div class="rj">${esc(r.title)} — ${esc(r.reason)}</div>`).join('')}</details>`:''}${needPw?`<label>${t('adminPw')}</label><input type="password" id="rvpw" autocomplete="current-password">`:''}<div class="ft"><button class="b" type="button" data-x>${t('cancel')}</button><button class="b" type="button" id="rvall">${t('selAll')}/${t('selNone')}</button><button class="b p" type="button" id="rvgo" ${items.length?'':'disabled'}>${t('applyN')} (${nf(cnt())})</button></div>`;
  const upd=()=>{$('#rvgo').textContent=`${t('applyN')} (${nf(cnt())})`};
  d.onchange=e=>{const i=e.target&&e.target.dataset&&e.target.dataset.i;if(i!==undefined&&items[+i]){items[+i].on=!!e.target.checked;upd()}};
  $('#rvall').onclick=()=>{const all=cnt()<items.length;items.forEach(i=>i.on=all);d.querySelectorAll('input[data-i]').forEach(c=>c.checked=all);upd()};
  d.querySelector('[data-x]').onclick=()=>d.close();
  $('#rvgo').onclick=async()=>{
    if(needPw){try{const r=await authPost({action:'verify',current:$('#rvpw').value});if(!r.ok){toast(t(r.status===429?'tooMany':'wrongPw'));return}}catch{toast(t('err'));return}}
    const snap=clone({c:S.contacts,d:S.data}),ctx={map:{...(cs.map0||{})}};let ok=0,sk=0,bad=0;
    for(const it of items.filter(i=>i.on)){try{it.run(ctx);ok++}catch(e){if(e&&e.skip)sk++;else bad++}}
    if(S.data.tomb&&S.data.tomb.length>500)S.data.tomb=S.data.tomb.slice(-500);
    d.close();
    try{await saveC(true);await saveD(`${cs.source}: ${ok}`,true)}catch{}
    set({});
    toastAction(`${nf(ok)} ${t('applied')}${sk?` · ${nf(sk)} ${t('skippedW')}`:''}${bad?` · ${nf(bad)} ${t('err')}`:''}`,t('undo'),async()=>{S.contacts=snap.c;S.data=snap.d;await saveC(true);await saveD(null,true);set({});toast(t('restored'))},12000);
    if(done)try{await done()}catch{}};
  d.showModal();
}
function mapDialog(x,go){
  const rows=csvParse(x.replace(/^\uFEFF/,''));if(rows.length<2)return toast(t('badFile'));
  const guess=h=>{h=h.trim().toLowerCase();return P_COLS.find(k=>h===k||h===t(k).toLowerCase()||h===(T.fa[k]||'').toLowerCase()||h===(T.en[k]||'').toLowerCase())||''};
  const opts=sel=>`<option value="">— ${t('skipCol')} —</option>`+P_COLS.map(k=>`<option value="${k}" ${k===sel?'selected':''}>${esc(t(k))}</option>`).join('');
  ask(`<h2>${t('mapCols')}</h2><p class="mut">${t('mapNote')}</p>${rows[0].map((h,i)=>`<div class="row"><span style="flex:1">${esc(h)} <small>${esc((rows[1][i]||'').slice(0,28))}</small></span><select name="c${i}">${opts(guess(h))}</select></div>`).join('')}`,
  async fd=>{const map={};rows[0].forEach((h,i)=>{const k=fd.get('c'+i);if(k&&map[k]===undefined)map[k]=i});
    if(map.first===undefined&&map.last===undefined&&map.mobile===undefined){toast(t('badFile'));return false}
    setTimeout(()=>go(rows,map),30)});
}
function startImport(kind,x,fn,done){
  try{
    if(kind==='csv')return mapDialog(x,(rows,map)=>reviewDialog(csContacts(rows,map),done));
    if(kind==='chart')return reviewDialog(csChart(csvParse(x.replace(/^\uFEFF/,''))),done);
    if(kind==='vcf')return reviewDialog(csVcf(x),done);
    if(kind==='json'){const d=normSync(JSON.parse(x));if(!d)throw 0;return reviewDialog(csBackup(d),done)}
    toast(t('badFile'));
  }catch{toast(t('badFile'))}
}
async function propose(fn,kind,x){try{const r=await fetch('/api/propose',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:fn,kind,text:x})});if(!r.ok)throw 0;toast(t('proposed'))}catch{toast(t('err'))}}
async function loadPend(){try{const r=await fetch('/api/pending');if(r.ok){S.pend=(await r.json()).length;render()}}catch{}}
async function pendDialog(){
  const d=$('#dlg');let l=[];try{const r=await fetch('/api/pending');if(!r.ok)throw 0;l=await r.json()}catch{return toast(t('err'))}
  S.pend=l.length;
  d.innerHTML=`<h2>${t('pending')}</h2><p class="mut">${t('pendNote')}</p><div class="pickl">${l.map(f=>`<div class="pickrow"><span><b>${esc(f.name||'?')}</b> <small>${esc(f.kind)} · ${esc(f.by)} · ${new Date(f.t).toLocaleString(S.lang==='fa'?'fa-IR':'en-GB')}</small></span><button class="b p" type="button" data-pr="${f.id}" style="margin-inline-start:auto">${t('review')}</button><button class="b" type="button" data-pd="${f.id}">${t('reject')}</button></div>`).join('')||`<p class="empty">${t('noRes')}</p>`}</div><div class="ft"><button class="b" type="button" data-x>${t('close')}</button></div>`;
  d.querySelector('[data-x]').onclick=()=>{d.close();render()};
  const del=async id=>{try{await authPost2('/api/pending',{action:'delete',id})}catch{}};
  d.onclick=async e=>{const r=e.target.closest('[data-pr]'),x=e.target.closest('[data-pd]');
    if(x){await del(x.dataset.pd);return pendDialog()}
    if(r){try{const res=await fetch('/api/pending?id='+encodeURIComponent(r.dataset.pr));if(!res.ok)throw 0;const rec=await res.json();
      startImport(rec.kind,rec.text,rec.name,async()=>{await del(r.dataset.pr);S.pend=Math.max(0,S.pend-1);render()})}catch{toast(t('err'))}}};
  d.showModal();
}
const authPost2=(u,b)=>fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
// ================= interaction log & follow-ups =================
const lastLine=p=>{const e=(p.log||[]).filter(x=>x.type!=='note').sort((a,b)=>b.t-a.t)[0],f=(p.log||[]).filter(x=>x.next&&!x.done).sort((a,b)=>a.next-b.next)[0];
  return(e?`<small>${t('lastContact')}: ${fmtD(e.t)}</small> `:'')+(f?`<small class="${f.next<Date.now()?'late':''}">↻ ${fmtD(f.next)}</small> `:'')};
const ITEMSRC=[],REPL=new Set();
ITEMSRC.push({id:'followup',label:()=>t('followups'),
  list:()=>{const r=[];S.contacts.forEach(p=>(p.log||[]).forEach((e,i)=>{if(e.next)r.push({id:`${p.id}:${i}`,title:e.text||name(p),date:isoD(e.next),cid:p.id,done:!!e.done})}));return r},
  toggle:async(id,v)=>{const[pid,i]=id.split(':'),p=person(pid);if(p&&p.log&&p.log[+i]){p.log[+i].done=v;p.updated=Date.now();await saveC(true)}}});
const itemsAll=()=>ITEMSRC.flatMap(s0=>(s0.list()||[]).map(x=>({...x,src:s0.id,srcLabel:typeof s0.label==='function'?s0.label():s0.label,canToggle:!!s0.toggle,canRemove:!!s0.remove})));
async function itemAct(src,id,act,val){const s0=ITEMSRC.find(x=>x.id===src);if(!s0)return;
  try{if(act==='toggle'&&s0.toggle)await s0.toggle(id,val);if(act==='remove'&&s0.remove&&confirm(t('confirm')))await s0.remove(id)}catch(e){console.error(e)}set({})}
const itemRow=x=>{const late=!x.done&&x.date&&x.date<isoD(Date.now()),c=x.cid&&person(x.cid),key=`${esc(x.src)}|${esc(x.id)}`;
  return `<div class="pltask it-${esc(x.src)} ${x.done?'done':''} ${late?'late':''}"><input type="checkbox" data-it="${key}" ${x.done?'checked':''} ${x.canToggle?'':'disabled'}><span class="kb k-${esc(x.src)}">${esc(x.srcLabel||x.src)}</span><span style="flex:1">${esc(x.title)}${c?` <a href="#" data-a="openPerson" data-id="${c.id}">· ${esc(name(c))}</a>`:''}</span><small>${x.date?showIso(x.date):''}${x.time?' '+nf(x.time):''}</small>${x.canRemove?`<button class="ib" type="button" data-a="itrm" data-it="${key}">✕</button>`:''}</div>`};
const followups=()=>{const rows=itemsAll().filter(x=>x.src==='followup'&&!x.done).sort((a,b)=>a.date.localeCompare(b.date));
  return `<div class="bar"><h3 style="margin:0">${t('followups')}</h3></div>`+(rows.length?rows.map(itemRow).join(''):`<p class="empty">${t('noRes')}</p>`)};
function logDialog(id){
  const p=person(id);if(!p)return;p.log=p.log||[];const d=$('#dlg'),TY={call:'📞',meeting:'🤝',email:'✉️',note:'📝'};
  const rows=()=>p.log.map((e,i)=>[e,i]).sort((a,b)=>b[0].t-a[0].t).map(([e,i])=>`<div class="row lg"><span>${TY[e.type]||'📝'}</span><span style="flex:1"><small>${fmtD(e.t)}</small> ${esc(e.text||'')}${e.next?` <small class="${e.done?'':'late'}">↻ ${fmtD(e.next)}${e.done?' ✓':''}</small>`:''}</span><button type="button" class="ib" data-rm="${i}">${I('del')}</button></div>`).join('')||`<p class="empty">${t('noRes')}</p>`;
  d.innerHTML=`<h2>${esc(name(p))} — ${t('interactions')}</h2><div id="lgl" class="pickl">${rows()}</div><h3 style="font-size:14px">${t('addLog')}</h3><div class="row"><select id="lgt">${Object.keys(TY).map(k=>`<option value="${k}">${TY[k]} ${t('lg_'+k)}</option>`).join('')}</select>${dateField('lgd',isoD(Date.now()))}</div><input id="lgx" placeholder="${t('note')}"><label>${t('followDate')}</label>${dateField('lgn','')}<div class="ft"><button class="b" type="button" data-x>${t('close')}</button><button class="b p" type="button" id="lga">${t('add')}</button></div>`;
  $('#lgl').onclick=async e=>{const b=e.target.closest('[data-rm]');if(!b)return;p.log.splice(+b.dataset.rm,1);p.updated=Date.now();await saveC(true);$('#lgl').innerHTML=rows();set({})};
  $('#lga').onclick=async()=>{const x=$('#lgx').value.trim();if(!x)return;p.log.push({t:parseD(dv($('#lgd')))||Date.now(),type:$('#lgt').value,text:x,next:parseD(dv($('#lgn'))),done:false});p.updated=Date.now();await saveC(true);$('#lgx').value='';{const n=$('#lgn');if(String(n.className||'').includes('jd')){n.dataset.iso='';n.value=''}else n.value=''}$('#lgl').innerHTML=rows();set({})};
  d.querySelector('[data-x]').onclick=()=>d.close();d.showModal();
}
// ================= chart versions =================
const curTree=c=>{const v=S.ver&&(c.versions||[]).find(x=>x.id===S.ver);return v?v.tree:c.tree};
const verBanner=c=>{const v=(c.versions||[]).find(x=>x.id===S.ver);return v?`<div class="fuzzy-note">${t('viewingVer')}: <b>${esc(v.name)}</b> (${fmtD(v.t)}) <button class="b" data-a="verOff">${t('backCur')}</button></div>`:''};
function verDialog(){
  const c=co(S.open);if(!c)return;c.versions=c.versions||[];const d=$('#dlg');
  const flat=tr=>{const m=new Map();walk(tr,(n,path)=>{const b=[...path.map(x=>x.name),n.name].join(' › ');m.set(b,'');(n.positions||[]).forEach(q=>m.set(b+' @ '+q.title,(q.people||[]).filter(person).map(i=>name(person(i))).sort().join('، ')))});return m};
  const diff=v=>{const A=flat(v.tree),B=flat(c.tree),ad=[...B.keys()].filter(k=>!A.has(k)),rm=[...A.keys()].filter(k=>!B.has(k)),ch=[...B.keys()].filter(k=>A.has(k)&&B.get(k)!==A.get(k));
    const L=(h,a)=>a.length?`<h4>${h} (${nf(a.length)})</h4>${a.slice(0,40).map(x=>`<div class="rj">${esc(x)}</div>`).join('')}`:'';return L('+',ad)+L('−',rm)+L('≠',ch)||`<p class="empty">${t('noDiff')}</p>`};
  const draw=(extra='')=>{d.innerHTML=`<h2>${t('versions')}: ${esc(c.name)}</h2><div class="pickl">${c.versions.map(v=>`<div class="pickrow"><span><b>${esc(v.name)}</b> <small>${fmtD(v.t)}</small></span><span style="margin-inline-start:auto;display:flex;gap:4px"><button class="b" type="button" data-v="view" data-id="${v.id}">${t('view')}</button><button class="b" type="button" data-v="cmp" data-id="${v.id}">${t('compare')}</button><button class="b" type="button" data-v="res" data-id="${v.id}">${t('restore')}</button><button class="ib" type="button" data-v="del" data-id="${v.id}">${I('del')}</button></span></div>`).join('')||`<p class="empty">${t('noRes')}</p>`}</div>${extra}<div class="row" style="margin-top:10px"><input id="vn" placeholder="${t('verName')}"><button class="b p" type="button" id="vs">${t('saveVer')}</button></div><div class="ft"><button class="b" type="button" data-x>${t('close')}</button></div>`;
    d.querySelector('[data-x]').onclick=()=>d.close();
    $('#vs').onclick=async()=>{const n=$('#vn').value.trim()||fmtD(Date.now());c.versions.unshift({id:uid(),name:n,t:Date.now(),tree:clone(c.tree)});c.versions=c.versions.slice(0,20);await saveD(`${t('saveVer')}: ${n}`,true);draw()};
    d.onclick=async e=>{const b=e.target.closest('[data-v]');if(!b)return;const v=c.versions.find(x=>x.id===b.dataset.id);if(!v)return;
      if(b.dataset.v==='view'){d.close();set({ver:v.id,ocv:'chart'})}
      else if(b.dataset.v==='cmp')draw(`<div class="pickl" style="padding:8px">${diff(v)}</div>`);
      else if(b.dataset.v==='del'){c.versions=c.versions.filter(x=>x!==v);await saveD(null,true);draw()}
      else if(b.dataset.v==='res'){if(!confirm(t('verConfirm')))return;c.versions.unshift({id:uid(),name:t('beforeRestore')+' '+fmtD(Date.now()),t:Date.now(),tree:clone(c.tree)});c.tree=clone(v.tree);c.versions=c.versions.slice(0,20);await saveD(`${t('restore')}: ${v.name}`,true);d.close();set({ver:''});toast(t('restored'))}};};
  draw();d.showModal();
}
function unitDialog(did){
  const c=co(S.open),n=c&&find(c.tree,did);if(!n)return;
  const ks=S.lang==='fa'?['معاونت','مدیریت','اداره','سرپرستی','گروه','واحد','شعبه']:['VP office','Management','Department','Supervision','Group','Unit','Branch'];
  ask(`<h2>${t('rename')}</h2>${fld('name',n.name,'name',1)}${fld('kind',n.kind||'','kind',0,'text','list="kl"')}<datalist id="kl">${ks.map(k=>`<option value="${k}">`).join('')}</datalist>${fld('ext',n.ext||'','ext')}`,
  async fd=>{n.name=fd.get('name').trim()||n.name;n.kind=fd.get('kind').trim();n.ext=fd.get('ext').trim();await saveD(`${t('rename')}: ${n.name}`);set({})});
}
function posDialog(did,pid){
  const c=co(S.open),n=c&&find(c.tree,did),q=n&&n.positions.find(x=>x.id===pid);if(!q)return;
  ask(`<h2>${t('renP')}</h2>${fld('title',q.title,'title',1)}<label class="chip" style="display:flex;gap:6px;align-items:center;margin-top:10px"><input type="checkbox" name="head" ${q.head?'checked':''} style="width:auto">${t('headHint')}</label>`,
  async fd=>{q.title=fd.get('title').trim()||q.title;q.head=!!fd.get('head');await saveD(`${t('renP')}: ${q.title}`);set({})});
}
function moveDialog(did){
  const c=co(S.open),n=c&&find(c.tree,did);if(!n)return;
  const bad=new Set();walk([n],x=>bad.add(x.id));
  const opts=[`<option value="">${t('rootLevel')}</option>`];walk(c.tree,(x,path)=>{if(!bad.has(x.id))opts.push(`<option value="${x.id}">${'— '.repeat(path.length)}${esc(x.name)}</option>`)});
  ask(`<h2>${t('moveTo')}: ${esc(n.name)}</h2><select name="to">${opts.join('')}</select>`,
  async fd=>{const to=fd.get('to'),old=listOf(c.tree,n.id),dst=to?(find(c.tree,to).children=find(c.tree,to).children||[]):c.tree;if(dst===old)return;
    old.splice(old.indexOf(n),1);dst.push(n);await saveD(`${t('moveTo')}: ${n.name}`);set({})});
}
function posHistDialog(did,pid){
  const c=co(S.open),n=c&&find(c.tree,did),q=n&&n.positions.find(x=>x.id===pid);if(!q)return;
  const h=hist(q),d=$('#dlg'),rows=()=>h.map((e,i)=>`<div class="row" data-i="${i}"><span style="flex:1">${esc(person(e.id)?name(person(e.id)):e.name||'?')}</span>${dateField('',isoD(e.from),'data-k="from"')}${dateField('',isoD(e.to),'data-k="to"')}<button type="button" class="ib" data-rm title="${t('del')}">${I('del')}</button></div>`).join('')||`<p class="empty">${t('noRes')}</p>`;
  d.innerHTML=`<h2>${t('tenure')}: ${esc(q.title)}</h2><div class="row" style="color:var(--mut);font-size:12px"><span style="flex:1"></span><span style="width:140px">${t('fromDate')}</span><span style="width:140px">${t('toDate')}</span><span style="width:30px"></span></div><div id="hl">${rows()}</div><h3 style="font-size:14px">${t('addPast')}</h3><div class="row"><input id="hn" list="hnl" placeholder="${t('search')}"><datalist id="hnl">${S.contacts.map(p=>`<option value="${esc(name(p))}">`).join('')}</datalist>${dateField('hf','')}${dateField('ht','')}<button type="button" class="b" id="ha">${t('add')}</button></div><div class="ft"><button class="b" type="button" data-x>${t('cancel')}</button><button class="b p" type="button" data-s>${t('save')}</button></div>`;
  const sync=()=>{[...d.querySelectorAll('#hl .row')].forEach(r=>{const e=h[+r.dataset.i];if(!e)return;e.from=parseD(dv(r.querySelector('[data-k=from]')));e.to=parseD(dv(r.querySelector('[data-k=to]')))})};
  $('#hl').onclick=e=>{const b=e.target.closest('[data-rm]');if(!b)return;sync();h.splice(+b.closest('.row').dataset.i,1);$('#hl').innerHTML=rows()};
  $('#ha').onclick=()=>{sync();const p=S.contacts.find(x=>name(x)===$('#hn').value.trim());if(!p)return toast(t('noRes'));h.push({id:p.id,name:name(p),from:parseD(dv($('#hf'))),to:parseD(dv($('#ht')))});$('#hn').value='';$('#hl').innerHTML=rows()};
  d.querySelector('[data-x]').onclick=()=>{q.history=undefined;d.close();set({})};
  d.querySelector('[data-s]').onclick=async()=>{sync();
    q.people=[...new Set(h.filter(e=>e.to==null).map(e=>e.id))];
    try{await saveD(`${t('tenure')}: ${q.title}`,true);d.close();set({});toast(t('saved'))}catch{}};
  d.showModal();
}
function exportChartSVG(c){
  const W=190,G=18,LH=17,V=46,ts=asofTs();
  const mk=(n,d)=>{const L=[{t:n.name,b:1}];if(n.kind||n.ext)L.push({t:[n.kind,n.ext&&t('ext')+' '+n.ext].filter(Boolean).join(' · '),g:1});
    (n.positions||[]).forEach(q=>{L.push({t:(q.head?'★ ':'')+q.title,g:1});const hs=holdersAt(q,ts);(hs.length?hs:[t('vacant')]).forEach(x=>L.push({t:x,v:!hs.length}))});
    return{L,ch:(n.children||[]).map(x=>mk(x,d+1)),d,h:16+L.length*LH,w:0}};
  const root=mk({name:c.name,positions:[],children:c.tree},0);
  const cw=n=>n.ch.reduce((a,x)=>a+x.w+G,-G);
  const meas=n=>{n.ch.forEach(meas);n.w=Math.max(W,n.ch.length?cw(n):0)};meas(root);
  const dh=[];const col=n=>{dh[n.d]=Math.max(dh[n.d]||0,n.h);n.ch.forEach(col)};col(root);
  const ys=[0];dh.forEach((h,i)=>ys[i+1]=ys[i]+h+V);
  const place=(n,x0)=>{n.cx=x0+n.w/2;n.y=ys[n.d];if(!n.ch.length)return;let cur=x0+(n.w-cw(n))/2;n.ch.forEach(k=>{place(k,cur);cur+=k.w+G})};place(root,0);
  let out='';const C=['#0f5c5c','#2f7d6d','#c98a1b','#a85a3a','#5a5f9a'];
  const draw=n=>{const x=n.cx-W/2;
    out+=`<rect x="${x}" y="${n.y}" width="${W}" height="${n.h}" rx="8" fill="#fff" stroke="#bbb"/><rect x="${x}" y="${n.y}" width="${W}" height="5" rx="2" fill="${C[n.d%5]}"/>`;
    n.L.forEach((l,i)=>{out+=`<text x="${n.cx}" y="${n.y+24+i*LH}" text-anchor="middle" font-size="${l.b?14:12}" font-weight="${l.b?700:400}" fill="${l.g?'#777':l.v?'#c98a1b':'#17302f'}">${esc(l.t)}</text>`});
    n.ch.forEach(k=>{const y1=n.y+n.h,m=(y1+k.y)/2;out+=`<path d="M${n.cx} ${y1}V${m}H${k.cx}V${k.y}" fill="none" stroke="#bbb" stroke-width="2"/>`;draw(k)})};
  draw(root);const H=ys[dh.length-1]+dh[dh.length-1]+10;
  dl(`<svg xmlns="http://www.w3.org/2000/svg" width="${root.w+20}" height="${H+10}" viewBox="-10 -5 ${root.w+20} ${H+10}" font-family="Vazirmatn,Tahoma,sans-serif">${out}</svg>`,'orgchart-'+safe(c.name)+'.svg','image/svg+xml');
}
async function backupDialog(){
  const d=$('#dlg');let l=[];
  try{const r=await fetch('/api/backups');if(!r.ok)throw 0;l=await r.json()}catch{return toast(t('err'))}
  d.innerHTML=`<h2>${t('rbk')}</h2><p class="mut">${t('rbkNote')}</p><div class="pickl">${l.map(f=>`<div class="pickrow"><span>${t(f.name.startsWith('contacts')?'persons':'companies')}</span><small>${new Date(f.mtime*1000).toLocaleString(S.lang==='fa'?'fa-IR':'en-GB')} · ${nf(Math.round(f.size/1024))} KB</small><button class="b" type="button" data-rbk="${esc(f.name)}" style="margin-inline-start:auto">${t('restore')}</button></div>`).join('')||`<p class="empty">${t('noRes')}</p>`}</div><div class="ft"><button class="b" type="button" data-x>${t('close')}</button></div>`;
  d.querySelector('[data-x]').onclick=()=>d.close();
  d.onclick=async e=>{const b=e.target.closest('[data-rbk]');if(!b||!confirm(t('rbkConfirm')))return;
    try{const r=await fetch('/api/restore',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:b.dataset.rbk})});if(!r.ok)throw 0;
      const[a,c]=await Promise.all([fetch('/api/contacts'),fetch('/api/companies')]);S.contacts=await a.json();S.data=await c.json();S.data.cats=S.data.cats||{};d.close();set({});toast(t('restored'))}catch{toast(t('err'))}};
  d.showModal();
}
function viewerDialog(){
  ask(`<h2>${t('viewerPw')}</h2><p class="mut">${t('viewerNote')}</p><label>${t('curPw')}</label><input type="password" name="cur" required autocomplete="current-password"><label>${t('viewerPw')}</label><input type="password" name="v1" minlength="4" autocomplete="new-password">`,
  async fd=>{try{const r=await authPost({action:'setviewer',password:fd.get('v1')||'',current:fd.get('cur')});
    if(r.status===403){toast(t('wrongPw'));return false}if(!r.ok){toast(t('err'));return false}toast(t('saved'))}catch{toast(t('err'));return false}});
}
async function boot(){
let loaded=false,st=null;
try{const r=await fetch('/api/auth');if(r.ok&&(r.headers.get('content-type')||'').includes('json'))st=await r.json()}catch{}
if(st){
  if(st.protected&&!st.authed){S.pw=true;return loginScreen()}
  try{const[a,b]=await Promise.all([fetch('/api/contacts'),fetch('/api/companies')]);
  if(a.ok&&b.ok){S.contacts=await a.json();S.data=await b.json();S.off=false;S.pw=!!st.protected;S.role=st.role||'admin';loaded=true;if(S.role==='admin'&&S.pw)loadPend()}}catch{}
}
if(!loaded&&window.__RO__){S.contacts=window.__RO__.contacts;S.data=window.__RO__.data;S.base='ro'+(window.__RO__.at||0);S.off=true;loaded=true}
if(!loaded&&Array.isArray(window.__CONTACTS__)){S.contacts=window.__CONTACTS__;S.data=window.__COMPANIES__||{companies:[],history:[]};S.base='f'+S.contacts.length+':'+S.contacts.reduce((m,p)=>Math.max(m,p.updated||0),0)+':'+JSON.stringify(S.data.companies||[]).length;S.off=true;loaded=true}
if(loaded&&S.off&&S.base){const l=loadLocal();if(l.contacts&&l.data){S.contacts=l.contacts;S.data=l.data;S.dirty=true}}
if(!loaded){S.off=true;const{contacts:lc,data:ld}=loadLocal();if(lc)S.contacts=lc;if(ld)S.data=ld}
S.data.companies=S.data.companies||[];S.data.history=S.data.history||[];S.data.cats=S.data.cats||{};S.data.plug=S.data.plug||{};S.data.plugOn=S.data.plugOn||[];
S.data.companies.forEach(c=>{if(!c.phones)c.phones=c.phone?[{label:'landline',value:c.phone}]:[]});
S.contacts.forEach(p=>{if(!Array.isArray(p.tags))p.tags=[]});
await loadPlugins();render();emit('ready')}
boot();
