/* الصفحات الداخلية للزائر: الأخبار والقصص وصفحة المحتوى وعن المجلس والسياسات
   BASE خادم الفريق وPUB نسخة الزائر، كلاهما EDITION=launch */
const { chromium } = require('playwright');
const PUB = process.env.PUB || process.env.BASE || 'http://127.0.0.1:8787';
const ok = (c, m) => { if (!c) throw new Error(m); console.log('ok ' + m); };
(async () => {
  const b = await chromium.launch(), errs = [], p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })).newPage(); p.on('pageerror', (e) => errs.push(e.message));
  const go = async (r) => { await p.goto(PUB + '/#/' + r); await p.waitForTimeout(700); }, n = (s) => p.locator(s).count();

  // 1) الأخبار: الكل، ثم كل تبويب بعدده كاملًا، والبحث
  await go('news'); await p.waitForSelector('#mcBody .lh-lead');
  ok(await n('#mcBody .lh-nl a') == 4 && await n('#mcBody .in-ag .in-a') == 8, 'خبر رئيسي وأربعة أخبار وثماني اتفاقيات');
  ok(await p.evaluate(() => { const L = [...document.querySelectorAll('#mcBody a')].map((a) => a.getAttribute('href')); return new Set(L).size == L.length; }), 'لا يتكرر خبر في الصفحة الأولى');
  const items = (t) => p.evaluate((t) => CT.filter((x) => x.st == 'pub' && (t == 'news' ? x.type == 'news' || x.type == 'ann' : x.type == t)).length, t);
  for (const t of ['news', 'event', 'agree']) { await p.click(`#mcTabs [data-mct=${t}]`); await p.waitForTimeout(200); const have = await n('#mcBody a'); ok(have == await items(t) && have > 9, `تبويب ${t}: كل العناصر (${have})`); }
  ok(await p.evaluate(() => [...document.querySelectorAll('.in-a .lg')].every((e) => e.querySelector('img,i,svg'))), 'لكل اتفاقية شعار أو رمز');
  await p.click('#mcTabs [data-mct=event]'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => { const Y = [...document.querySelectorAll('.in-y>h2')].map((h) => +h.textContent.slice(0, 4)); return Y.length > 1 && Y.every((y, i) => !i || y < Y[i - 1]); }), 'السنوات من الأحدث إلى الأقدم');
  ok(await p.evaluate(() => [...document.querySelectorAll('#mcBody .in-c')].every((c) => c.querySelector('img') || c.querySelector('.lh-ph'))) && await p.evaluate(() => [...document.querySelectorAll('.in-l a')].every((a) => !(ctFind(decodeURIComponent(a.getAttribute('href').slice(7))).imgs || []).length)), 'ما ليس له صورة يظهر سطرًا لا بطاقة فارغة');
  await p.fill('#mcQ', 'زززز'); await p.waitForTimeout(500); ok(!(await n('#mcBody a')) && (await p.textContent('#mcBody')).trim().length > 5, 'بحث بلا نتيجة: رسالة واضحة');

  // 2) القصص: كل الأعداد ترص بلا فراغ، والتصفية
  await go('stories'); await p.waitForSelector('#stGrid .sx');
  ok(await n('#stGrid .sx') == await items('story'), 'كل القصص المنشورة');
  ok(await p.evaluate(() => { const d = document.createElement('div'), x = STORIES[0]; return [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].every((k) => { d.innerHTML = inStories(Array(k).fill(x)); const w = d.querySelectorAll('.in-w').length; return d.children.length == k && (k + w) % 3 == 0; }); }), 'الشبكة مكتملة الصفوف لأي عدد من القصص');
  await p.click('#stFilters button:nth-child(2)'); await p.waitForTimeout(200); const f = await n('#stGrid .sx'); ok(f > 0 && f < await items('story'), 'التصفية بالمجال');
  await p.click('#stGrid .sx'); await p.waitForTimeout(700); ok(/#\/read\//.test(p.url()), 'البطاقة تفتح القصة');

  // 3) صفحة القصة والاتفاقية
  ok(await p.evaluate(() => document.querySelector('#nav a.on')?.dataset.r) == 'stories' && !/المركز الإعلامي/.test(await p.textContent('#readPg .crumb')), 'القصة تحت «قصص الأثر» في القائمة والمسار');
  const o = (s) => p.evaluate((s) => [...document.querySelectorAll('#readPg .rdart *')].findIndex((e) => e.matches(s)), s);
  await go('read/s-khebra'); ok(await o('.in-cs') > 0 && await o('.in-cs') < await o('.rdtext'), 'التحدي والحل قبل تفاصيل ما قامت به الجمعية');
  ok(await n('#readPg .in-m .sx') == 3 && !(await n('#readPg .in-m a[href="#/read/s-khebra"]')), 'ثلاث قصص أخرى دون تكرار القصة نفسها');
  const ag = await p.evaluate(() => CT.find((x) => x.type == 'agree' && x.st == 'pub').id); await go('read/' + ag);
  ok(await n('#readPg .in-o [data-org]') == 1 && await n('#readPg .in-f dd') > 1, 'الاتفاقية: الطرف الآخر والتفاصيل');

  await go('read/x-ev-tawasul'); await p.evaluate(() => document.querySelectorAll('.in-o .lg img').forEach((i) => i.dispatchEvent(new Event('error')))); ok(await p.evaluate(() => { const L = [...document.querySelectorAll('.in-o .lg')]; return L.length && L.every((e) => e.querySelector('svg,i,img')); }), 'الشعار الذي لا يُحمَّل يظهر بدله رمز لا مربع فارغ');

  // المشاركة: زر في الرأس يفتح نافذة، وشريط في آخر النص، والرابط واحد في الجميع
  const id = 'x-ev-tawasul', L = PUB + '/read/' + id; await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  ok(await p.evaluate((L) => { const a = [...document.querySelectorAll('.in-sh .in-sl a')].map((e) => decodeURIComponent(e.href)); return a.length == 4 && a.every((h) => h.includes(L)) && document.querySelector('.in-sh [data-copy]').dataset.copy == L; }, L), 'شريط المشاركة: أربع قنوات ونسخ، كلها بالرابط النظيف');
  await p.click('[data-insh]'); await p.waitForTimeout(200); ok(await p.isVisible('#inSd .in-pv b') && (await p.textContent('#inSdT')) == 'شارك الفعالية', 'زر المشاركة يفتح نافذة فيها شكل الرابط');
  await p.click('#inSd [data-copy]'); await p.waitForTimeout(200); ok(await p.evaluate(() => navigator.clipboard.readText()) == L && /نُسخ/.test(await p.textContent('#inSd [data-copy]')), 'النسخ يؤكد داخل الزر نفسه');
  await p.keyboard.press('Escape'); ok(!(await p.isVisible('#inSd')) && await p.evaluate(() => document.activeElement.matches('[data-insh]')), 'Esc يغلق النافذة ويعيد التركيز للزر');
  { const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await c.addInitScript(() => { navigator.share = (d) => { window._sh = d; return Promise.resolve(); }; }); const m = await c.newPage(); await m.goto(PUB + '/#/read/' + id); await m.waitForTimeout(900); await m.tap('[data-insh]'); ok(await m.evaluate(() => window._sh && window._sh.url) == L && !(await m.locator('#inSd').count()), 'الجوال يفتح نافذة المشاركة في الجهاز'); await c.close(); }

  // 4) عن المجلس والسياسات
  await go('about'); ok(await p.evaluate(() => document.querySelectorAll('#inPl li').length == document.querySelectorAll('#lhPl ul:not([aria-hidden]) li').length && document.querySelectorAll('#inPl li').length > 20) && await p.isVisible('.in-ab') && !(await p.isVisible('#about .about')), 'تعريف المجلس وكل الجهات الشريكة');
  for (const r of ['privacy', 'accessibility']) { await go(r); await go('news'); await go(r); ok(await n('.page.on h1') == 1 && await n('.page.on .phero h1') == 1, `عنوان واحد في رأس صفحة ${r} ولو أعيد فتحها`); }

  // 5) كل المقاسات بلا تجاوز أفقي
  for (const w of [320, 390, 820, 1100]) { await p.setViewportSize({ width: w, height: 850 }); for (const r of ['news', 'stories', 'about', 'read/s-khebra', 'read/x-ev-tawasul', 'privacy']) { await go(r); const v = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (v > 0) throw new Error(`تجاوز أفقي ${r} ${w}: ${v}`); } }
  ok(true, 'لا تجاوز أفقي في 320 و390 و820 و1100');
  ok(!errs.length, 'بلا أخطاء ' + errs.slice(0, 3)); await b.close();
})().catch((e) => { console.error('FAIL ' + e.message); process.exit(1); });
