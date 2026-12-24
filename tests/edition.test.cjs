// نسخة الإطلاق (EDITION=launch): ترتيب الرئيسية، وإغلاق ما لم يجهز في الواجهة والخادم معاً، وبقاء المختبر كما كان
// التشغيل: BASE = فريق (launch)، PUB = زائر (launch + SITE_MODE=public)، LAB = فريق بلا EDITION
const { chromium } = require('playwright');
const BASE = process.env.BASE, PUB = process.env.PUB, LAB = process.env.LAB;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(), errs = [], bad = [];
  const page = async (w = 1440) => { const p = await b.newPage({ viewport: { width: w, height: 900 } }); p.on('pageerror', (e) => errs.push(e.message)); p.on('response', (r) => { if (r.status() >= 400 && /\/api\//.test(r.url())) bad.push(r.request().method() + ' ' + r.status() + ' ' + new URL(r.url()).pathname); }); return p; };
  const v = await page(); await v.goto(PUB + '/'); await v.waitForTimeout(900);
  const vis = (s) => v.evaluate((s) => { const e = document.querySelector(s); return !!e && e.checkVisibility(); }, s);
  // 1) الرئيسية
  const seq = await v.evaluate(() => [...document.querySelectorAll('#lhome>section,[data-page=home]>:not(#lhome)')].filter((e) => e.checkVisibility() && e.offsetHeight > 40).map((e) => (e.id || e.className).split(' ')[0]));
  ok(JSON.stringify(seq) == JSON.stringify(['lh-hero', 'lhServ', 'lhFld', 'lhImpact', 'lhStories', 'lhNews', 'lhPart', 'lhCt']), 'ترتيب أقسام الرئيسية ' + seq);
  ok(await v.evaluate(() => document.querySelectorAll('#lhNw a').length) == 5, 'خبر رئيسي وأربعة بعده');
  const menu = await v.evaluate(() => [...document.querySelectorAll('#nav a')].filter((a) => a.checkVisibility()).map((a) => a.textContent.trim()));
  ok(menu.join('|') == 'دليل الجمعيات|الخدمات|قصص الأثر|الأخبار|المكتبة المعرفية|عن المجلس|تواصل معنا', 'القائمة العليا ' + menu.join('|'));
  ok(!(await vis('.cta2')) && !(await vis('.fab')), 'لا دخول تجريبي ولا زر لوحة التحكم للزائر');
  // 2) لا رابط ظاهراً لميزة مغلقة في أي صفحة، ولا تمرير أفقي في الجوال
  const m = await page(390);
  for (const u of ['', 'about', 'news', 'stories', 'library', 'directory', 'privacy', 'accessibility', 'brand', 'association/1000644100']) {
    await m.goto(PUB + '/?u=' + encodeURIComponent(u) + '#/' + u); await m.waitForTimeout(450);
    const r = await m.evaluate(() => ({ L: [...document.querySelectorAll('.page.on a[href],footer a[href]')].filter((a) => a.checkVisibility() && /#\/(consult|pro|communities|portal|expert)\b/.test(a.getAttribute('href'))).length, w: document.documentElement.scrollWidth - innerWidth, note: /نموذج أولي|أماكن محجوزة|الصورة المرسلة/.test(document.body.innerText) }));
    ok(!r.L && r.w <= 0 && !r.note, 'صفحة ' + (u || 'الرئيسية') + ' نظيفة ' + JSON.stringify(r));
  }
  for (const u of ['consult', 'pro', 'communities', 'portal']) { await v.goto(PUB + '/?c=' + u + '#/' + u); await v.waitForTimeout(250); ok(await v.evaluate(() => document.querySelector('.page.on').dataset.page) == 'nf', 'مسار مغلق: ' + u); }
  await v.waitForTimeout(1500); ok(!bad.length, 'متصفح الزائر لا يرسل حفظاً للخادم ' + [...new Set(bad)]); bad.length = 0;
  // 3) الخادم
  const st = async (base, path, o) => (await fetch(base + path, { redirect: 'manual', ...o })).status;
  for (const p of ['/consult', '/pro', '/communities']) ok(await st(PUB, p) == 404, 'الخادم يغلق ' + p);
  for (const p of ['/', '/about', '/news', '/stories', '/library', '/directory']) ok(await st(PUB, p) == 200, 'الخادم يخدم ' + p);
  ok(!/\/(consult|pro|communities)</.test(await (await fetch(PUB + '/sitemap.xml')).text()), 'خريطة الموقع بلا المغلق');
  const J = (body) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  ok(await st(PUB, '/api/public/contact', J({ kind: 'expert', name: 'تجربة', email: 'a@example.test', message: 'نص تجربة' })) == 404, 'رسائل الميزات المغلقة مرفوضة');
  ok(await st(PUB, '/api/public/contact', J({ kind: 'founding', name: 'تجربة', email: 'a@example.test', message: 'نص تجربة' })) == 201, 'طلب التأسيس يصل');
  ok(await st(PUB, '/api/diag/summary') == 401 && await st(PUB, '/api/community-requests') == 401 && await st(PUB, '/lab') == 401 && await st(BASE, '/api/messages') == 200, 'الزائر: لا مختبر ولا واجهاته، والفريق بصلاحياته');
  ok(await st(PUB, '/api/state/asirProjects', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: '{"value":"{}","version":0}' }) == 401, 'لا حفظ للزائر');
  // 4) اللوحة
  const t = await page(); bad.length = 0; await t.goto(BASE + '/#/admin'); await t.waitForTimeout(2200);
  const mods = await t.evaluate(() => MODS.map((x) => x[0]).filter(can));
  ok(!mods.some((x) => ['chub', 'consults', 'projects', 'communities', 'diag', 'trouble', 'analytics', 'compliance', 'launch'].includes(x)) && ['directory', 'content', 'inbox', 'updates', 'users', 'plan', 'subc', 'decisions', 'partners'].every((x) => mods.includes(x)), 'وحدات اللوحة: ' + mods.join(' '));
  ok(!bad.length, 'لا طلبات مرفوضة عند فتح اللوحة ' + bad);
  await t.evaluate(() => goMod('projects')); ok(await t.evaluate(() => ADM.mod) == 'home', 'فتح وحدة مغلقة يعيد للوحتي');
  // 5) المختبر كما كان
  if (LAB) { const l = await page(); await l.goto(LAB + '/'); await l.waitForTimeout(900);
    const s = await l.evaluate(() => ({ launch: [...document.querySelectorAll('[data-launch]')].some((e) => e.checkVisibility()), secs: ['.h-srv2', '.h-partners', '.h-stories', '#platforms', '.cta2'].map((q) => document.querySelector(q).checkVisibility()), can: can('projects') && can('diag'), order: document.querySelector('#hNews').compareDocumentPosition(document.querySelector('.h-stories')) & 2 }));
    ok(!s.launch && s.secs.every(Boolean) && s.can && s.order, 'المختبر بلا تغيير ' + JSON.stringify(s)); ok(await st(LAB, '/api/diag/summary') == 200, 'خادم المختبر كما كان'); }
  ok(!errs.length, 'بلا أخطاء ' + errs.slice(0, 3));
  await b.close();
})().catch((e) => { console.error('FAIL ' + e.message); process.exit(1); });
