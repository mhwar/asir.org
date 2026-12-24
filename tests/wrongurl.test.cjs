// عنوان خاطئ أو قديم في نسخة الإطلاق: صفحة واضحة فيها قائمة الموقع، لا شاشة بيضاء
// التشغيل: BASE = فريق، PUB = زائر (launch)
const { chromium } = require('playwright');
const BASE = process.env.BASE, PUB = process.env.PUB, ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const get = (u, h = 'text/html') => fetch(PUB + u, { headers: { Accept: h }, redirect: 'manual' });
  const r = await get('/nope'), t = await r.text(), head = t.slice(0, t.indexOf('</head>'));
  ok(r.status === 404 && /<title>الصفحة غير موجودة/.test(head) && /noindex/.test(head) && !/rel="canonical"/.test(head), 'الخادم يعيد 404 بعنوان واضح وبلا فهرسة');
  ok((await get('/nope', '*/*')).headers.get('content-type') !== 'text/html; charset=utf-8' && (await (await get('/x.png')).text()).length < 2000, 'الملفات والبرامج تأخذ 404 خفيفًا');
  for (const [u, to] of [['/services', '/#/services'], ['/services/', '/#/services']]) { const x = await get(u); ok(x.status === 302 && x.headers.get('location').endsWith(to), u + ' يفتح قسمه'); }
  ok((await get('/about')).status === 200 && (await get('/directory')).status === 200 && (await get('/association/999999')).status === 404, 'الصفحات الموجودة كما هي');
  const b = await chromium.launch(), errs = [];
  for (const [who, S] of [['زائر', PUB], ['فريق', BASE]]) for (const w of [390, 1440]) { const p = await (await b.newContext({ viewport: { width: w, height: 800 } })).newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(S + '/nope/old-page'); await p.waitForTimeout(700); const h = p.locator('.page.on h1');
    ok(await h.isVisible() && (await h.innerText()).includes('غير موجودة') && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${who} ${w}: رسالة ظاهرة`);
    await p.click('.page.on a[href="#/directory"]'); await p.waitForTimeout(600); ok(await p.isVisible('.dr') && !new URL(p.url()).pathname.includes('nope'), `${who} ${w}: زر الدليل يعمل ويصحح العنوان`); }
  // عنوان مباشر ثم انتقال ثم رجوع
  const p = await (await b.newContext({ viewport: { width: 390, height: 800 } })).newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(PUB + '/about'); await p.waitForTimeout(600); await p.evaluate(() => go('news')); await p.waitForTimeout(300); const at = () => p.evaluate(() => location.pathname + location.hash + ' ' + curPg);
  ok(await at() === '/#/news news', 'الانتقال من عنوان مباشر يعطي رابط الصفحة الجديدة وحدها'); await p.goBack(); await p.waitForTimeout(400); ok(await at() === '/about about', 'والرجوع يعيد إلى العنوان المباشر'); await p.goForward(); await p.waitForTimeout(400); ok(await at() === '/#/news news', 'والتقدم كذلك'); await p.reload(); await p.waitForTimeout(700); ok(await at() === '/#/news news', 'والتحديث يبقي الصفحة');
  ok(!errs.length, 'بلا أخطاء ' + errs.join()); await b.close();
})().catch((e) => { console.error('FAIL ' + e.message); process.exit(1); });
