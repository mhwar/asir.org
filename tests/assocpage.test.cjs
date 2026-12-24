// صفحة الجمعية العامة (EDITION=launch): تعمل قبل تفعيل حقولها الجديدة وبعده، ولا قسم فارغ، ولا رقم بلا مصدر
// التشغيل: BASE = فريق (launch)، PUB = زائر (launch + SITE_MODE=public) على قاعدة لم تُفعّل فيها الحقول
// ثم الجزء الثاني بعين الزائر: AFTER = خادم زائر على نسخة من قاعدة BASE بعد انتهاء الجزء الأول (node tests/assocpage.test.cjs بوجود AFTER وحده)
const { chromium } = require('playwright');
const BASE = process.env.BASE, PUB = process.env.PUB, AFTER = process.env.AFTER, ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(), errs = [];
  const page = async (o = {}) => { const c = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', ...o }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); return p; };
  const open = async (p, base, lic) => { await p.goto(base + '/association/' + lic); await p.waitForSelector('.la h1', { timeout: 15000 }); await p.waitForTimeout(500); return p.evaluate(() => ({ h: [...document.querySelectorAll('.la h2')].map((e) => e.textContent), t: document.querySelector('.la').innerText, empty: [...document.querySelectorAll('.la-c>section')].filter((s) => s.innerText.trim().length < 8).length })); };
  const put = async (profile) => { const r = await fetch(BASE + '/api/associations/24/full', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ profile }) }); return r.status; };
  const LIC = '5173', BARE = '1000811300';

  if (AFTER) {
    const z = await page(); let r = await open(z, AFTER, BARE);
    ok(!(await z.locator('.aptbar').count()), 'زائر بلا أدوات الفريق');
    ok(/رؤية من الجمعية/.test(r.t) && /300/.test(r.t) && /بيانات تجريبية 2025/.test(r.t), 'الزائر يرى ما اعتمده الفريق'); ok(!/لا يُنشر/.test(r.t), 'الزائر لا يرى ما لم يُعتمد');
    ok(/خبر مشترك للاختبار/.test(r.t), 'الخبر في صفحة ' + BARE); r = await open(z, AFTER, LIC); ok(/خبر مشترك للاختبار/.test(r.t) && /1,240/.test(r.t), 'الخبر والأرقام في صفحة ' + LIC);
    ok(!errs.length, 'بلا أخطاء ' + errs.slice(0, 3)); await b.close(); return;
  }

  // 1) الزائر، وقبل تفعيل الحقول: الصفحة تعمل بما هو مسجّل
  const v = await page(); const bare = await open(v, PUB, BARE);
  ok(bare.h.includes('عن الجمعية') && bare.h.includes('البيانات الرسمية') && bare.h.includes('التواصل') && !bare.h.includes('جوائز وشهادات') && !bare.empty && /1000811300/.test(bare.t), 'جمعية بالأساسيات فقط: بلا قسم فارغ ' + bare.h.join('، '));
  ok(!/undefined|null|NaN/.test(bare.t), 'لا قيم تقنية في الصفحة');
  await v.click('#apGo'); await v.fill('#apF [name=name]', 'مرسل الاختبار'); await v.fill('#apF [name=reach]', 'sender@example.test'); await v.fill('#apF [name=message]', 'رسالة اختبار إلى الجمعية عبر المجلس.'); await v.click('#apF button[type=submit],#apF .lh-btn'); await v.waitForTimeout(1200);
  ok(/وصلت رسالتك/.test(await v.textContent('#apCt')), 'رسالة الزائر تصل عبر المجلس');
  await v.goto(PUB + '/association/0000'); await v.waitForTimeout(1200); ok(!(await v.locator('.la').count()), 'رقم غير موجود لا يفتح صفحة جمعية');

  // 2) التفعيل من اللوحة، لمدير النظام
  ok(await put({ vision: 'رؤية' }) == 409, 'الحقول الجديدة مرفوضة قبل التفعيل');
  const t = await page(); await t.goto(BASE + '/#/admin/directory'); await t.waitForSelector('.dsx'); await t.waitForTimeout(800);
  await t.evaluate(() => recEdit(24, 'prof')); await t.waitForSelector('[onclick="pgOn(this)"]'); ok(!(await t.locator('[name="p.vision"]').count()), 'نموذج التعديل يعرض زر التفعيل بدل الحقول');
  await t.goto(BASE + '/#/admin/settings'); await t.waitForSelector('#pgOn button', { timeout: 15000 }); await t.click('#pgOn button'); await t.waitForTimeout(1500);
  const st = (await (await fetch(BASE + '/api/admin/migrate/0027')).json()).data; ok(st.applied && !(await t.locator('#pgOn').count()), 'التفعيل من الإعدادات بضغطة، ثم يختفي الزر');
  await t.reload(); await t.waitForSelector('.ds-st'); await t.waitForTimeout(900); ok(!(await t.locator('#pgOn').count()), 'لا يعود الزر بعد التفعيل');
  await t.evaluate(() => recEdit(24, 'prof')); await t.waitForSelector('[name="p.vision"]'); ok(true, 'الحقول ظهرت في نموذج التعديل');

  // 3) التحقق من المدخلات، ولا رقم للزائر بلا مصدر
  ok(await put({ nums: 'كثير من المستفيدين' }) == 422 && await put({ guides: 'دليل بلا رابط' }) == 422, 'رقم بلا رقم ودليل بلا رابط مرفوضان');
  ok(await put({ short: 'ابتسامة', about: 'نبذة تجريبية للاختبار.', vision: 'رؤية تجريبية', nums: '1,240 مستفيد من العلاج\n٣٦ قافلة', awards: 'شهادة تجريبية', guides: 'دليل تجريبي https://example.org/g.pdf', visit: 'أبها، حي تجريبي', progs: Array.from({ length: 7 }, (_, i) => 'برنامج ' + (i + 1) + ': وصف قصير').join('\n') }) == 200, 'حفظ الحقول');
  let r = await open(t, BASE, LIC); ok(!/1,240/.test(r.t) && /رؤية تجريبية/.test(r.t), 'الأرقام لا تظهر بلا مصدر');
  await put({ numsSrc: 'بيانات تجريبية 2025' }); r = await open(t, BASE, LIC);
  ok(/1,240/.test(r.t) && /36/.test(r.t) && /بيانات تجريبية 2025/.test(r.t), 'الأرقام تظهر مع مصدرها'); ok(['البرامج والخدمات', 'جوائز وشهادات', 'أدلة تنشرها الجمعية'].every((h) => r.h.includes(h)) && !r.empty, 'الأقسام المعبأة ظاهرة ' + r.h.join('، '));
  ok(await t.locator('.la-pg>div:visible').count() == 6, 'ستة برامج أولًا'); await t.click('#apPr'); ok(await t.locator('.la-pg>div:visible').count() == 7, 'ثم كل البرامج');
  const lg = await t.evaluate(() => { const i = document.querySelector('.la-lg img'); if (!i) return 1; const a = i.getBoundingClientRect(), c = i.parentNode.getBoundingClientRect(); return a.top >= c.top && a.bottom <= c.bottom && a.left >= c.left && a.right <= c.right; }); ok(lg, 'الشعار كامل داخل إطاره');

  // 4) الرحلة كاملة: الجمعية تعبّئ من رابطها، والفريق يراجع ويعتمد، ثم يراها الزائر
  const L = (await (await fetch(BASE + '/api/update-links', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ association_ids: [100], days: 2, pin: false }) })).json()).links[0];
  const q = await page({ viewport: { width: 390, height: 844 } }); await q.goto(BASE + new URL(L.url, BASE).pathname); await q.waitForTimeout(1800);
  const has = await q.evaluate(() => { show('done'); return ['vision', 'nums', 'numsSrc', 'awards', 'guides', 'visit'].filter((k) => document.querySelector(`[name=${k}]`)); }); ok(has.length == 6, 'نموذج الجمعية يضم الحقول الستة ' + has.join('، '));
  const sent = await q.evaluate(async () => { const f = new FormData(); f.set('v', '2'); f.set('data', JSON.stringify({ vision: 'رؤية من الجمعية', nums: '12 موقعًا\n300 شتلة', numsSrc: 'بيانات تجريبية 2025', awards: 'جائزة لا يُنشر بندها' })); f.set('submitter_name', 'مرسل تجريبي'); f.set('submitter_role', 'منسق'); return (await fetch('/api' + location.pathname, { method: 'POST', body: f })).status; }); ok(sent == 201, 'الجمعية أرسلت ' + sent);
  r = await open(t, BASE, BARE); ok(!/رؤية من الجمعية/.test(r.t), 'لا يظهر شيء في الصفحة قبل الاعتماد');
  const rid = (await (await fetch(BASE + '/api/update-requests')).json()).data.find((x) => x.association_id == 100).id;
  await t.goto(BASE + '/#/admin/updates'); await t.waitForTimeout(900); await t.evaluate((i) => { UPDX.rv = i; renderAdmin(); }, rid); await t.waitForSelector('#rvOk'); const rv = await t.innerText('.ds-df');
  ok(/رؤية الجمعية/.test(rv) && /12 موقعًا\n300 شتلة/.test(rv) && /مصدر الأرقام/.test(rv), 'المراجعة تعرض الحقول، وكل رقم في سطر'); await t.uncheck('[data-ap=awards]'); await t.click('#rvOk'); await t.waitForTimeout(1500);

  // 5) خبر واحد يظهر في صفحتي جمعيتين، والمسودة لا تظهر
  await t.goto(BASE + '/#/admin/content?tab=studio'); await t.waitForSelector('#csNew'); await t.click('#csNew'); await t.click('[data-csn=news]'); await t.fill('#csF input[name=t]', 'خبر مشترك للاختبار'); await t.fill('#csF textarea[name=lead]', 'ملخص الخبر المشترك');
  for (const lic of [LIC, BARE]) { await t.fill('#csAsI', lic); await t.press('#csAsI', 'Enter'); await t.waitForTimeout(300); }
  ok(await t.locator('[data-asx]').count() == 2 && await t.inputValue('#csF input[name=t]') == 'خبر مشترك للاختبار', 'ربط الخبر بجمعيتين دون ضياع ما كُتب');
  await t.click('#csPub'); await t.waitForTimeout(2500);
  for (const lic of [LIC, BARE]) { r = await open(t, BASE, lic); ok(/خبر مشترك للاختبار/.test(r.t), 'الخبر في صفحة ' + lic); } ok(/رؤية من الجمعية/.test(r.t) && /300/.test(r.t) && /بيانات تجريبية 2025/.test(r.t), 'ما اعتمده الفريق ظهر في الصفحة'); ok(!/لا يُنشر/.test(r.t), 'البند غير المعتمد لم يظهر');

  // 6) كل المقاسات: لا تمرير أفقي، ولا فراغ تحت الترويسة، ونص مقروء
  for (const w of [1440, 1024, 820, 390]) { const p = await page({ viewport: { width: w, height: 844 } }); await open(p, BASE, LIC); const m = await p.evaluate(() => { const f = document.querySelector('body>footer'), l = document.querySelector('.la'); return { ov: document.documentElement.scrollWidth - innerWidth, top: Math.round(document.querySelector('.la-h').getBoundingClientRect().top - document.querySelector('header.top').getBoundingClientRect().bottom), end: Math.round(f.getBoundingClientRect().top - l.getBoundingClientRect().bottom), small: [...document.querySelectorAll('.la *')].filter((e) => [...e.childNodes].some((n) => n.nodeType == 3 && n.data.trim()) && e.checkVisibility() && parseFloat(getComputedStyle(e).fontSize) < 14).length }; }); ok(m.ov <= 0 && m.top >= 0 && m.top <= 12 && Math.abs(m.end) <= 2 && !m.small, w + ' ' + JSON.stringify(m)); await p.context().close(); }
  ok(!errs.length, 'بلا أخطاء ' + errs.slice(0, 3)); await b.close();
})().catch((e) => { console.error('FAIL ' + e.message); process.exit(1); });
