// المنصة السابقة على /lab والإطلاق على الرئيسية: خادم واحد وقاعدة واحدة، ولا تمسح إحداهما بيانات الأخرى
// التشغيل: BASE = فريق، بمتغير EDITION=launch
const { chromium } = require('playwright');
const BASE = process.env.BASE;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(), errs = [], bad = [], ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const page = async () => { const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(p.url().replace(BASE, '') + ' ' + e.message)); p.on('response', (r) => { if (r.status() >= 400 && /\/api\//.test(r.url())) bad.push(r.request().method() + ' ' + r.status() + ' ' + r.url().replace(BASE, '')); }); return p; };
  const open = async (p, u) => { await p.goto('about:blank'); await p.goto(BASE + u); await p.waitForTimeout(1300); return p; };
  const vers = (p) => p.evaluate(() => Object.fromEntries(Object.entries(STATE).map(([k, v]) => [k, v.version + ':' + v.value.length])));
  // 1) كل نسخة في مكانها
  const L = await open(await page(), '/lab#/admin'), N = await open(await page(), '/#/admin');
  ok(await L.evaluate(() => !EDITION && can('projects') && can('diag') && can('communities')), '/lab: كل الوحدات كما كانت');
  ok(await N.evaluate(() => EDITION.ed == 'launch' && !can('projects') && can('directory')), 'الرئيسية: نسخة الإطلاق');
  // 2) حفظ وحدة غير منقولة من /lab، ثم تصفح الجديدة، ثم العودة: لا شيء يتغير
  await L.evaluate(() => SET('asirProjects', JSON.stringify({ mark: 'lab-value' }))); const r1 = await L.evaluate(() => syncResult('asirProjects')); ok(r1.ok, 'الحفظ من /lab يعمل لوحدة غير منقولة ' + JSON.stringify(r1));
  await open(L, '/lab#/admin'); await L.waitForTimeout(2200); const v0 = await vers(await open(L, '/lab#/admin'));
  for (const u of ['/', '/#/directory', '/#/news', '/#/admin', '/#/admin/directory', '/#/admin/assoc-1', '/#/admin/content', '/#/admin/inbox', '/#/admin/board']) await open(N, '/?n=' + encodeURIComponent(u) + u.slice(1));
  await N.waitForTimeout(2000); const v1 = await vers(await open(L, '/lab#/admin'));
  ok(JSON.stringify(v0) == JSON.stringify(v1) && /lab-value/.test(await L.evaluate(() => STATE.asirProjects.value)), 'تصفح الجديدة لا يغيّر بيانات السابقة (' + Object.keys(v0).length + ' مخزن)');
  // 3) البيانات مشتركة: تعديل في الجديدة يظهر في السابقة
  await N.evaluate(async () => { await fetch('/api/associations/1/full', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ profile: { about: 'نبذة مشتركة للاختبار' } }) }); });
  ok((await L.evaluate(async () => (await (await fetch('/api/associations/1/full')).json()).data.profile.about)) == 'نبذة مشتركة للاختبار', 'التعديل في الجديدة يظهر في السابقة');
  // 4) الروابط المحفوظة لما لم يُنقل تُفتح في السابقة
  await open(N, '/?a#/admin/projects'); ok(/\/lab#\/admin\/projects$/.test(N.url()) && await N.evaluate(() => ADM.mod) == 'projects', 'رابط محفوظ لوحدة: ' + N.url().replace(BASE, ''));
  await open(N, '/consult'); ok(/\/lab#\/consult$/.test(N.url()) && await N.evaluate(() => document.querySelector('.page.on').dataset.page) == 'consult', 'رابط محفوظ لصفحة: ' + N.url().replace(BASE, ''));
  await open(N, '/?b#/communities'); ok(/\/lab#\/communities$/.test(N.url()), 'رابط قديم بعلامة #: ' + N.url().replace(BASE, ''));
  await open(N, '/lab/'); ok(N.url() == BASE + '/lab' && await N.evaluate(() => document.querySelector('.page.on').dataset.page) == 'home' && await N.evaluate(() => document.querySelector('.labpill').checkVisibility()), '/lab رئيسية المنصة السابقة وعليها علامة');
  // 5) الانتقال بينهما
  await open(N, '/?c#/admin'); await N.click('.jlab'); await N.waitForTimeout(1300); ok(/\/lab#\/admin/.test(N.url()), 'زر «المنصة السابقة»'); await N.click('.jlab'); await N.waitForTimeout(1300); ok(!/\/lab/.test(N.url()) && await N.evaluate(() => !!EDITION && ADM.mod) == 'home', 'زر «المنصة الجديدة» ' + N.url().replace(BASE, ''));
  await N.evaluate(() => goMod('directory')); ok(await N.evaluate(() => !!document.querySelector('.lfd')), 'سجل الجمعيات الجديد يعمل بعد التنقل');
  for (const s of ['/api/diag/summary', '/api/community-requests']) ok(await L.evaluate(async (s) => (await fetch(s)).status, s) == 200, 'خادم /lab: ' + s);
  ok(!errs.length, 'بلا أخطاء ' + errs.slice(0, 3)); ok(!bad.length, 'بلا طلبات مرفوضة ' + [...new Set(bad)].slice(0, 5));
  await b.close();
})().catch((e) => { console.error('FAIL ' + e.message); process.exit(1); });
