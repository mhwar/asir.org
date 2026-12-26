// من ضغط محافظة في أول الرئيسية إلى ما بعدها (EDITION=launch): الرابط، العنوان، التحديث، الرجوع، القائمة، والتصفية
// التشغيل: PUB = زائر (launch)
const { chromium } = require('playwright');
const PUB = process.env.PUB || process.env.BASE, ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(), errs = [];
  await Promise.all([[1440, 900], [390, 844]].map(async ([w, h]) => {
    const M = w < 700, c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: M, isMobile: M }), p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', (e) => errs.push(w + ' ' + e.message));
    const st = () => p.evaluate(() => ({ q: decodeURIComponent(location.pathname + location.search + location.hash), n: parseInt((document.querySelector('#altInfo b') || {}).textContent) || 0, h1: document.querySelector('#dHd h1').textContent, t: document.title, y: Math.round(scrollY), pg: curPg }));
    const home = async () => { await p.goto('about:blank'); await p.goto(PUB + '/'); await p.waitForSelector('#lhMd .lh-bm'); await p.waitForTimeout(1300); };
    const tap = async (n) => { const L = p.locator('#lhMd .lh-bm').filter({ hasText: n }).first(); await L.scrollIntoViewIfNeeded(); const r = await L.locator('rect').boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2; await (M ? p.touchscreen.tap(x, y) : p.mouse.click(x, y)); await p.waitForFunction(() => curPg === 'directory'); await p.waitForTimeout(60); };
    await home();
    const G = await p.evaluate(() => [...document.querySelectorAll('#lhMd .lh-bm')].map((e) => [e.querySelector('.na').textContent.trim(), +e.querySelector('.nu').textContent])), bad = [];
    for (const [n, k] of G) { await tap(n); const s = await st(); if (s.n !== k || s.h1 !== 'جمعيات ' + n || s.q !== '/directory?gov=' + n.replace(/ /g, '+')) bad.push(n + ' ' + JSON.stringify(s)); await p.goBack(); await p.waitForFunction(() => curPg === 'home'); }
    ok(G.length === 19 && !bad.length, w + ' كل محافظة تفتح جمعياتها بعددها ورابطها وعنوانها ' + bad.join(' '));
    // داخل حدود المحافظة خارج بطاقات الأسماء
    const miss = await p.evaluate(() => { scrollTo(0, 0); const R = []; document.querySelectorAll('#lhMd .lh-hp').forEach((e) => { let n = 0, k = 0; const B = e.getBBox(), m = e.getScreenCTM(); for (let i = 1; i < 12; i++) for (let j = 1; j < 12; j++) { const q = new DOMPoint(B.x + B.width * i / 12, B.y + B.height * j / 12); if (!e.isPointInFill(q)) continue; const s = q.matrixTransform(m), t = document.elementFromPoint(s.x, s.y); if (!t || !t.closest('#lhMd') || t.closest('.lh-bm')) continue; n++; if (t.dataset.hg !== e.dataset.hg && !(t.isPointInFill && t.isPointInFill(q))) k++; /* نقطة داخل محافظتين معًا: خط حدود متداخل */ } if (k > n * 0.12) R.push(GEO.govs[e.dataset.hg].ar + ' ' + k + '/' + n); }); return R; });
    ok(!miss.length, w + ' الضغط داخل حدود المحافظة يفتحها هي (عدا خط الحدود) ' + [...new Set(miss)].join());
    if (M) { const y = await p.evaluate(() => { const r = document.querySelector('#lhMd').getBoundingClientRect(); return r.top + 60; }), cd = await c.newCDPSession(p); await cd.send('Input.synthesizeScrollGesture', { x: 200, y: Math.min(y, 780), yDistance: -260, gestureSourceType: 'touch' }); ok((await st()).pg === 'home', w + ' التمرير فوق الخريطة لا يفتح محافظة'); }

    // الضغط لا يومض بالقائمة كاملة
    await home(); await p.evaluate(() => { window.__s = new Set(); const f = () => { if (curPg === 'directory') __s.add(document.querySelector('#altInfo b').textContent); requestAnimationFrame(f); }; f(); }); await tap('بيشة'); await p.waitForTimeout(500);
    const nB = G.find((g) => g[0] === 'بيشة')[1]; ok(await p.evaluate((n) => __s.size === 1 && __s.has(String(n)), nB), w + ' لا تظهر القائمة الكاملة قبل التصفية');
    ok(/جمعيات بيشة/.test((await st()).t) && /مقرها في بيشة/.test(await p.textContent('#dHd p')) && /دليل الجمعيات\s*\/\s*بيشة/.test(await p.textContent('#dHd .crumb')), w + ' اسم المحافظة في العنوان والمسار ولسان المتصفح');
    ok(await p.evaluate(() => ![...document.querySelectorAll('.dr-g')].some((e) => e.checkVisibility()) && document.documentElement.scrollWidth <= innerWidth), w + ' لا يتكرر اسمها في كل صف، ولا تمرير أفقي');
    if (M) ok(!(await p.textContent('#dfN')).trim() && await p.inputValue('#dGov') === 'بيشة', w + ' قائمة المحافظة تعرض الاختيار، و«خيارات أكثر» بلا عدد');
    // الشكوى الأصلية: الدليل يفتح ولا تظهر جمعية واحدة على الشاشة
    const seen = () => p.evaluate(() => [...document.querySelectorAll('.dr')].filter((e) => { const r = e.getBoundingClientRect(); return r.top >= 70 && r.bottom <= innerHeight; }).length);
    for (const [vw, vh, min] of M ? [[390, 664, 3], [360, 560, 2]] : [[1366, 650, 2], [1440, 900, 5], [1024, 700, 3]]) { await p.setViewportSize({ width: vw, height: vh }); await p.waitForTimeout(250); const k = await seen(); ok(k >= min, `${vw}×${vh} تظهر ${k} جمعيات من أول شاشة`); }
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(250);
    if (M) { ok(!await p.isVisible('#q2') && await p.evaluate(() => [...document.querySelectorAll('#dQ select,#dMore')].every((e) => e.getBoundingClientRect().height >= 44)), w + ' البحث خلف زر واحد'); await p.click('#dMore'); ok(await p.isVisible('#q2') && await p.isVisible('#dfOpen') && await p.evaluate(() => document.activeElement.id === 'q2'), w + ' والزر يظهر البحث وبقية الخيارات'); await p.fill('#q2', 'تحفيظ'); await p.waitForTimeout(350); ok((await st()).n < 75 && await p.isVisible('#q2'), w + ' والبحث داخل المحافظة يعمل'); await p.fill('#q2', ''); await p.waitForTimeout(350); }
    if (process.env.AXE) { await p.addScriptTag({ path: process.env.AXE }); const v = await p.evaluate(async () => (await axe.run('[data-page=directory]', { runOnly: ['wcag2a', 'wcag2aa'] })).violations.map((x) => x.id + ' ' + x.nodes[0].html.slice(0, 90))); ok(!v.length, w + ' إتاحة الوصول ' + v.join(' | ')); }
    if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/gv-${w}.png` });

    // جمعية ثم رجوع، ثم تحديث
    await p.evaluate(() => scrollTo(0, 1200)); await p.waitForTimeout(150); const y0 = (await st()).y; await p.evaluate(() => [...document.querySelectorAll('.dr')].find((e) => e.getBoundingClientRect().top > 250).click()); await p.waitForFunction(() => curPg === 'assoc'); await p.waitForTimeout(300);
    ok(decodeURIComponent(await p.getAttribute('.la-cr a:last-child', 'href')) === '#/directory?gov=بيشة', w + ' مسار صفحة الجمعية يعود إلى محافظتها'); await p.goBack(); await p.waitForTimeout(500); let s = await st(); ok(s.n === nB && Math.abs(s.y - y0) < 5, w + ' الرجوع إلى المكان نفسه في القائمة');
    await p.reload(); await p.waitForSelector('.dr'); s = await st(); ok(s.n === nB && s.h1 === 'جمعيات بيشة', w + ' التحديث يبقي المحافظة');
    // التصفية تتبع الرابط
    await p.evaluate(() => dfToggle('grp', 'الصحة')); await p.waitForTimeout(400); s = await st(); ok(s.q === '/directory?gov=بيشة&grp=الصحة' && s.n > 0 && s.n < nB, w + ' إضافة مجال تُكتب في الرابط ' + s.n); ok(await p.isVisible('#dChips .clr'), w + ' محافظة ومجال معًا: «مسح الكل» ظاهر');
    const u = await p.evaluate(() => location.href), q2 = await c.newPage(); await q2.goto(u); await q2.waitForSelector('.dr'); ok(parseInt(await q2.textContent('#altInfo b')) === s.n || s.n < 3, w + ' الرابط المشارَك يفتح الاختيار نفسه'); await q2.close();
    // «دليل الجمعيات» من القائمة يعرض الكل
    await p.evaluate(() => document.querySelector('#nav a[href="#/directory"], #nav a[data-r=directory]').click()); await p.waitForTimeout(400); s = await st(); const N = await p.evaluate(() => assoc.length); ok(s.n === N && s.q === '/directory' && /^دليل الجمعيات/.test(s.h1), w + ' «دليل الجمعيات» من القائمة يعرض الكل'); await p.goBack(); await p.waitForTimeout(400); ok((await st()).q === '/directory?gov=بيشة&grp=الصحة', w + ' والرجوع يعيد الاختيار');
    // بحث فيه رموز، ورابط فيه محافظة لا وجود لها
    if (M) await p.click('#dMore'); await p.fill('#q2', 'أ&ب=100%'); await p.waitForTimeout(400); await p.reload(); await p.waitForTimeout(900); ok(await p.inputValue('#q2') === 'أ&ب=100%', w + ' رموز البحث تبقى سليمة بعد التحديث');
    await p.goto('about:blank'); await p.goto(PUB + '/#/directory?gov=<b>كذا</b>'); await p.waitForSelector('.dr-0'); ok(/^دليل/.test((await st()).h1), w + ' محافظة غير موجودة: رسالة واضحة'); await p.click('#dr0'); await p.waitForTimeout(400); s = await st(); ok(s.n === N && s.q === '/directory', w + ' ومسحها يعرض الكل');
    await p.goto('about:blank'); await p.goto(PUB + '/directory'); await p.waitForSelector('.dr'); await p.waitForTimeout(400); s = await st(); ok(s.n === N && s.q === '/directory', w + ' العنوان النظيف كما هو');
    // المجال من الرئيسية بالطريقة نفسها
    await home(); await p.evaluate(() => document.querySelector('[data-lf]').click()); await p.waitForTimeout(300); s = await st(); ok(/^جمعيات مجال /.test(s.h1) && /grp=/.test(s.q), w + ' المجال من الرئيسية له عنوانه ورابطه'); await c.close();
  }));
  // من دخل بحساب الفريق يحمّل كود اللوحة كله مع الموقع، وكانت القائمة عنده فارغة
  if (process.env.BASE && process.env.BASE !== PUB) for (const w of [390, 1366]) { const p = await (await b.newContext({ viewport: { width: w, height: 660 } })).newPage(); p.on('pageerror', (e) => errs.push('فريق ' + e.message)); await p.goto(process.env.BASE + '/'); await p.waitForSelector('#lhMd .lh-bm'); await p.waitForTimeout(1500); const team = await p.evaluate(() => !!SESSION); await p.locator('#lhMd .lh-bm').filter({ hasText: 'بيشة' }).first().locator('rect').click(); await p.waitForTimeout(700);
    const r = await p.evaluate(() => [parseInt((document.querySelector('#altInfo b') || {}).textContent) || 0, assoc.filter((a) => a.gov === 'بيشة').length, [...document.querySelectorAll('.dr')].filter((e) => e.getBoundingClientRect().bottom <= innerHeight).length]); ok(team && r[0] === r[1] && r[2] >= 2, w + ' حساب الفريق: الجمعيات ظاهرة بعد الضغط ' + r); }
  ok(!errs.length, 'بلا أخطاء ' + errs.join(' | ')); await b.close();
})().catch((e) => { console.error('FAIL ' + e.message); process.exit(1); });
