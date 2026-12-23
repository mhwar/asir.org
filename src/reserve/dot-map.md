# خريطة النقاط (محفوظة، غير مستخدمة)

كانت القسم الثاني في الرئيسية حتى ديسمبر 2026: كل نقطة جمعية، مجمّعة في محافظتها، وتستجيب للبحث والمجال والجهة المشرفة. رُفعت لأنها تكرر ما في مجسم الترحيب، وحُفظت هنا لتُستخدم لاحقًا (تقرير، شاشة عرض، صورة).

ما زال في الموقع ما تعتمد عليه: `GEO.dots` و`lhSlots()` (مواضع النقاط) و`lhRel()` (صورة التضاريس `/art/asir.webp`). والنسخة العاملة كاملة في التاريخ عند `4250b45`.

## الترميز

```html
    <div class="lh-sbx"><form class="lh-sb" id="lhForm" role="search"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.800-3.800"/></svg><label class="lh-sr" for="lhQ">ابحث باسم الجمعية أو مجالها أو محافظتها أو رقم ترخيصها</label><input id="lhQ" type="search" autocomplete="off" placeholder="جمعية أو مجال أو محافظة"><button type="submit">بحث</button></form><div class="lh-sg" id="lhSg" hidden></div><p class="lh-sr" id="lhSl" aria-live="polite"></p></div>
    <div class="lh-try"><span class="lh-sr">أمثلة:</span><button type="button" data-lq="أيتام">أيتام</button><button type="button" data-lq="تحفيظ القرآن">تحفيظ القرآن</button><button type="button" data-lq="ذوي الإعاقة">ذوي الإعاقة</button></div>
  </div></div><div class="lh-md" id="lhMd"></div><p class="lh-cr">عدد الجمعيات في كل محافظة. اختر محافظة لترى جمعياتها</p></section>
<section class="lh-sec ice lh-x" id="lhMap"><div class="lh-w lh-hg">
  <div class="lh-xp"><h2 class="lh-h2">تصفّح الجمعيات بالمجال والمحافظة</h2>
  <div class="lh-r1" id="lhR1" tabindex="-1"><div aria-live="polite"><b></b><span></span></div><button type="button" data-lc hidden>مسح</button></div>
  <div class="lh-fl" id="lhFl" role="group" aria-label="مجالات العمل"></div>
  <div class="lh-r2"><div id="lhBd"></div><div class="lh-ac"><button type="button" data-lo>افتح الدليل</button><select id="lhGv" aria-label="المحافظة"></select></div></div></div>
  <div class="lh-dm" id="lhDm"></div>
</div></section>
```

## الأنماط

```css
/* الخريطة: تضاريس حقيقية، وكل نقطة جمعية */
.lh-x{--dot:#120F7E;--hot:#1249FF;--tx:#120F7E;--halo:#EAF2FF;--gl:rgba(18,15,126,.42);--on:rgba(18,73,255,.2);--fg:rgba(238,244,255,.72);--sh:#B4CAF6}html[data-theme=dark] .lh-x{--dot:#A9CCFF;--hot:#fff;--tx:#fff;--halo:#16147A;--gl:rgba(169,190,255,.5);--on:rgba(92,140,255,.35);--fg:rgba(22,31,49,.72);--sh:#080722}
.lh-x{padding-bottom:40px}.lh-x>.lh-hg{display:grid;grid-template-columns:minmax(0,500px) minmax(0,1fr);gap:24px 56px;align-items:center}.lh-xp{display:grid;grid-template-columns:minmax(0,1fr);gap:22px}.lh-xp .lh-h2{font-size:clamp(30px,2.9vw,42px)}#lhome .lh-r1.all{min-height:0}#lhome .lh-r1.all b{font-size:30px}
.lh-r1{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:84px;outline-offset:6px}.lh-r1>div{display:flex;align-items:center;gap:18px;min-width:0}.lh-r1 b{font-size:76px;line-height:1;font-weight:700;color:var(--blue);font-variant-numeric:tabular-nums}.lh-r1 span{font-size:19px;line-height:1.5;font-weight:600;color:var(--hd)}.lh-r1 button{flex:none;min-height:44px;padding:0 18px;border-radius:99px;border:1.5px solid var(--lhk);font-size:16px;font-weight:600;color:var(--hd)}.lh-r1 [hidden],.lh-ac [hidden]{display:none}.lh-r1:focus:not(:focus-visible){outline:0}
.lh-fl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.lh-fl p{display:none}.lh-fl button{display:grid;grid-template-columns:24px minmax(0,1fr) auto;gap:10px;align-items:center;min-height:54px;padding:4px 16px;border-radius:16px;background:var(--sf);color:var(--hd);font-size:16px;line-height:1.35;font-weight:600;text-align:start;transition:background .2s,color .2s}.lh-fl .i{width:23px;height:23px;stroke-width:1.8;color:var(--blue)}.lh-fl b{font-variant-numeric:tabular-nums}.lh-fl [aria-pressed=true]{background:#1249FF;color:#fff}.lh-fl [aria-pressed=true] .i{color:#fff}.lh-fl .z0{opacity:.45;cursor:default}@media(hover:hover){.lh-fl button:not([aria-pressed=true],:disabled):hover{box-shadow:inset 0 0 0 2px var(--blue)}}
.lh-r2{min-width:0}#lhBd:not(:empty){min-height:104px}#lhBd p{font-size:17px;line-height:1.75;color:var(--lhx)}#lhBd p a{min-height:44px;display:inline-flex;align-items:center;margin-inline-end:24px;color:var(--blue);font-weight:600;text-decoration:underline;text-underline-offset:6px}
#lhBd dl{display:grid;gap:10px}#lhBd dl>div{display:grid;grid-template-columns:142px minmax(0,1fr);gap:12px;align-items:center;font-size:16px;line-height:1.5;color:var(--hd)}#lhBd dd{display:grid;grid-template-columns:minmax(0,1fr) 34px;gap:12px;align-items:center}#lhBd dd i{height:8px;border-radius:9px;background:var(--blue)}#lhBd dd b{text-align:end;font-variant-numeric:tabular-nums}
#lhBd ul{list-style:none;margin:0;padding:0}#lhBd li a{display:flex;align-items:center;justify-content:space-between;gap:14px;min-height:48px;padding:6px 0;color:var(--hd);border-bottom:1.5px solid var(--ln)}#lhBd li:last-child a{border:0}#lhBd li b{min-width:0;font-size:16.5px;line-height:1.45;font-weight:600}#lhBd li span{flex:none;max-width:45%;font-size:15px;color:var(--lhx);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lh-ac{display:flex;gap:12px;align-items:center}#lhBd:not(:empty)+.lh-ac{margin-top:16px}.lh-ac button{min-height:54px;padding:0 26px;border-radius:15px;background:#1249FF;color:#fff;font-size:17px;font-weight:700;white-space:nowrap}.lh-ac select{appearance:none;flex:1;min-width:0;min-height:54px;padding:0 18px;padding-inline-end:42px;border:1.5px solid var(--lhk);border-radius:15px;background:var(--sf) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='9' fill='none' stroke='%231249FF' stroke-width='2'%3E%3Cpath d='m1 1 6 6 6-6'/%3E%3C/svg%3E") no-repeat left 16px center;color:var(--hd);font:inherit;font-size:16.5px;font-weight:600}
.lh-dm{position:relative;min-width:0}.lh-dm svg{display:block;width:100%;height:auto;max-height:max(600px,min(820px,calc(100vh - 110px)));overflow:visible;font-family:inherit;direction:rtl}.lh-dm>p{margin-top:6px;text-align:center;font-size:14.5px;color:var(--lhx)}
.lh-dm g{transform-origin:0 0;transition:transform .7s cubic-bezier(.3,.8,.3,1)}.lh-dm .lh-dp{fill:var(--sh)}.lh-dm path[data-i]{fill:transparent;stroke:var(--gl);stroke-width:1.5;stroke-linejoin:round;cursor:pointer;transition:fill .3s}.lh-dm path.on{fill:var(--on);stroke:var(--hot);stroke-width:2}.lh-dm path.dim{fill:var(--fg)}@media(hover:hover){.lh-dm path[data-i]:not(.on):hover{fill:var(--on)}}
.lh-dm circle{fill:var(--dot);pointer-events:none;transition:opacity .35s,fill .35s,r .35s}.lh-dm circle.off{opacity:.17}.lh-dm circle.hot{fill:var(--hot)}.lh-zm circle:not(.off){pointer-events:all;cursor:pointer}.lh-zm circle.off{opacity:.12}
.lh-dm text{fill:var(--tx);font-weight:600;text-anchor:middle;pointer-events:none;stroke:var(--halo);paint-order:stroke;stroke-linejoin:round;transition:opacity .3s}.lh-dm tspan{font-weight:700}.lh-dm .lh-ta{font-weight:600}.lh-dm text.on{font-weight:700}
.lh-zm svg{overflow:hidden;-webkit-mask:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent),linear-gradient(transparent,#000 10%,#000 90%,transparent);-webkit-mask-composite:source-in;mask:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent),linear-gradient(transparent,#000 10%,#000 90%,transparent);mask-composite:intersect}
.lh-tip{position:absolute;z-index:3;width:max-content;max-width:min(290px,100%);padding:10px 16px;border-radius:14px;background:#120F7E;color:#DDE6FF;font-size:15px;line-height:1.55;box-shadow:0 10px 30px rgba(10,8,80,.34);pointer-events:none}.lh-tip b{display:block;color:#fff}.lh-tip small{display:block;font-size:14px;font-weight:600;color:#9FDCFF}
@media(prefers-reduced-motion:no-preference){.lh-in circle{animation:lhpop .5s both;animation-delay:calc(var(--o)*1.1s)}}@keyframes lhpop{from{opacity:0;transform:translateY(-14px)}}
```

## البرنامج

```js
const LHB=[134,70,786,950];
/* يُبنى مرة، ويُعاد بناؤه إن تغيّرت بيانات الجمعيات */
function lhBuild(){const key=JSON.stringify(['gov','grp','sup'].map(k=>cnt(assoc,k)));if(lhM&&lhM.key==key)return;
 const G=GEO.govs.map(g=>({n:g.ar,d:g.d,b:GEO.ico.b[g.ar],A:assoc.filter(a=>a.gov==g.ar)})),F=lhUniq('grp'),U=lhUniq('sup'),sm=innerWidth<760,z=sm?[3500,94,52]:[7000,158,70];lhSlots(G);
 $('#lhDm').innerHTML=`<svg viewBox="${LHB.join(' ')}" role="img" aria-label="خريطة منطقة عسير، وكل نقطة فيها جمعية في محافظتها. البحث والقوائم المجاورة تعطي الأعداد والأسماء نفسها"><defs><clipPath id="lhCp"><path d="${GEO.outline}"/></clipPath></defs><g><path class="lh-dp" d="${GEO.outline}" transform="translate(0 13)"/><g clip-path="url(#lhCp)">${lhRel()}</g>${G.map((g,i)=>`<path data-i="${i}" d="${g.d}"/>`).join('')}${G.map((g,i)=>g.S.map(s=>`<circle data-i="${i}" cx="${s[0]}" cy="${s[1]}" r="4" style="--o:${((s[1]-66)/960).toFixed(2)}"/>`).join('')).join('')}${G.map(()=>'<text></text>').join('')}</g></svg><p>كل نقطة جمعية، مجمّعة في محافظتها على تضاريس المنطقة.</p>`;
 $('#lhFl').innerHTML=F.map(f=>`<button type="button" data-lf="${esc(f)}">${I(grpIcon(f))}<span>${esc(f)}</span><b></b></button>`).join('');
 $('#lhGv').innerHTML='<option value="">كل المحافظات</option>'+ALLG.slice().sort((a,b)=>assoc.filter(x=>x.gov==b).length-assoc.filter(x=>x.gov==a).length).map(g=>`<option value="${esc(g)}">${esc(g)}</option>`).join('');
 $('#lhSh').textContent=`${U.length} ${lhOf(U.length,'جهة','جهتان','جهات')} تشرف على جمعيات المنطقة`;
 $('#lhWall').innerHTML=U.map(k=>{const u=supSrc(k);return `<button type="button" data-ls="${esc(k)}">${!u?`<span class="lh-lx">${I(supIcon(k))}</span>`:SUPWHITE[k]?`<span class="lh-lx"><i style="--u:url(&quot;${u}&quot;)"></i></span>`:`<span class="lh-lx"><img src="${u}" alt="" loading="lazy" decoding="async" data-a="${z[0]}" data-w="${z[1]}" data-h="${z[2]}" onload="lhFit(this)" onerror="this.remove()"></span>`}<span><b>${assoc.filter(a=>a.sup==k).length}</b>${esc(lhSn(k))}</span></button>`}).join('');
 const E=[...$$('#lhDm circle')];lhM={key,G,F,U,E,P:[...$$('#lhDm path[data-i]')],T:[...$$('#lhDm text')],z:$('#lhDm svg>g')};G.forEach((g,i)=>g.E=E.filter(e=>e.dataset.i==i));lhLights(G);
 if(!lhStill()){const m=$('#lhDm');m.classList.add('lh-in');setTimeout(()=>m.classList.remove('lh-in'),1900)}}
/* اقتراحات البحث تحت الخانة: أسماء، ثم كل النتائج في الدليل */
function lhSug(Q,near){const o=$('#lhSg');if(!Q){o.hidden=true;o.innerHTML='';$('#lhSl').textContent='';return}const n=Q.length;$('#lhSl').textContent=n?jam(n):'لا توجد نتائج';
 o.innerHTML=!n?'<p>لا توجد جمعية بهذا الوصف في الدليل. جرّب كلمة أقصر.</p><a href="#/directory">تصفّح الدليل كاملًا</a><a href="#/contact">اسأل المجلس</a>':(near?'<p>لم نجد المطابق تمامًا، وهذه الأقرب:</p>':'')+Q.slice(0,innerHeight<760?4:5).map(a=>`<a href="#/association/${encodeURIComponent(a.lic)}"><b>${esc(a.n)}</b><span>${esc(a.gov)}</span></a>`).join('')+(n>1?`<a class="al" href="#/directory" data-la>كل النتائج (${n}) ${lhAr()}</a>`:'')}
function lhSet(o){Object.assign(LH,o);lhDraw()}
function lhDraw(){if(!EDITION||!lhOn||!$('#lhDm').getClientRects().length)return;lhBuild();const {G,F,E,P,T,z:Z}=lhM,{f,s,g,q}=LH,Q=lhHit(q),QS=Q&&new Set(Q),near=Q&&Q.near;
 const inF=a=>f==null||a.grp==f,inG=a=>(g==null||a.gov==g)&&(s==null||a.sup==s),L=(Q||assoc).filter(a=>inF(a)&&inG(a)),S=new Set(L),any=!!Q||f!=null||s!=null,on=any||g!=null,gi=G.findIndex(x=>x.n==g),X=G[gi],B=LHB,n=L.length;
 lhSug(Q,near);lhGlow(G,QS);$('#lhDm').classList.toggle('lh-zm',!!X);lhTip();
 const z=X?Math.min(3.1,.95*Math.min(B[2]/X.b[2],B[3]/X.b[3]),.62*B[2]/Math.max(1,X.c[2]-X.c[0])):1;
 Z.style.transform=X?`translate(${(B[0]+B[2]/2-z*(X.c[0]+X.c[2])/2).toFixed(1)}px,${(B[1]+B[3]/2-z*(X.c[1]+X.c[3])/2).toFixed(1)}px) scale(${z.toFixed(3)})`:'';
 const C={};L.forEach(a=>C[a.gov]=(C[a.gov]||0)+1);
 G.forEach((x,i)=>{P[i].setAttribute('class',i==gi?'on':X?'dim':'');x.O=[...x.A.filter(a=>S.has(a)),...x.A.filter(a=>!S.has(a))];x.E.forEach((e,k)=>{const o=S.has(x.O[k]);e.setAttribute('class',o?any?'hot':'':'off');e.style.r=(o&&any?4.9:4.1)*(X?.8:1)+'px'})});
 lhLabels(C,any,gi,z);
 $$('#lhFl [data-lf]').forEach(b=>{const v=b.dataset.lf,c=(Q||assoc).filter(a=>a.grp==v&&inG(a)).length;b.setAttribute('aria-pressed',f==v);b.lastChild.textContent=c;b.disabled=!c&&f!=v;b.classList.toggle('z0',!c)});
 $$('#lhWall [data-ls]').forEach(b=>b.setAttribute('aria-pressed',s==b.dataset.ls));
 const wh=[Q?(near?'الأقرب إلى ':'')+'«'+q.trim()+'»':'',f||'',s?'تشرف عليها '+s:''].filter(Boolean).join('، ');
 /* التوزيع: الاختيار بمجال أو جهة يُوزَّع على المحافظات، واختيار محافظة يُوزَّع على المجالات؛ وعند البحث أو قلة العدد أو تساوي الأعلى تظهر الأسماء */
 const by=f!=null||((Q||s!=null)&&!X)?(X?null:'gov'):'grp',M=on&&n>3&&by?cnt(L,by).slice(0,3):[],tie=M.length>1&&M[0][1]==M[M.length-1][1],R=$('#lhR1');
 R.classList.toggle('all',!on);R.querySelector('b').textContent=n;R.querySelector('span').innerHTML=lhOf(n)+(g?' في '+esc(g):' في منطقة عسير')+(wh?'<br>'+esc(wh):'');R.querySelector('[data-lc]').hidden=!on;
 $('#lhBd').innerHTML=!n?`<p>لا توجد جمعية بهذا الوصف في الدليل. غيّر الكلمة أو المحافظة.</p><p><a href="#/directory">تصفّح الدليل كاملًا</a><a href="#/contact">اسأل المجلس</a></p>`
  :!on?''
  :Q||!M.length||tie?`<ul>${L.slice(0,3).map(a=>`<li><a href="#/association/${encodeURIComponent(a.lic)}"><b>${esc(a.n)}</b><span>${esc(g?a.s2||a.s1||a.grp:a.gov)}</span></a></li>`).join('')}</ul>`
  :`<dl>${M.map(([k,c])=>`<div><dt>${esc(k)}</dt><dd><i style="width:${Math.round(c/M[0][1]*100)}%"></i><b>${c}</b></dd></div>`).join('')}</dl>`;
 const o=$('.lh-ac [data-lo]');o.hidden=!n;o.textContent=!on?'افتح الدليل':n>3?`اعرض الـ${n} في الدليل`:'اعرضها في الدليل';$('#lhGv').value=g||''}
/* أسماء المحافظات بجوار كتلها: لا يغطي اسم نقطة ولا اسمًا آخر، وكل اسم أقرب إلى كتلته من غيرها، وما لا يجد مكانًا يبقى في القائمة */
function lhLabels(C,any,gi,z){const {G,T}=lhM,m=$('#lhDm svg').getScreenCTM(),sc=m&&m.a||1,sm=innerWidth<900,fs=Math.max((sm?14:14.5)/sc,17),R=4.5,done=[],hit=(a,b)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3];
 T.forEach((e,i)=>{const n=any||gi>-1?C[G[i].n]||0:G[i].A.length;e.setAttribute('class',i==gi?'on':'');e.innerHTML=`${esc(G[i].n)} <tspan>${n}</tspan>`;e.style.fontSize=(gi>-1?20/sc/z:fs).toFixed(2)+'px';e.style.strokeWidth=(fs/5/z).toFixed(2);e.style.opacity=0});
 if(gi>-1){const b=G[gi].c,e=T[gi];e.setAttribute('x',(b[0]+b[2])/2);e.setAttribute('y',b[1]-14/z);e.style.opacity=1;return}
 const dots=G.flatMap(g=>g.S.map(p=>[p[0]-R,p[1]-R,p[0]+R,p[1]+R])),bd=(q,p)=>Math.hypot(Math.max(q[0]-p[0],0,p[0]-q[2]),Math.max(q[1]-p[1],0,p[1]-q[3]));
 G.map((g,i)=>i).sort((a,b)=>G[b].A.length-G[a].A.length).forEach(i=>{const v=any?C[G[i].n]||0:G[i].A.length;if(!v)return;const e=T[i],b=G[i].c,mx=(b[0]+b[2])/2,my=(b[1]+b[3])/2;
  for(const two of [0,1]){if(two)e.innerHTML=`<tspan class="lh-ta">${esc(G[i].n)}</tspan><tspan>${v}</tspan>`;const w=(two?e.firstChild:e).getComputedTextLength(),h=two?fs*2.1:fs;
   const O=[0,10,20].flatMap(o=>[[mx,b[1]-8-o],[mx,b[3]+h+1+o],[b[2]+w/2+9+o,my+h*.35],[b[0]-w/2-9-o,my+h*.35],[b[0]+w*.35,b[1]-8-o],[b[2]-w*.35,b[1]-8-o],[b[0]+w*.35,b[3]+h+1+o],[b[2]-w*.35,b[3]+h+1+o],[b[2]+w/2+4+o,b[1]],[b[0]-w/2-4-o,b[1]],[b[2]+w/2+4+o,b[3]+h*.5],[b[0]-w/2-4-o,b[3]+h*.5],[b[2]-w*.5,b[3]+h+1+o],[b[0]+w*.5,b[3]+h+1+o],[b[2]-w*.5,b[1]-8-o],[b[0]+w*.5,b[1]-8-o]]);
   for(const [x,y] of O){const q=[x-w/2-2,y-h*.82,x+w/2+2,y+fs*.22];if(q[0]<LHB[0]-30||q[2]>LHB[0]+LHB[2]+30||done.some(d=>hit(q,d))||dots.some(d=>hit(q,d)))continue;
    const near=G.map(g=>Math.min(...g.S.map(p=>bd(q,p))));if(near.some((d,k)=>k!=i&&d<near[i]+3))continue;
    const A=two?[...e.children]:[e];A.forEach(t=>t.setAttribute('x',x));if(two)A[0].setAttribute('y',y-fs*1.1);A.at(-1).setAttribute('y',y);e.style.opacity=1;done.push(q);return}}})}
/* اسم الجمعية عند المرور على نقطتها بعد اختيار المحافظة */
const lhDot=c=>{const g=lhM.G[c.dataset.i];return g.O[g.E.indexOf(c)]};let lhTc=null;
function lhTip(c){const m=$('#lhDm'),o=m.querySelector('.lh-tip');o&&o.remove();lhTc=c||null;if(!c)return;const a=lhDot(c),r=c.getBoundingClientRect(),b=m.getBoundingClientRect();
 m.insertAdjacentHTML('beforeend',`<div class="lh-tip"><b>${esc(a.n)}</b>${esc(a.s2||a.s1||a.grp)}${matchMedia('(hover:none)').matches?'<small>اضغط مرة أخرى لفتح صفحتها</small>':''}</div>`);const t=m.lastChild;
 t.style.left=Math.max(0,Math.min(b.width-t.offsetWidth,r.x+r.width/2-b.x-t.offsetWidth/2))+'px';t.style.top=(r.y-b.y-t.offsetHeight-12<0?r.bottom-b.y+12:r.y-b.y-t.offsetHeight-12)+'px'}
if(EDITION){const H=$('#lhome'),none=()=>({f:null,s:null,g:null,q:''}),clear=o=>{$('#lhQ').value='';lhSet({...none(),...o})},to=(e,gap)=>scrollTo({top:e.getBoundingClientRect().top+scrollY-gap,behavior:lhStill()?'auto':'smooth'});let touch=0;
 H.addEventListener('pointerdown',e=>{touch=e.pointerType!='mouse'});
 H.addEventListener('click',e=>{const q=s=>e.target.closest(s);let b;
  if(b=q('#lhDm circle')){if(touch&&lhTc!=b){lhTip(b);return}go('association/'+encodeURIComponent(lhDot(b).lic))}
  else if(b=q('#lhDm path[data-i]')){const n=lhM.G[b.dataset.i].n;lhSet({g:LH.g==n?null:n})}
  else if(b=q('[data-lf]'))lhSet({f:LH.f==b.dataset.lf?null:b.dataset.lf});
  else if(b=q('[data-lq]')){$('#lhQ').value=b.dataset.lq;lhSet({...none(),q:b.dataset.lq});lhOpen()}
  else if(b=q('[data-hg]')){lhSet({...none(),g:GEO.govs[b.dataset.hg].ar});lhOpen()}
  else if(q('[data-la]')){e.preventDefault();lhSet({...none(),q:LH.q});lhOpen()}
  else if(b=q('[data-ls]')){clear({s:LH.s==b.dataset.ls?null:b.dataset.ls});if(LH.s){const R=$('#lhR1');to(innerWidth<900?R:$('#lhMap'),innerWidth<900?90:20);R.focus({preventScroll:true})}}
  else if(q('[data-lc]')){clear();$('#lhR1').focus({preventScroll:true})}
  else if(q('[data-lo]'))lhOpen();
  else if(b=q('[data-lp]')){const p=$('#lhPl').classList.toggle('lh-ps');b.setAttribute('aria-pressed',p);b.textContent=p?'تشغيل الحركة':'إيقاف الحركة'}});
 $('#lhDm').addEventListener('pointerover',e=>{if(e.pointerType=='mouse')lhTip(e.target.closest('.lh-zm circle:not(.off)'))});$('#lhDm').addEventListener('pointerleave',e=>{if(e.pointerType=='mouse')lhTip()});
 $('#lhGv').onchange=e=>{lhSet({g:e.target.value||null});const R=$('#lhR1');if(R.getBoundingClientRect().top<76)to(R,90)};
```
