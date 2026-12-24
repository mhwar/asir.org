/* ترتيب اللوحة: الإعدادات وسياسة البيانات والمكتبة، وألا تصيب قواعد الموقع العام صفحات اللوحة
   BASE خادم الفريق مع EDITION=launch */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8787';
const ok = (c, m) => { if (!c) throw new Error(m); console.log('ok ' + m); };
(async () => {
  const b = await chromium.launch(), errs = [], open = async (w = 1440) => { const p = await (await b.newContext({ viewport: { width: w, height: 900 } })).newPage(); p.on('pageerror', (e) => errs.push(e.message)); return p; };
  const p = await open(), go = async (q, r, s) => { await q.goto(BASE + '/#/admin/' + r); await q.waitForSelector(s, { state: 'attached' }); await q.waitForTimeout(500); };
  const get = () => p.evaluate(async () => { const s = (await (await fetch('/api/settings')).json()).data; return Object.fromEntries(['collect_personal', 'reveal_roles', 'export_roles', 'session_days'].map((k) => [k, s[k].value])); });

  // 1) الجداول: صف مقروء لا يتضخم
  for (const [r, s] of [['content?tab=kb', '.ds-kbt'], ['docs', '.at'], ['users', '.at'], ['policy', '.fpt']]) { await go(p, r, s); const h = await p.evaluate((s) => Math.max(...[...document.querySelectorAll('#acontent ' + s + ' tbody tr')].map((t) => t.offsetHeight)), s); ok(h > 0 && h < 100, `${r}: أطول صف ${h} بكسل`); }

  // 2) الإعدادات: ما له أثر فقط، والحفظ يصل القاعدة
  await go(p, 'settings', '.ds-st'); const T = await p.textContent('#acontent');
  const mode = await p.evaluate(async () => (await (await fetch('/api/health')).json()).mode); ok(T.includes(mode == 'public' ? 'الموقع مفتوح للزوار' : 'الموقع مغلق على الفريق'), 'حالة الموقع كما هي في الخادم: ' + mode);
  ok(!(await p.locator('[data-s=site_mode],[data-s=alerts_email],[data-s=council_email]').count()) && !/Cloudflare|UTC|Access/.test(T), 'لا خيارات بلا أثر ولا كلام تقني');
  const was = await get(), back = () => p.evaluate((v) => fetch('/api/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ values: v }) }).then((r) => r.status), was);
  try {
  if (was.collect_personal != '0') throw new Error('يبدأ الاختبار وجمع البيانات متوقف');
  await p.selectOption('[data-s=session_days]', '14'); await p.waitForTimeout(500); ok((await get()).session_days == '14' && (await p.inputValue('[data-s=session_days]')) == '14', 'مدة الجلسة تُحفظ');
  await p.click('[data-s=collect_personal]'); await p.waitForTimeout(300); ok((await get()).collect_personal == was.collect_personal, 'جمع البيانات الشخصية لا يُفعَّل قبل التأكيد');
  const dlg = p.getByRole('button', { name: 'فعّل', exact: true }); await dlg.click(); await p.waitForTimeout(600); ok((await get()).collect_personal == '1' && (await p.textContent('.ds-ck:has([data-s=collect_personal]) span')) == 'مفعّل', 'ويُفعَّل بعد التأكيد');
  await p.click('[data-s=collect_personal]'); await p.waitForTimeout(500); ok((await get()).collect_personal == '0', 'والإيقاف مباشر');
  const box = p.locator('[data-r=export_roles]:not(:disabled):not(:checked)').first(), role = await box.getAttribute('value'); await box.check(); await p.waitForTimeout(500); const now = await get();
  ok(now.export_roles.split(',').includes(role) && was.export_roles.split(',').every((r) => now.export_roles.split(',').includes(r)) && now.reveal_roles == was.reveal_roles, 'إضافة دور للتصدير لا تُسقط الأدوار المسجّلة');
  } finally { await back(); }
  ok(JSON.stringify(await get()) == JSON.stringify(was), 'أُعيدت الإعدادات كما كانت');

  // 3) سياسة البيانات: التصفية والتعديل
  await go(p, 'policy', '.fpt'); const vis = () => p.evaluate(() => [...document.querySelectorAll('.fpt tbody tr')].filter((r) => r.getClientRects().length).length), n = (v) => p.evaluate((v) => PF_ALL.filter((f) => !v || f.v == v).length, v);
  ok(await vis() == await n('pub'), 'تبدأ بما يُنشر في الموقع'); for (const v of ['con', 'int', '']) { await p.click(`[data-pv="${v}"]`); if (await vis() != await n(v)) throw new Error('تصفية ' + v); } ok(true, 'التصفية تطابق العدد');
  ok(!/عمود في قاعدة البيانات|خطة البناء/.test(await p.textContent('#acontent')), 'لا ملاحظات للمطورين');
  await p.click('[data-pv=con]'); await p.click('[data-fr=email]').catch(() => p.locator('.fpt tr:not([hidden]) [data-fr]').first().click()); await p.waitForTimeout(400); ok(await p.getAttribute('[data-pv=con]', 'aria-pressed') == 'true' && await vis() == await n('con'), 'التعديل يبقي التصفية كما هي');

  // 4) الجوال
  const m = await open(390); await go(m, 'content?tab=kb', '.ds-kbt');
  ok(await m.evaluate(() => [...document.querySelectorAll('.ds-kbt tbody tr')].every((r) => { const a = r.querySelector('.mc1 b').getBoundingClientRect(), l = r.querySelector('td.mcx').getBoundingClientRect(); return l.top >= a.bottom || l.bottom <= a.top; })), 'أزرار المكتبة لا تركب على العنوان');
  await go(m, 'policy', '.fpt'); ok(await m.evaluate(() => [...document.querySelectorAll('.fpt tbody tr')].filter((r) => r.getClientRects().length).length) == await n('pub'), 'التصفية تعمل على الجوال');
  ok(await m.evaluate(() => { const r = [...document.querySelectorAll('.fpt tbody tr')].find((x) => x.getClientRects().length).querySelectorAll('.tg'); const a = r[0].getBoundingClientRect(), c = r[1].getBoundingClientRect(); return a.bottom <= c.top || c.bottom <= a.top; }), 'مفتاحا «إلزامي» و«مفعّل» منفصلان');
  for (const r of ['settings', 'policy', 'docs', 'users', 'content?tab=kb']) { await go(m, r, '#acontent > *'); if (await m.evaluate(() => document.documentElement.scrollWidth - innerWidth) > 0) throw new Error('تجاوز أفقي ' + r); } ok(true, 'لا تجاوز أفقي');
  ok(!errs.length, 'بلا أخطاء ' + errs.slice(0, 3)); await b.close();
})().catch((e) => { console.error('FAIL ' + e.message); process.exit(1); });
