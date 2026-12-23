// الصفحة الرئيسية لنسخة الإطلاق: البحث والخريطة والمجالات والجهات المشرفة تعمل معاً، والبحث، والرسائل تصل فعلاً إلى الصندوق
// التشغيل: BASE = فريق (launch)، PUB = زائر (launch + SITE_MODE=public)
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8787', PUB = process.env.PUB || 'http://127.0.0.1:8789';
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async (o) => { const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, ...o })).newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(PUB + '/'); await p.waitForTimeout(900); return p; };
  const p = await open(), t = (s) => p.locator(s).first().innerText(), n = async (s) => parseInt((await t(s)).replace(/\D/g, ''));
  const total = await p.evaluate(() => assoc.length);
  const N = () => n('#lhR1 b'), hot = () => p.locator('#lhDm circle:not(.off)').count(), clear = () => p.click('#lhR1 [data-lc]');
  ok(await N() == total && await p.locator('#lhDm circle').count() == total, 'المجموع والنقاط من البيانات الحية ' + total);
  // مجسم الترحيب: عدد كل محافظة داخل حدودها، والعنوان من البيانات، والبحث يضيء المحافظات التي فيها نتائج
  const nums = () => p.evaluate(() => [...document.querySelectorAll('#lhMd .lh-bm')].map((e) => { const r = e.querySelector('.nu').getBoundingClientRect(); return { g: GEO.govs[e.dataset.hg].ar, n: +e.querySelector('.nu').textContent, in: r.x >= 0 && r.right <= innerWidth, lit: !!document.querySelector(`#lhMd .lh-hp.lit[data-hg="${e.dataset.hg}"]`) }; }));
  const B0 = await nums(), sum = (L) => L.reduce((a, b) => a + b.n, 0), real = await p.evaluate(() => Object.fromEntries(GEO.govs.map((g) => [g.ar, assoc.filter((a) => a.gov == g.ar).length])));
  ok(sum(B0) == total && B0.every((b) => b.n == real[b.g] && b.in && !b.lit), 'مجسم الترحيب: كل محافظة بعددها داخل الشاشة ' + sum(B0));
  ok((await p.textContent('.lh-a h1')).startsWith(total + ' '), 'العنوان من عدد الجمعيات');
  ok(await p.evaluate(() => document.querySelectorAll('#lhMd .lh-hp').length == GEO.govs.length), 'حدود كل المحافظات على المجسم');
  await p.fill('#lhQ', 'أيتام'); const B1 = await nums(), want = await p.evaluate(() => lhHit('أيتام').length); ok(sum(B1) == want && want > 0 && B1.every((b) => b.lit == b.n > 0), 'البحث يضيء المحافظات التي فيها نتائج ' + want);
  await p.fill('#lhQ', ''); const B2 = await nums(); ok(sum(B2) == total && B2.every((b) => !b.lit), 'مسح البحث يعيد كل الأعداد');
  { const q = await p.context().newPage(); await q.goto(p.url()); await q.waitForSelector('#lhMd .lh-bm'); await q.waitForTimeout(2600); const i = await q.evaluate(() => GEO.govs.findIndex((g) => g.ar == 'تثليث')); await q.locator(`#lhMd .lh-gw[data-hg="${i}"]`).click({ force: true }); await q.waitForTimeout(900); ok(await q.evaluate(() => curPg == 'directory' && FL.gov.join() == 'تثليث'), 'اختيار محافظة من المجسم يفتح جمعياتها'); await q.close(); }
  // كل محافظة لها ترخيص تظهر في القائمة، وأعداد الأسماء على الخريطة من الدليل
  ok(await p.locator('#lhGv option').count() == await p.evaluate(() => ALLG.length) + 1, 'كل المحافظات في القائمة');
  // لا نقطة تحت اسم، ولا اسم فوق اسم، وما غاب اسمه لا يتجاوز محافظتين
  const lay = () => p.evaluate(() => { const T = [...document.querySelectorAll('#lhDm text')].filter((e) => e.style.opacity == 1).map((e) => e.getBoundingClientRect()), C = [...document.querySelectorAll('#lhDm circle')].map((e) => e.getBoundingClientRect()), hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top + 4 < b.bottom && b.top + 4 < a.bottom - 4; return { names: T.length, over: T.filter((a, i) => T.some((b, j) => j > i && hit(a, b))).length, dots: C.filter((c) => T.some((x) => { const X = c.x + c.width / 2, Y = c.y + c.height / 2; return X > x.left && X < x.right && Y > x.top + 5 && Y < x.bottom - 5; })).length }; });
  const l0 = await lay(); ok(l0.names >= 17 && !l0.over && !l0.dots, 'أسماء المحافظات واضحة ' + JSON.stringify(l0));
  // مجال ثم محافظة: العدد والنقاط والزر متفقة
  await p.click('#lhFl [data-lf] >> nth=1'); const f = await p.evaluate(() => LH.f), c1 = await N(); ok(c1 == await p.evaluate((g) => assoc.filter((a) => a.grp == g).length, f) && await hot() == c1, 'تصفية بالمجال: ' + f + ' ' + c1);
  await p.evaluate(() => document.querySelector('#lhDm path[data-i="6"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); const g = await p.evaluate(() => LH.g), c2 = await N();
  ok(!!g && c2 == await p.evaluate(([g, f]) => assoc.filter((a) => a.gov == g && a.grp == f).length, [g, f]) && await p.inputValue('#lhGv') == g, 'المحافظة من الخريطة مع المجال: ' + g + ' ' + c2);
  await p.click('.lh-ac [data-lo]'); await p.waitForTimeout(500); ok(await p.evaluate(() => altRows().length) == c2, 'الدليل يفتح بالاختيار نفسه: ' + c2);
  await p.goBack(); await p.waitForTimeout(500); ok(await N() == c2, 'الرجوع يبقي الاختيار'); await clear(); ok(await N() == total && await p.evaluate(() => document.activeElement.id) == 'lhR1', 'مسح يعيد الكل ويبقي التركيز');
  // القائمة تبقي التركيز، والنقطة تعرض اسم جمعيتها وتفتح صفحتها
  await p.focus('#lhGv'); await p.selectOption('#lhGv', g); ok(await p.evaluate(() => document.activeElement.id) == 'lhGv', 'اختيار المحافظة من القائمة يبقي التركيز'); await p.waitForTimeout(900);
  const d = p.locator('#lhDm circle:not(.off)').first(); await d.hover(); const nm = await t('.lh-tip b'); await d.click(); await p.waitForTimeout(500); ok(nm.length > 3 && (await t('.page.on h1')).includes(nm.split(' ').pop()), 'النقطة تفتح صفحة ' + nm);
  // جدار الشعارات: كل الجهات، وشعار لكل جهة، والاختيار يضيء جمعياتها
  await p.goto(PUB + '/?q=3'); await p.waitForTimeout(700); const S = await p.evaluate(() => [...new Set(assoc.map((a) => a.sup).filter(Boolean))]); ok(await p.locator('#lhWall button').count() == S.length && await p.locator('#lhWall .lh-lx :is(img,i)').count() == S.length, 'جدار الجهات المشرفة ' + S.length);
  await p.click('#lhWall button >> nth=2'); const s = await p.evaluate(() => LH.s), c3 = await N(); ok(c3 == await p.evaluate((s) => assoc.filter((a) => a.sup == s).length, s) && await hot() == c3, 'اختيار جهة: ' + s + ' ' + c3);
  // الشركاء: كل المعلنين في ثلاثة أسطر، والزر يوقف الحركة
  const P = await p.evaluate(() => ({ rows: document.querySelectorAll('.lh-ro').length, n: document.querySelectorAll('.lh-ro ul:first-child li').length, all: new Set(PARTNERS.filter((x) => x.show).map((x) => normO(ptShort(x.n)))).size, dir: [...document.querySelectorAll('.lh-ro')].map((e) => getComputedStyle(e).animationDirection).join() }));
  ok(P.rows == 3 && P.n == P.all && P.dir == 'normal,reverse,normal', 'الشركاء ' + JSON.stringify(P)); await p.click('[data-lp]'); ok(await p.evaluate(() => getComputedStyle(document.querySelector('.lh-ro')).animationPlayState) == 'paused', 'زر إيقاف الحركة');
  // البحث: بالاسم المختصر وبرقم الترخيص، ولوحة المفاتيح
  await p.goto(PUB + '/?q=1'); await p.waitForTimeout(700); const a = await p.evaluate(() => { const x = assoc.find((x) => x.sh && !norm(x.n).includes(norm(x.sh))) || assoc[5]; return { q: x.sh || x.n, lic: x.lic, n: x.n }; });
  await p.fill('#lhQ', a.q); ok((await p.locator('#lhSg a').allInnerTexts()).some((x) => x.includes(a.n)), 'البحث بالاسم المختصر: ' + a.q);
  await p.keyboard.press('ArrowDown'); ok(await p.evaluate(() => document.activeElement.matches('#lhSg a')), 'السهم ينقل إلى النتائج');
  await p.keyboard.press('Escape'); ok(!(await p.isVisible('#lhSg')) && await p.evaluate(() => document.activeElement.id) == 'lhQ', 'مفتاح الهروب يغلق الاقتراحات ويعيد التركيز');
  await p.fill('#lhQ', a.lic); await p.keyboard.press('Enter'); await p.waitForTimeout(500); ok(p.url().includes('association/' + a.lic), 'رقم الترخيص يفتح صفحة الجمعية');
  await p.goto(PUB + '/?q=5'); await p.waitForTimeout(700); await p.click('.lh-try [data-lq] >> nth=0'); await p.waitForTimeout(500); ok(await p.evaluate(() => altRows().length == lhHit('أيتام').length) && await p.inputValue('#q2') == 'أيتام', 'المثال الجاهز يفتح نتائجه في الدليل');
  // الصور: التضاريس تصل، ولون الخريطة يتبع المظهر
  await p.goto(PUB + '/?q=6'); await p.waitForTimeout(700); const R = () => p.getAttribute('#lhDm image', 'href'), r1 = await R(); await p.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await p.waitForTimeout(100); const r2 = await R(); const st = await Promise.all([r1, r2, '/art/model.webp', '/art/model-m.webp', '/art/sarawat.webp', '/art/sarawat-m.webp'].map((u) => fetch(PUB + u).then((x) => x.status))); ok(r1 == '/art/asir.webp' && r2 == '/art/asir-d.webp' && st.every((x) => x == 200), 'صور التضاريس ' + r1 + ' ' + r2 + ' ' + st);
  // الرأس: لا زر تحديث في أعلى الموقع، وزر البحث يصل إلى خانته
  await p.goto(PUB + '/?q=4'); await p.waitForTimeout(700); ok(!(await p.locator('header.top').innerText()).includes('تحديث') && !(await p.locator('header.top.solid').count()), 'رأس شفاف بلا زر تحديث'); await p.mouse.wheel(0, 600); await p.waitForTimeout(400); ok(await p.locator('header.top.solid').count() == 1, 'الرأس يثبت بخلفية عند التمرير');
  await p.click('.lh-sx'); await p.waitForTimeout(700); ok(await p.evaluate(() => document.activeElement.id) == 'lhQ', 'زر البحث يصل إلى الخانة');
  // لا تُذكر العضوية التلقائية، ولا ترتيب مكسور
  await p.goto(PUB + '/?q=2'); await p.waitForTimeout(700); ok(!(await p.evaluate(() => document.querySelector('.page.on').innerText)).includes('تلقائيا'), 'لا عبارة عضوية تلقائية');
  for (const [u, id] of [['services', 'lhServ']]) { await p.goto(PUB + '/?q=' + u + '#/' + u); await p.waitForTimeout(1500); const y = await p.evaluate((i) => document.getElementById(i).getBoundingClientRect().top, id); ok(Math.abs(y) < 160, 'رابط ' + u + ' يصل إلى قسمه ' + Math.round(y)); }
  // التواصل في الرئيسية شريط قصير يفتح صفحته، بلا نموذج متعدد المواضيع
  ok(await p.locator('#lhome textarea').count() == 0 && await p.locator('#lhCt .cline').count() >= 3 && await p.locator('#lhCt .lh-btn').getAttribute('href') == '#/contact', 'شريط التواصل في الرئيسية');
  const r = await fetch(BASE + '/api/public/contact', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: BASE }, body: JSON.stringify({ kind: 'assoc', name: 'زائر', phone: '0501234567', message: 'رسالة إلى جمعية', details: { aid: 169, assoc: 'جمعية' } }) }); ok(r.ok, 'رسالة إلى جمعية تُقبل ' + r.status);
  const L = (await (await fetch(BASE + '/api/messages')).json()); const M = L.data; ok(Array.isArray(M) && M.some((m) => m.kind == 'assoc'), 'تظهر في صندوق الوارد بنوعها');
  // الجوال: لا تمرير أفقي، وأهداف لمس كافية، ومن طلب إيقاف الحركة يرى الشركاء ثابتين
  for (const w of [320, 390, 768, 1024, 1100, 1280, 1920]) { const m = await open({ viewport: { width: w, height: 844 } }); const o = await m.evaluate(() => ({ ov: document.documentElement.scrollWidth - innerWidth, sm: [...document.querySelectorAll('#lhome :is(a,button)')].filter((e) => e.checkVisibility() && e.getBoundingClientRect().height < 43.5).length, tx: [...document.querySelectorAll('#lhome *')].filter((e) => e.checkVisibility() && [...e.childNodes].some((n) => n.nodeType == 3 && n.textContent.trim()) && !e.closest('svg') && !e.matches('.lh-sr') && parseFloat(getComputedStyle(e).fontSize) < 14).length })); ok(o.ov <= 0 && !o.sm && !o.tx, 'عرض ' + w + ' ' + JSON.stringify(o)); await m.context().close(); }
  const q = await open({ reducedMotion: 'reduce' }); ok(await q.evaluate(() => getComputedStyle(document.querySelector('.lh-ro')).animationName == 'none' && !document.querySelector('[data-lp]').checkVisibility() && document.documentElement.scrollWidth <= innerWidth), 'تقليل الحركة: الشركاء ثابتون');
  ok(!errs.length, 'بلا أخطاء في الصفحة ' + [...new Set(errs)].slice(0, 3)); await b.close();
})();
