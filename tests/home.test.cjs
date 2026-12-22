// الصفحة الرئيسية لنسخة الإطلاق: الخريطة والبطاقة والتصنيفات تتحرك معاً، والبحث، والرسائل تصل فعلاً إلى الصندوق
// التشغيل: BASE = فريق (launch)، PUB = زائر (launch + SITE_MODE=public)
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8787', PUB = process.env.PUB || 'http://127.0.0.1:8789';
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async (o) => { const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, ...o })).newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(PUB + '/'); await p.waitForTimeout(900); return p; };
  const p = await open(), t = (s) => p.locator(s).first().innerText(), n = async (s) => parseInt((await t(s)).replace(/\D/g, ''));
  const total = await p.evaluate(() => assoc.length);
  ok(await n('#lhCard .lh-top>b') == total, 'المجموع من البيانات الحية ' + total);
  // كل محافظة لها ترخيص تظهر في القائمة، ومجموع الأعداد يساوي الإجمالي
  await p.click('#lhCard [data-la]'); const rows = await p.$$eval('#lhCard .lh-row b', (B) => B.map((x) => +x.textContent));
  ok(rows.length == await p.evaluate(() => ALLG.length) && rows.reduce((a, c) => a + c, 0) == await p.evaluate(() => assoc.filter((a) => a.gov != 'غير محددة').length), 'كل المحافظات: ' + rows.length);
  // تصنيف ثم فرعي ثم محافظة: الأعداد الثلاثة متفقة
  await p.click('.lh-tile >> nth=2'); const g1 = await p.evaluate(() => LH.f), c1 = await n('#lhCard .lh-top>b'); ok(c1 == await p.evaluate((g) => assoc.filter((a) => a.grp == g).length, g1), 'تصفية بالتصنيف: ' + g1 + ' ' + c1);
  ok(await p.locator('.lh-tile[aria-pressed=true]').count() == 1 && await p.locator('#lhSub .lh-chs button').count() > 0, 'التصنيفات الفرعية تظهر');
  await p.click('#lhSub .lh-chs button >> nth=0'); const s1 = await p.evaluate(() => [LH.a, LH.b]); ok(s1.some(Boolean) && await p.locator('#lhSub [aria-pressed=true]').count() == 1, 'اختيار تصنيف فرعي ' + s1);
  await p.evaluate(() => document.querySelector('#lhMap .p[data-i="0"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); const g = await p.evaluate(() => LH.g);
  ok(!!g && (await t('#lhCard .lh-top strong')) == g && await p.locator('#lhMap g.v6').count() == 2, 'اختيار محافظة من الخريطة ' + g);
  await p.click('#lhCard [data-ls="1"]'); ok(await p.evaluate(() => LH.g) != g && await p.evaluate(() => document.activeElement.dataset.k) == 'nx', 'التالي ينقل المحافظة ويبقي التركيز');
  const want = await p.evaluate(() => lhBase().length); await p.click('#lhCard [data-lo]'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => altRows().length) == want, 'الدليل يفتح بالاختيار نفسه: ' + want);
  // البحث: بالاسم المختصر وبرقم الترخيص، ولوحة المفاتيح
  await p.goto(PUB + '/?q=1'); await p.waitForTimeout(700); const a = await p.evaluate(() => { const x = assoc.find((x) => x.sh && !norm(x.n).includes(norm(x.sh))) || assoc[5]; return { q: x.sh || x.n, lic: x.lic, n: x.n }; });
  await p.fill('#lhQ', a.q); ok((await p.locator('#lhHits a').allInnerTexts()).some((x) => x.includes(a.n)), 'البحث بالاسم المختصر: ' + a.q);
  await p.keyboard.press('ArrowDown'); ok(await p.evaluate(() => document.activeElement.matches('#lhHits a')), 'السهم ينقل إلى النتائج'); await p.keyboard.press('Escape'); ok(!(await p.locator('#lhHits').isVisible()), 'Esc يغلق النتائج');
  await p.fill('#lhQ', a.lic); await p.keyboard.press('Enter'); await p.waitForTimeout(500); ok(p.url().includes('association/' + a.lic), 'رقم الترخيص يفتح صفحة الجمعية');
  // لا تُذكر العضوية التلقائية، ولا ترتيب مكسور
  await p.goto(PUB + '/?q=2'); await p.waitForTimeout(700); ok(!(await p.evaluate(() => document.querySelector('.page.on').innerText)).includes('تلقائيا'), 'لا عبارة عضوية تلقائية');
  for (const [u, id] of [['services', 'lhServ'], ['contact', 'contact']]) { await p.goto(PUB + '/?q=' + u + '#/' + u); await p.waitForTimeout(1500); const y = await p.evaluate((i) => document.getElementById(i).getBoundingClientRect().top, id); ok(Math.abs(y) < 160, 'رابط ' + u + ' يصل إلى قسمه ' + Math.round(y)); }
  // نموذج التواصل: تحقق، ثم إرسال حقيقي يصل إلى صندوق الفريق بنوعه
  await p.click('#cfF .lh-btn'); ok(/الاسم/.test(await t('#cfF .cferr')), 'رسالة خطأ واضحة'); await p.fill('#cfF [name=name]', 'زائر تجريبي'); await p.fill('#cfF [name=reach]', '٠٥٠'); await p.fill('#cfF [name=message]', 'رسالة اختبار من النموذج'); await p.click('#cfF .lh-btn'); ok(/جوال/.test(await t('#cfF .cferr')), 'رقم ناقص مرفوض');
  await p.click('[data-cfk=update]'); ok(await p.inputValue('#cfF [name=name]') == 'زائر تجريبي', 'تغيير الموضوع يحفظ ما كُتب'); await p.fill('#cfF [name=reach]', '٠٥٠١٢٣٤٥٦٧');
  const [rq] = await Promise.all([p.waitForRequest('**/api/public/contact'), p.click('#cfF .lh-btn')]); const bd = rq.postDataJSON(); ok(bd.kind == 'update' && bd.phone == '0501234567' && !bd.email, 'الإرسال بنوعه وبأرقام لاتينية'); await p.waitForTimeout(700); ok(/وصلت رسالتك/.test(await t('#ctForm')), 'تأكيد الوصول');
  const r = await fetch(BASE + '/api/public/contact', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: BASE }, body: JSON.stringify({ kind: 'assoc', name: 'زائر', phone: '0501234567', message: 'رسالة إلى جمعية', details: { aid: 169, assoc: 'جمعية' } }) }); ok(r.ok, 'رسالة إلى جمعية تُقبل ' + r.status);
  const L = (await (await fetch(BASE + '/api/messages')).json()); const M = L.data; ok(Array.isArray(M) && M.some((m) => m.kind == 'assoc'), 'تظهر في صندوق الوارد بنوعها');
  // الجوال: لا تمرير أفقي، وأهداف لمس كافية، والسحب يغيّر المحافظة
  for (const w of [320, 390, 768, 1024, 1100, 1280, 1920]) { const m = await open({ viewport: { width: w, height: 844 } }); const o = await m.evaluate(() => ({ ov: document.documentElement.scrollWidth - innerWidth, sm: [...document.querySelectorAll('#lhome :is(a,button)')].filter((e) => e.checkVisibility() && e.getBoundingClientRect().height < 43.5).length, tx: [...document.querySelectorAll('#lhome *')].filter((e) => e.checkVisibility() && [...e.childNodes].some((n) => n.nodeType == 3 && n.textContent.trim()) && !e.closest('svg') && !e.matches('.lh-sr') && parseFloat(getComputedStyle(e).fontSize) < 13).length })); ok(o.ov <= 0 && !o.sm && !o.tx, 'عرض ' + w + ' ' + JSON.stringify(o)); await m.context().close(); }
  ok(!errs.length, 'بلا أخطاء في الصفحة ' + [...new Set(errs)].slice(0, 3)); await b.close();
})();
