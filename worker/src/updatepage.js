// صفحة رابط التحديث الخاص بالجمعية (/u/<الرمز>) في نسخة الإطلاق: ثلاث خطوات ثم إضافات اختيارية.
// مستقلة وخفيفة بلا مكتبات ولا بيانات جمعيات أخرى، ولا تصل إليها أسماء أو أرقام كاملة.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safe = (o) => JSON.stringify(o).replace(/[<\u2028\u2029]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));

export function updatePage(state, api) {
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><meta name="theme-color" content="#ffffff"><meta name="color-scheme" content="light">
<title>تحديث بيانات ${esc(state.name)}</title>
<meta property="og:title" content="تحديث بيانات ${esc(state.name)}"><meta property="og:description" content="رابط خاص بالجمعية من مجلس الجمعيات الأهلية بمنطقة عسير">
<style>${CSS}</style></head><body>
<header><div class="in"><button type="button" id="bk" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg><span>رجوع</span></button><img src="/brand-kit/asir-council-logo-navy.svg" alt="مجلس الجمعيات الأهلية بمنطقة عسير"><span id="st"></span></div><div class="pg" aria-hidden="true"><i id="pg"></i></div></header>
<main id="app" class="in"><p class="ld">جارٍ التحميل…</p></main>
<noscript><p class="in">تحتاج هذه الصفحة إلى تفعيل JavaScript في المتصفح.</p></noscript>
<script>const D=${safe(state)},API=${safe(api)};
${JS}</script></body></html>`;
}

const IBM = [400, 600, 700].flatMap((w) => [['arabic', 'U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFC'], ['latin', 'U+0000-00FF,U+2000-206F']].map(([s, r]) =>
  `@font-face{font-family:Ibm;font-weight:${w};font-display:swap;src:url(/fonts/ibm-plex-sans-arabic-${s}-${w}-normal.woff2) format("woff2");unicode-range:${r}}`)).join('');
const CSS = `
@font-face{font-family:Av;src:url(/fonts/AvenirArabic-Medium.woff2) format("woff2");font-weight:400 500;font-display:swap}
@font-face{font-family:Av;src:url(/fonts/AvenirArabic-Heavy.woff2) format("woff2");font-weight:600 900;font-display:swap}
${IBM}
:root{--n:#120C80;--b:#1249FF;--t:#2B3060;--m:#565C85;--l:#DFE6F3;--ice:#F1F5FC;--ok:#0B6B3F;--okb:#E3F6EC;--bad:#B42318;--badb:#FDECEA}
*{box-sizing:border-box;margin:0}html{-webkit-text-size-adjust:100%;scroll-padding:90px 0 110px}
body{font-family:Av,Ibm,"Segoe UI",Tahoma,sans-serif;font-size:17px;line-height:1.75;color:var(--t);background:#fff;overflow-wrap:anywhere}
button,input,textarea,select{font:inherit;color:inherit}button{cursor:pointer;border:0;background:none}
:focus-visible{outline:3px solid var(--b);outline-offset:2px;border-radius:12px}h1:focus,h2:focus{outline:0}
.in{width:min(680px,100%);margin:auto;padding-inline:20px}
header{position:sticky;top:0;z-index:5;background:#fff;border-bottom:1px solid var(--l)}header .in{display:flex;align-items:center;gap:12px;min-height:64px}header img{height:38px;width:auto}
#st{margin-inline-start:auto;font-size:15px;color:var(--m)}#bk{display:inline-flex;align-items:center;gap:4px;min-height:44px;margin-inline-start:-8px;padding:0 8px;font-size:15px;color:var(--n)}#bk[hidden]{display:none}#bk svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.pg{height:4px;background:var(--l);margin-bottom:-1px}.pg i{display:block;height:4px;width:0;background:var(--b);transition:width .35s ease-out}
main{padding-block:26px 0;min-height:70vh}.ld{padding:60px 0;text-align:center;color:var(--m)}
h1{font-size:clamp(25px,6.6vw,34px);line-height:1.4;font-weight:700;color:var(--n);text-wrap:balance}h2{font-size:20px;line-height:1.5;font-weight:700;color:var(--n)}
.sub{margin-top:4px;color:var(--m)}
.it{border-bottom:1px solid var(--l);padding:14px 0}.it .r{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px}.it .v{flex:1 1 170px;min-width:0}.it .v span{display:block;font-size:15px;color:var(--m);line-height:1.5}.it .v b{display:block;font-weight:600;color:var(--n);line-height:1.6}.it .v p{font-size:16px;line-height:1.75;white-space:pre-line}
.yn{display:flex;gap:8px}.yn button{min-width:76px;min-height:46px;padding:0 14px;border:1.5px solid #C5D0E6;border-radius:13px;font-size:16px;font-weight:600;color:var(--n);background:#fff;transition:background .15s,border-color .15s}
.yn .y[aria-pressed=true]{background:var(--okb);border-color:#5FBF8E;color:var(--ok)}.yn .e[aria-pressed=true]{background:#EAF0FF;border-color:var(--b);color:#0E3BD6}
.it.miss .v span::after{content:"، بلا إجابة";color:var(--bad)}
.ed{margin-top:12px;padding:16px;border-radius:16px;background:var(--ice)}
.f{margin-top:26px}.ed .f{margin-top:14px}.ed .f:first-child{margin-top:0}.f>label,.f>.lb{display:block;margin-bottom:7px;font-weight:600;color:var(--n)}.f small{display:block;margin-top:6px;font-size:15px;line-height:1.6;color:var(--m)}
input:not([type=checkbox]):not([type=radio]):not([type=file]),textarea,select{width:100%;min-height:52px;padding:11px 14px;border:1.5px solid #C5D0E6;border-radius:13px;background:#fff;color:var(--t);font-size:17px}textarea{line-height:1.75;resize:vertical;display:block}input[dir=ltr]{text-align:right}
input:focus,textarea:focus,select:focus{outline:0;border-color:var(--b);box-shadow:0 0 0 3px #1249ff26}[aria-invalid=true]{border-color:var(--bad)!important}
.er{margin-top:7px;font-size:15px;line-height:1.6;color:var(--bad)}.er:empty{display:none}
.ch{display:flex;flex-wrap:wrap;gap:8px}.ch label{position:relative;cursor:pointer}.ch input{position:absolute;opacity:0;inset:0;width:100%;height:100%;cursor:pointer}.ch span{display:flex;align-items:center;min-height:46px;padding:4px 15px;border:1.5px solid #C5D0E6;border-radius:13px;background:#fff;font-size:16px;color:var(--n)}.ch input:checked+span{background:var(--n);border-color:var(--n);color:#fff}.ch input:focus-visible+span{outline:3px solid var(--b);outline-offset:2px}
.nx{position:sticky;bottom:0;z-index:4;background:#fff;border-top:1px solid var(--l);margin:26px -20px 0;padding:14px 20px calc(14px + env(safe-area-inset-bottom))}.go{display:block;width:100%;min-height:56px;border-radius:15px;background:var(--b);color:#fff;font-size:18px;font-weight:700;transition:background .15s}.go:hover{background:#0E3BD6}.go:disabled{background:#8FA6E8;cursor:default}.nx p{margin-bottom:10px;font-size:15px;line-height:1.6;color:var(--m)}.nx p.w{color:var(--bad)}.nx p:empty{display:none}
.note{margin-top:18px;padding:14px 16px;border-radius:14px;background:#FFF6E3;color:#6B4300;font-size:16px}.note ul{margin:4px 0 0;padding-inline-start:20px}
.sum{margin-top:18px;border:1px solid var(--l);border-radius:16px;padding:6px 18px}.sum div{padding:12px 0;border-top:1px solid var(--l)}.sum div:first-child{border:0}.sum dt{font-size:15px;color:var(--m)}.sum dd{margin:0;font-weight:600;color:var(--n)}
.dn{text-align:center;padding-top:14px}.dn i{display:grid;place-items:center;width:76px;height:76px;margin:0 auto 16px;border-radius:50%;background:var(--okb);color:var(--ok)}.dn i svg{width:36px;height:36px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}.dn .lk{margin-top:10px}
.lk{min-height:44px;padding:0 6px;font-weight:600;color:var(--b);text-decoration:underline;text-underline-offset:5px}
.mo{margin:30px 0 40px;padding:20px 18px 8px;border-radius:20px;background:var(--ice)}.mo>p{color:var(--m)}.mo details{border-top:1px solid #D3DEF1}.mo details:first-of-type{margin-top:14px}.mo summary{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:56px;cursor:pointer;font-weight:600;color:var(--n);list-style:none}.mo summary::-webkit-details-marker{display:none}.mo summary em{font-style:normal;color:var(--b)}.mo details[open] summary em{visibility:hidden}.mo details>div{padding-bottom:20px}.mo .f{margin-top:4px}.mo .f+.f{margin-top:18px}.mo .go{margin:6px 0 14px}
.lg{display:flex;align-items:center;gap:14px}.lg img{width:76px;height:76px;object-fit:contain;border:1px solid var(--l);border-radius:14px;background:#fff;padding:6px}.lg label{display:inline-flex;align-items:center;min-height:48px;padding:0 18px;border:1.5px solid var(--b);border-radius:13px;background:#fff;color:var(--b);font-weight:600;cursor:pointer;position:relative}.lg input{position:absolute;inset:0;opacity:0;width:100%;cursor:pointer}.lg label:focus-within{outline:3px solid var(--b);outline-offset:2px}
.pv{margin-top:22px;font-size:15px;line-height:1.7;color:var(--m)}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
@media (min-width:700px){main{padding-top:40px}.nx{margin-inline:0;padding-inline:0}}
`;

const JS = String.raw`
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dig=s=>String(s||'').replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776);
const cnt=(n,a,b,c,d)=>n==1?a:n==2?b:n<11?n+' '+c:n+' '+d,bnd=n=>cnt(n,'بند واحد','بندان','بنود','بندًا'),info=n=>cnt(n,'معلومة واحدة','معلومتان','معلومات','معلومة');
const HAVE=D.items.filter(i=>i.have),NEED=D.items.filter(i=>!i.have),L=Object.fromEntries(D.items.map(i=>[i.k,i.l]));
const STEPS=[HAVE.length&&'have',NEED.length&&'need','send'].filter(Boolean);
const BEN=['الأسر','الأيتام','كبار السن','ذوو الإعاقة','الشباب','النساء','الأطفال','المرضى','عموم المجتمع'],REP=['المدير التنفيذي','المفوض','رئيس مجلس الإدارة','شخص آخر'],ROLES=['المدير التنفيذي','رئيس مجلس الإدارة','المفوض','موظف في الجمعية'];
const KEY='asirU:'+D.id;let S={a:{},v:{},name:'',role:'',note:''};try{S={...S,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch(e){}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const val=(k,d)=>k in S.v?S.v[k]:d??'';

/* ---- خانات كل بند ---- */
const inp=(k,l,h,x)=>'<div class="f"><label for="i_'+k+'">'+l+'</label><input id="i_'+k+'" name="'+k+'" value="'+esc(val(k,D.cur[k]))+'" '+(x||'')+'>'+(h?'<small>'+h+'</small>':'')+'<p class="er"></p></div>';
const sel=(k,l,O,v)=>'<div class="f"><label for="i_'+k+'">'+l+'</label><select id="i_'+k+'" name="'+k+'"><option value="">اختر</option>'+O.map(o=>'<option'+(o==v?' selected':'')+'>'+esc(o)+'</option>').join('')+'</select><p class="er"></p></div>';
const chs=(k,l,O,v,one,h)=>'<div class="f" data-g="'+k+'"><span class="lb" id="l_'+k+'">'+l+'</span><div class="ch" role="'+(one?'radiogroup':'group')+'" aria-labelledby="l_'+k+'">'+O.map(o=>{const [a,b]=Array.isArray(o)?o:[o,o];return '<label><input type="'+(one?'radio':'checkbox')+'" name="'+k+'" value="'+esc(a)+'"'+((one?v==a:(v||[]).includes(a))?' checked':'')+'><span>'+esc(b)+'</span></label>'}).join('')+'</div>'+(h?'<small>'+h+'</small>':'')+'<p class="er"></p></div>';
const uniq=a=>[...new Set(a)];
const ED={
 n:t=>inp('n',t||'الاسم كما في الترخيص','','maxlength="200"'),
 lic:t=>inp('lic',t||'رقم الترخيص الصحيح','','inputmode="numeric" dir="ltr" maxlength="20"'),
 exp:t=>inp('exp',t||'تاريخ انتهاء الترخيص','كما في شهادة الترخيص السارية','type="date" min="'+new Date().toISOString().slice(0,10)+'"'),
 gov:t=>sel('gov',t||'محافظة المقر',D.govs,val('gov',D.cur.gov)),
 cls:()=>{const g=val('grp',D.cur.grp),a=val('s1',D.cur.s1),b=val('s2',D.cur.s2);return sel('grp','المجال الرئيسي',uniq(D.fields.map(f=>f[0])),g)+sel('s1','التصنيف الفرعي',uniq(D.fields.filter(f=>f[0]==g).map(f=>f[1])),a)+sel('s2','التخصص',uniq(D.fields.filter(f=>f[0]==g&&f[1]==a).map(f=>f[2])),b)},
 scope:t=>{const v=val('scope',D.cur.scope);return chs('scope',t||'أين تقدمون خدماتكم؟',[['hq',D.gov+' فقط'],['govs','محافظات نختارها'],['region','كل منطقة عسير'],['national','كل المملكة']],v,1)+(v=='govs'?chs('scopeGovs','اختاروا المحافظات',D.govs.filter(g=>g!=D.gov),val('scopeGovs',D.cur.scopeGovs)):'')},
 about:t=>'<div class="f"><label for="i_about">'+(t||'نبذة عن الجمعية')+'</label><textarea id="i_about" name="about" rows="4" maxlength="'+D.max.about+'">'+esc(val('about',D.cur.about))+'</textarea><small>ماذا تقدمون ولمن، في سطرين أو ثلاثة</small><p class="er"></p></div>',
 ben:t=>chs('ben',t||'من تخدمون؟',uniq([...BEN,...(D.cur.ben||[])]),val('ben',D.cur.ben),0,'اختاروا كل ما ينطبق'),
 email:t=>inp('email',t||'البريد الرسمي للجمعية','','type="email" dir="ltr" autocomplete="email" placeholder="info@example.org"'),
 mobile:t=>inp('mobile',t||'جوال واتساب للجمعية','رقم يتابعه من يمثّل الجمعية','type="tel" inputmode="tel" dir="ltr" placeholder="05xxxxxxxx"'),
 pres:t=>inp('pres',t||'اسم رئيس مجلس الإدارة','','maxlength="120" autocomplete="off"'),
 rep:t=>{const r=val('repIs',D.repIs),W=D.who[r]||['',''],ph=m=>m?'<small>المسجّل: '+esc(m)+'. اتركوه فارغًا إن كان صحيحًا</small>':'';const f=(k,l,m,x)=>'<div class="f"><label for="i_'+k+'">'+l+'</label><input id="i_'+k+'" name="'+k+'" value="'+esc(S.v[k]||'')+'" '+x+'>'+ph(m)+'<p class="er"></p></div>';
  return chs('repIs',t||'من يتابع بيانات الجمعية مع المجلس؟',REP,r,1)+(!r?'':(r=='رئيس مجلس الإدارة'?'':f('repN','الاسم',W[0],'maxlength="120" autocomplete="off"'))+(r=='شخص آخر'?f('repRole','صفته في الجمعية','','maxlength="80"'):'')+f('repM','جواله',W[1],'type="tel" inputmode="tel" dir="ltr" placeholder="05xxxxxxxx"'))}
};
/* أسماء الخانات في كل بند، ثم ما يُرسل منها */
const KS={n:['n'],lic:['lic'],exp:['exp'],gov:['gov'],cls:['grp','s1','s2'],scope:['scope','scopeGovs'],about:['about'],ben:['ben'],email:['email'],mobile:['mobile'],pres:['pres'],rep:['repIs','repN','repRole','repM']};
const TEL=v=>/^(05\d{8}|\+9665\d{8})$/.test(v),tel=v=>dig(v).replace(/[\s-]/g,'').replace(/^(00966|966)/,'+966').replace(/^5(\d{8})$/,'05$1');
/* يعيد {d: ما يُرسل} أو {e:[الخانة, السبب]} أو null إن كانت فارغة */
function read(k,need){const v=n=>String(val(n,need?'':D.cur[n])).trim(),one=(n,x)=>x?{d:{[n]:x}}:null;
 if(k=='n')return one('n',v('n'));if(k=='about')return one('about',v('about'));if(k=='pres')return one('pres',v('pres'));if(k=='gov')return one('gov',v('gov'));
 if(k=='lic'){const x=dig(v('lic')).replace(/\s/g,'');return !x?null:/^\d+$/.test(x)?one('lic',x):{e:['lic','رقم الترخيص أرقام فقط']}}
 if(k=='exp'){const x=v('exp');return !x?null:x<new Date().toISOString().slice(0,10)?{e:['exp','هذا التاريخ مضى. اكتبوا تاريخ الانتهاء بعد التجديد']}:one('exp',x)}
 if(k=='email'){const x=v('email');return !x?null:/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(x)?one('email',x):{e:['email','اكتبوا البريد كاملًا، مثل info@example.org']}}
 if(k=='mobile'){const x=tel(v('mobile'));return !x?null:TEL(x)?one('mobile',x):{e:['mobile','اكتبوا الجوال بصيغة 05xxxxxxxx']}}
 if(k=='ben'){const b=val('ben',D.cur.ben)||[];return b.length?{d:{ben:b}}:null}
 if(k=='scope'){const s=v('scope')||D.cur.scope,g=val('scopeGovs',D.cur.scopeGovs)||[];return !s?null:s!='govs'?{d:{scope:s,scopeGovs:[]}}:g.length?{d:{scope:s,scopeGovs:g}}:{e:['scopeGovs','اختاروا محافظة واحدة على الأقل']}}
 if(k=='cls'){const [g,a,b]=['grp','s1','s2'].map(n=>val(n,D.cur[n]));return !g?null:!a?{e:['s1','اختاروا التصنيف الفرعي']}:!b?{e:['s2','اختاروا التخصص']}:{d:{grp:g,s1:a,s2:b}}}
 if(k=='rep'){const r=val('repIs',D.repIs);if(!r)return null;const W=D.who[r]||['',''],n=String(S.v.repN||'').trim(),m=tel(S.v.repM),d={repIs:r};if(!need&&!('repIs' in S.v)&&!n&&!m)return null;
  if(!n&&!W[0]&&r!='رئيس مجلس الإدارة')return {e:['repN','اكتبوا الاسم']};if(!m&&!W[1])return {e:['repM','اكتبوا الجوال']};if(m&&!TEL(m))return {e:['repM','اكتبوا الجوال بصيغة 05xxxxxxxx']};
  const [a,b]={'المفوض':['del','delMobile'],'المدير التنفيذي':['exec','execMobile'],'رئيس مجلس الإدارة':['','presMobile'],'شخص آخر':['repName','repMobile']}[r];if(r=='شخص آخر'){const o=String(S.v.repRole||'').trim();if(!o)return {e:['repRole','اكتبوا صفته في الجمعية']};d.repRole=o}
  if(n&&a)d[a]=n;if(m)d[b]=m;return {d}}
}
const same=(a,b)=>JSON.stringify(Array.isArray(a)?[...a].sort():a??'')==JSON.stringify(Array.isArray(b)?[...b].sort():b??'');
/* هل غيّر شيئًا فعلًا في بند مسجّل؟ */
const moved=(k,d)=>['email','mobile','pres','rep'].includes(k)||Object.entries(d).some(([n,v])=>!same(v,D.cur[n]||(Array.isArray(v)?[]:'')));

/* ---- الربط ---- */
function bind(root,re){const on=e=>{const i=e.target,n=i.name;if(!n||i.type=='file'||i.dataset.x!=null)return;const g=i.type=='radio'||i.type=='checkbox';
  S.v[n]=i.type=='checkbox'?$$('[name="'+n+'"]:checked',root).map(x=>x.value):i.value;if(n=='grp'){S.v.s1='';S.v.s2=''}if(n=='s1')S.v.s2='';if(n=='repIs'){S.v.repN='';S.v.repM=''}
  const f=i.closest('.f'),r=f&&$('.er',f);if(r)r.textContent='';i.removeAttribute('aria-invalid');keep();if((['scope','repIs'].includes(n)&&e.type=='change')||(['grp','s1'].includes(n)&&e.type=='change'))re(n)};root.addEventListener('input',on);root.addEventListener('change',on)}
function bad(n,t){const i=$('[name="'+n+'"]')||$('[data-g="'+n+'"] input'),f=i&&(i.closest('[data-g]')||i.closest('.f'));if(!i)return false;const d=i.closest('details');if(d)d.open=true;const e=f&&$('.er',f);if(e){e.textContent=t;e.id='e_'+n;i.setAttribute('aria-describedby',e.id)}i.setAttribute('aria-invalid','true');i.focus({preventScroll:true});(f||i).scrollIntoView({block:'center'});return true}
const foc=n=>{const i=$('[name="'+n+'"]:checked')||$('[name="'+n+'"]');i&&i.focus({preventScroll:true})};

/* ---- الخطوات ---- */
let cur='',warned=0;
function frame(k,h){cur=k;const i=STEPS.indexOf(k);$('#st').textContent=k=='done'?'وصل ردّكم':(i+1)+' من '+STEPS.length;$('#pg').style.width=(k=='done'?100:Math.round((i+1)/(STEPS.length+(k=='send'?.35:0))*100))+'%';$('#bk').hidden=k=='done'||i<1;app.innerHTML=h}
function show(k,push){warned=0;({have:vHave,need:vNeed,send:vSend,done:vDone})[k]();if(k==STEPS[0]&&D.last&&(D.last.ok.length||D.last.no.length))$('.sub',app).insertAdjacentHTML('afterend','<div class="note" id="lst"><b>نتيجة مراجعة ما أرسلتموه</b><ul>'+(D.last.ok.length?'<li>اعتُمد: '+esc(D.last.ok.join('، '))+'</li>':'')+(D.last.no.length?'<li>لم يُعتمد: '+esc(D.last.no.join('، '))+'. راجعوه ثم أرسلوه مرة أخرى، أو اسألوا المجلس.</li>':'')+'</ul></div>');scrollTo(0,0);const h=$('h1',app);if(h&&push!=null){h.tabIndex=-1;h.focus({preventScroll:true})}if(push)history.pushState({k},'')}
const next=()=>show(STEPS[STEPS.indexOf(cur)+1],true);
addEventListener('popstate',e=>{const k=e.state&&e.state.k||STEPS[0];if(cur!='done')show(k,false)});$('#bk').onclick=()=>history.state&&history.state.k?history.back():show(STEPS[STEPS.indexOf(cur)-1],false);

function vHave(){
 const row=i=>{const a=S.a[i.k];return '<div class="it" data-i="'+i.k+'"><div class="r"><div class="v"><span id="t_'+i.k+'">'+i.l+'</span>'+(i.k=='about'?'<p>'+esc(i.v)+'</p>':'<b>'+esc(i.v)+'</b>')+'</div><div class="yn" role="group" aria-labelledby="t_'+i.k+'"><button type="button" class="y" aria-pressed="'+(a=='ok')+'">صحيح</button><button type="button" class="e" aria-pressed="'+(a=='ed')+'">تعديل</button></div></div>'+(a=='ed'?'<div class="ed">'+ED[i.k]()+'</div>':'')+'</div>'};
 frame('have','<h1>هل هذه البيانات صحيحة؟</h1><p class="sub">'+esc(D.name)+'. اضغطوا «صحيح» أمام كل بند، أو عدّلوه.</p><div id="ls">'+HAVE.map(row).join('')+'</div><p class="pv">الأسماء والأرقام مخفية جزئيًا لحمايتها. لا نطلب كلمات مرور ولا بيانات بنكية.</p><div class="nx"><p role="status"></p><button type="button" class="go">التالي</button></div>');
 const ls=$('#ls'),re=k=>{const i=HAVE.find(x=>x.k==k),o=$('[data-i="'+k+'"]');o.outerHTML=row(i)},own=n=>Object.keys(KS).find(k=>KS[k].includes(n));
 bind(ls,n=>{re(own(n));foc(n)});
 ls.onclick=e=>{const b=e.target.closest('.yn button');if(!b)return;const k=b.closest('.it').dataset.i,ed=b.classList.contains('e');S.a[k]=ed?(S.a[k]=='ed'?'':'ed'):S.a[k]=='ok'?'':'ok';if(S.a[k]!='ed')KS[k].forEach(n=>delete S.v[n]);keep();re(k);warned=0;$('.nx p').textContent='';const o=$('[data-i="'+k+'"]');if(S.a[k]=='ed'){const f=$('.ed input:not([type=radio]):not([type=checkbox]),.ed textarea,.ed select,.ed input',o);f&&f.focus({preventScroll:true});$('.ed',o).scrollIntoView({block:'nearest'})}else $(ed?'.e':'.y',o).focus({preventScroll:true})};
 $('.go').onclick=()=>{for(const i of HAVE)if(S.a[i.k]=='ed'){const r=read(i.k);if(r&&r.e)return bad(...r.e);if(!r&&i.k!='rep')return bad(KS[i.k][0],'اكتبوا القيمة الصحيحة، أو اضغطوا «صحيح»')}
  const M=HAVE.filter(i=>!S.a[i.k]);if(M.length&&!warned){warned=1;M.forEach(i=>$('[data-i="'+i.k+'"]').classList.add('miss'));const p=$('.nx p');p.className='w';p.textContent='بقي '+bnd(M.length)+' بلا إجابة. أجيبوا، أو اضغطوا «التالي» مرة أخرى للمتابعة.';$('[data-i="'+M[0].k+'"]').scrollIntoView({block:'center'});$('[data-i="'+M[0].k+'"] .y').focus({preventScroll:true});return}next()}}

function vNeed(){
 const draw=()=>NEED.map(i=>'<div data-n="'+i.k+'">'+(i.k=='exp'&&i.was?ED.exp('الترخيص المسجّل انتهى في '+i.was+'. ما تاريخ انتهائه بعد التجديد؟'):ED[i.k]())+'</div>').join('');
 frame('need','<h1>'+(NEED.length==1?'بقيت معلومة واحدة':NEED.length==2?'بقيت معلومتان':'بقيت '+info(NEED.length))+'</h1><p class="sub">غير مسجّلة لدينا. اكتبوا ما تعرفونه، ويمكن ترك الباقي.</p>'+(D.notes.length?'<div class="note"><b>ملاحظات من فريق المجلس</b><ul>'+D.notes.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ul></div>':'')+'<div id="nd">'+draw()+'</div>'+(NEED.some(i=>['email','mobile','rep','pres'].includes(i.k))?'<p class="pv">الجوال والأسماء ليتواصل المجلس معكم، ولا تُنشر في الموقع.</p>':'')+'<div class="nx"><p role="status"></p><button type="button" class="go">التالي</button></div>');
 bind($('#nd'),n=>{const k=Object.keys(KS).find(k=>KS[k].includes(n));$('[data-n="'+k+'"]').innerHTML=ED[k]();foc(n)});
 $('.go').onclick=()=>{for(const i of NEED){const r=read(i.k,1);if(r&&r.e)return bad(...r.e)}next()}}

function pack(){const data={},ok=[],ed=[],ad=[];HAVE.forEach(i=>{const a=S.a[i.k];if(a=='ok')ok.push(i.k);if(a=='ed'){const r=read(i.k);if(r&&r.d&&moved(i.k,r.d)){Object.assign(data,r.d);ed.push(i.k)}else ok.push(i.k)}});NEED.forEach(i=>{const r=read(i.k,1);if(r&&r.d){Object.assign(data,r.d);ad.push(i.k)}});return {data,ok,ed,ad,none:NEED.filter(i=>!ad.includes(i.k)).map(i=>i.k)}}
const who=()=>'<div class="f"><label for="i_name">اسمكم</label><input id="i_name" name="submitter_name" data-x autocomplete="name" maxlength="120" value="'+esc(S.name)+'"><p class="er"></p></div><div class="f" data-g="submitter_role"><span class="lb" id="l_role">صفتكم في الجمعية</span><div class="ch" role="radiogroup" aria-labelledby="l_role">'+ROLES.map(r=>'<label><input type="radio" data-x name="submitter_role" value="'+r+'"'+(S.role==r?' checked':'')+'><span>'+r+'</span></label>').join('')+'</div><p class="er"></p></div>';
const bindWho=r=>r.addEventListener('input',e=>{const i=e.target;if(i.name=='submitter_name')S.name=i.value;else if(i.name=='submitter_role')S.role=i.value;else return;const f=i.closest('.f');$('.er',f).textContent='';$$('[aria-invalid]',f).forEach(x=>x.removeAttribute('aria-invalid'));keep()});
const whoBad=()=>S.name.trim().length<2?bad('submitter_name','اكتبوا الاسم'):!S.role?bad('submitter_role','اختاروا الصفة'):false;
async function post(data,ok,logo,btn,lic){const F=new FormData();F.set('v','2');F.set('data',JSON.stringify(data));F.set('ok',JSON.stringify(ok));F.set('submitter_name',S.name.trim());F.set('submitter_role',S.role);if(S.note.trim())F.set('note',S.note.trim());if(logo)F.set('logo',logo);if(lic)F.set('licFile',lic);
 const t=btn.textContent;btn.disabled=true;btn.textContent='جارٍ الإرسال…';const p=btn.parentNode.querySelector('p[role=status]');if(p){p.className='';p.textContent=''}
 try{const r=await fetch(API,{method:'POST',body:F}),j=await r.json().catch(()=>({}));if(r.ok)return true;const x=j.error||{};throw Object.assign(new Error(x.message||'تعذّر الإرسال. حاولوا مرة أخرى.'),{f:x.details&&x.details.field})}
 catch(e){btn.disabled=false;btn.textContent=t;const m=e instanceof TypeError?'لا يوجد اتصال بالإنترنت. ما كتبتموه محفوظ، حاولوا بعد قليل.':e.message;if(!(e.f&&bad(e.f,m))&&p){p.className='w';p.textContent=m}return false}}

let LIC=null;
function vSend(){const P=pack(),off=[...P.ed,...P.ad].some(k=>['n','lic','exp','gov'].includes(k)),n=P.ok.length+P.ed.length+P.ad.length,li=(t,k)=>k.length?'<div><dt>'+t+'</dt><dd>'+k.map(x=>L[x]).join('، ')+'</dd></div>':'';
 frame('send','<h1>راجعوا ثم أرسلوا</h1><p class="sub">يراجعها فريق المجلس قبل نشرها.</p>'+(n?'<dl class="sum">'+li('صحيح كما هو',P.ok)+li('عدّلتموه',P.ed)+li('أكملتموه',P.ad)+li('لم يكتمل',P.none)+'</dl>':'<div class="note">لم تؤكدوا أو تعدّلوا شيئًا بعد. ارجعوا وأجيبوا عن بند واحد على الأقل.</div>')+(off?'<div class="f"><span class="lb" id="l_lic">صورة شهادة الترخيص (اختيارية)</span><div class="lg"><label><span>'+(LIC?'اختاروا ملفًا آخر':'اختاروا الملف')+'</span><input type="file" id="lcf" aria-labelledby="l_lic" accept="application/pdf,image/png,image/jpeg,image/webp"></label><b id="lcn">'+esc(LIC?LIC.name:'')+'</b></div><small>تساعد على اعتماد بيانات الترخيص أسرع، ولا تُنشر. PDF أو صورة حتى 10 ميجابايت.</small><p class="er" id="lce" role="alert"></p></div>':'')+'<div id="wh">'+who()+'<div class="f"><label for="i_note">ملاحظة للمجلس (اختيارية)</label><textarea id="i_note" data-x rows="2" maxlength="600">'+esc(S.note)+'</textarea></div></div><p class="pv">بإرسالكم تؤكدون أنكم مخوّلون من الجمعية بتحديث بياناتها.</p><div class="nx"><p role="status"></p><button type="button" class="go"'+(n?'':' disabled')+'>أرسل للمجلس</button></div>');
 bindWho($('#wh'));$('#i_note').oninput=e=>{S.note=e.target.value;keep()};
 if(off)$('#lcf').onchange=e=>{const f=e.target.files[0],r=$('#lce');r.textContent='';if(!f)return;if(!/^(application\/pdf|image\/(png|jpeg|webp))$/.test(f.type))r.textContent='اختاروا ملف PDF أو صورة PNG أو JPG';else if(f.size>10*1048576)r.textContent='حجم الملف أكبر من 10 ميجابايت';else{LIC=f;$('#lcn').textContent=f.name;return}LIC=null;$('#lcn').textContent='';e.target.value=''};
 $('.go').onclick=async e=>{if(whoBad())return;if(await post(P.data,P.ok,null,e.currentTarget,off?LIC:null)){D.sent='الآن';LIC=null;const PV=['email','mobile','pres','rep'],last={a:{...S.a},v:{...S.v}};PV.forEach(k=>{delete last.a[k];KS[k].forEach(n=>delete last.v[n])});S={last,a:{},v:{},name:S.name,role:S.role,note:'',done:1};keep();history.replaceState(null,'');show('done',false)}}}

/* ---- بعد الإرسال: إضافات اختيارية ---- */
let LOGO=null;
function vDone(add){const m=D.more,ta=(k,l,h,r,x)=>'<div class="f"><label for="i_'+k+'">'+l+'</label><textarea id="i_'+k+'" name="'+k+'" rows="'+r+'" maxlength="'+x+'">'+esc(val(k,m[k]))+'</textarea>'+(h?'<small>'+h+'</small>':'')+'<p class="er"></p></div>',tx=(k,l,h,x)=>'<div class="f"><label for="i_'+k+'">'+l+'</label><input id="i_'+k+'" name="'+k+'" value="'+esc(val(k,m[k]))+'" '+(x||'')+'>'+(h?'<small>'+h+'</small>':'')+'<p class="er"></p></div>',dt=(t,has,h)=>'<details><summary>'+t+'<em>'+(has?'عدّلوا':'أضيفوا')+'</em></summary><div>'+h+'</div></details>';
 frame('done','<div class="dn"><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></i><h1>'+(add?'وصلت الإضافات، شكرًا لكم':'وصلت بياناتكم، شكرًا لكم')+'</h1><p class="sub" role="status">يراجعها فريق المجلس، ثم تظهر في صفحة جمعيتكم.'+(D.sent&&D.sent!='الآن'?' آخر إرسال: '+esc(D.sent)+'.':'')+'</p><button type="button" class="lk" id="ag">تعديل ما أرسلتموه</button></div><section class="mo" id="mo"><h2>هل تريدون إثراء صفحتكم؟</h2><p>اختياري، ويمكنكم العودة إليه من الرابط نفسه حتى '+esc(D.expires)+'.</p>'
  +dt('شعار الجمعية',m.logo,'<div class="lg">'+(m.logo?'<img id="lgp" src="'+esc(m.logo)+'" alt="الشعار الحالي">':'<img id="lgp" alt="" hidden>')+'<label><span>اختاروا صورة</span><input type="file" id="lgf" accept="image/png,image/jpeg,image/webp,image/svg+xml"></label></div><p class="er" id="lge" role="alert"></p>')
  +dt('البرامج والخدمات',m.progs,ta('progs','أبرز ما تقدمونه','برنامج في كل سطر. مثال: النقل الخيري: مركبات مهيأة إلى المراكز الصحية',5,1500))
  +(D.page?dt('أرقام الجمعية',m.nums,ta('nums','الأرقام','رقم في كل سطر ثم وصفه، حتى 6 أرقام. مثال: 16,200 مشوار نقل خيري',4,600)+tx('numsSrc','مصدر الأرقام وفترتها','لا تُنشر الأرقام بدون مصدرها. مثال: التقرير السنوي 2025','maxlength="160"')):'')
  +dt('الموقع والحسابات',m.web||m.social,tx('web','الموقع الإلكتروني','','dir="ltr" inputmode="url" placeholder="https://"')+tx('social','حساب X أو انستقرام','','dir="ltr" maxlength="100"')+(D.page?ta('visit','العنوان وساعات العمل للزوار','',2,200):''))
  +(D.page?dt('رؤية الجمعية',m.vision,ta('vision','الرؤية','',2,300))+dt('الجوائز والأدلة',m.awards||m.guides,ta('awards','الجوائز والشهادات','جائزة أو شهادة في كل سطر',3,800)+ta('guides','أدلة تنشرها الجمعية','دليل في كل سطر: عنوانه ثم رابطه الذي يبدأ بـ https://',3,1500)):'')
  +'<div id="ms" hidden>'+(S.name.trim().length>1&&S.role?'':who())+'<p role="status"></p><button type="button" class="go">أرسل الإضافات</button></div></section>');
 const K=['progs','nums','numsSrc','web','social','visit','vision','awards','guides'],mo=$('#mo'),dirty=()=>K.filter(k=>k in S.v&&String(S.v[k]).trim()!=String(m[k]||'')),up=()=>{$('#ms').hidden=!(LOGO||dirty().length)};bind(mo,()=>{});bindWho(mo);mo.addEventListener('input',up);up();dirty().forEach(k=>{const d=$('#i_'+k);if(d)d.closest('details').open=true});
 $('#ag').onclick=()=>{D.sent='';if(S.last&&!Object.keys(S.a).length){S.a={...S.last.a};S.v={...S.last.v,...S.v};keep()}show(STEPS[0],true)};
 $('#lgf').onchange=e=>{const f=e.target.files[0],r=$('#lge');r.textContent='';if(!f)return;if(!/^image\/(png|jpeg|webp|svg\+xml)$/.test(f.type)){r.textContent='اختاروا صورة PNG أو JPG أو SVG';e.target.value='';return}if(f.size>5*1048576){r.textContent='حجم الصورة أكبر من 5 ميجابايت';e.target.value='';return}LOGO=f;const p=$('#lgp');p.src=URL.createObjectURL(f);p.alt='الشعار المختار';p.hidden=false;up()};
 $('#ms .go').onclick=async e=>{const d={};dirty().forEach(k=>d[k]=String(S.v[k]).trim());if(d.web&&!/^https?:/i.test(d.web))d.web='https://'+d.web;if(d.nums&&!String(val('numsSrc',m.numsSrc)).trim())return bad('numsSrc','اكتبوا مصدر الأرقام وفترتها');if(whoBad())return;
  if(await post(d,[],LOGO,e.currentTarget)){Object.assign(m,d);if(LOGO)m.logo=$('#lgp').src;LOGO=null;K.forEach(k=>delete S.v[k]);keep();show('done',false);vDone(1);scrollTo(0,0);$('h1').tabIndex=-1;$('h1').focus({preventScroll:true})}}}

fetch(API+'/open',{method:'POST',keepalive:true}).catch(()=>{});
show(D.sent?'done':STEPS[0]);
`;
