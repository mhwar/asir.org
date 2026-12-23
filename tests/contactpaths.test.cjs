// صفحات الخدمة: لكل غرض صفحته (تواصل، تحديث بيانات، تأسيس، شراكة)، وطلب التحديث المباشر لا يُعتمد قبل التحقق من المرسل
// التشغيل: BASE = فريق (launch)، PUB = زائر (launch + SITE_MODE=public)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:8787', PUB = process.env.PUB || 'http://127.0.0.1:8788';
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const post = (u, body, h = {}) => fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: JSON.stringify(body) });
const AXE = (() => { for (const d of [process.env.AXE, path.join(__dirname, '../node_modules/axe-core/axe.min.js')]) if (d && fs.existsSync(d)) return fs.readFileSync(d, 'utf8'); return null; })();
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async (u, o) => { const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, ...o })).newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(u); await p.waitForTimeout(700); return p; };
  const p = await open(PUB + '/'), T = (s) => p.locator(s).first().innerText();
  const aid = await p.evaluate(() => { const a = assoc.find((x) => x.lic && !x.pr); return { lic: a.lic, n: a.n }; });

  // 1) المسارات: بطاقات الخدمات وصفحة الجمعية وبطاقات التواصل تصل إلى الصفحة الصحيحة
  await p.click('#lhServ .lh-sv a[href="#/update"]'); await p.waitForTimeout(400); ok(p.url().endsWith('#/update') && await p.isVisible('#svQ'), 'بطاقة الخدمة في الرئيسية تفتح صفحة التحديث');
  await p.fill('#svQ', aid.lic); await p.click('#svH a'); await p.waitForTimeout(500); ok(p.url().includes('update/' + aid.lic) && await p.isVisible('#svF'), 'اختيار الجمعية يفتح نموذجها');
  await p.goto(PUB + '/association/' + aid.lic); await p.waitForTimeout(700); await p.locator('button', { hasText: 'حدّث البيانات' }).click(); await p.waitForTimeout(500); ok(p.url().includes('update/' + aid.lic), 'صفحة الجمعية تفتح نموذجها مباشرة');
  for (const [u, h] of [['contact', 'تواصل مع المجلس'], ['update', 'تحديث بيانات جمعية'], ['found', 'المساعدة في تأسيس جمعية'], ['partner', 'شراكة أو دعم'], ['update/' + aid.lic, 'تحديث بيانات']]) { const q = await fetch(PUB + '/' + u); await p.goto(PUB + '/' + u); await p.waitForTimeout(500); ok(q.status == 200 && (await T('.page.on h1')).startsWith(h) && await p.locator('.page.on h1').count() == 1, 'عنوان مباشر /' + u); }
  await p.goto(PUB + '/contact'); await p.waitForTimeout(500); const cards = await p.$$eval('.sv-go a', (L) => L.map((a) => a.getAttribute('href'))); ok(cards.join() == '#/update,#/found,#/partner,#/directory', 'بطاقات المسارات ' + cards);

  // 2) الرسالة العامة: بلا مواضيع، تحقق ثم إرسال
  await p.click('#cfF .lh-btn'); ok(/الاسم/.test(await T('#cfF .cferr')), 'رسالة خطأ واضحة'); await p.fill('#cfF [name=name]', 'زائر تجريبي'); await p.fill('#cfF [name=reach]', '٠٥٠'); await p.fill('#cfF [name=message]', 'رسالة اختبار من النموذج'); await p.click('#cfF .lh-btn'); ok(/جوال/.test(await T('#cfF .cferr')), 'رقم ناقص مرفوض');
  await p.fill('#cfF [name=reach]', '٠٥٠١٢٣٤٥٦٧'); const [rq] = await Promise.all([p.waitForRequest('**/api/public/contact'), p.click('#cfF .lh-btn')]); await p.waitForSelector('#svMsg .sv-dn'); ok(rq.postDataJSON().kind == 'general' && rq.postDataJSON().phone == '0501234567' && /وصلت رسالتك/.test(await T('#svMsg')), 'الرسالة تصل وتؤكَّد');

  // 3) الشراكة والتأسيس: تفاصيل منظمة تصل لصندوق الفريق
  const s = await open(BASE + '/partner'); await s.locator('.sv-ch label', { hasText: 'تمويل أو منحة' }).click(); await s.fill('#ptF [name=org]', 'جهة المثال'); await s.fill('#ptF [name=name]', 'مانح تجريبي'); await s.fill('#ptF [name=reach]', 'donor@example.test'); await s.fill('#ptF [name=message]', 'دعم برامج الأيتام'); await s.click('#ptF .lh-btn'); await s.waitForSelector('#svPt .sv-dn');
  await s.goto(BASE + '/found'); await s.waitForTimeout(600); ok(await s.isVisible('#svFd #fdF') && !(await s.locator('#modal.on').count()), 'التأسيس داخل الصفحة لا في نافذة');
  await s.fill('#fdF [name=idea]', 'جمعية للحرف اليدوية'); await s.selectOption('#fdF [name=governorate]', { index: 1 }); await s.locator('#fdF .btn').last().click(); await s.waitForTimeout(200); await s.click('.fdo >> nth=0'); await s.locator('#fdF .btn').last().click(); await s.waitForTimeout(200); await s.fill('#fdF [name=name]', 'مؤسس تجريبي'); await s.fill('#fdF [name=phone]', '0500000000'); await s.locator('#fdF .btn.p').click(); await s.waitForSelector('#svFd .sv-dn');
  const M = (await (await fetch(BASE + '/api/messages')).json()).data, pt = M.find((m) => m.kind == 'partner' && m.name == 'مانح تجريبي'); ok(pt && pt.org == 'جهة المثال' && pt.details.offer.join() == 'تمويل أو منحة' && M.some((m) => m.kind == 'founding' && m.name == 'مؤسس تجريبي'), 'الشراكة والتأسيس في الصندوق بتفاصيلهما');

  // 4) التحديث: يرسل ما تغيّر فقط، ويحفظ المسودة، ويتحقق من الحقول
  const U = BASE + '/update/' + aid.lic; await s.goto(U); await s.waitForTimeout(700); const er = () => s.locator('#svF .cferr').innerText(), send = () => s.click('#svF .lh-btn');
  ok(await s.isDisabled('#svF .lh-btn') && /لم تعدّل/.test(await s.innerText('#svN')), 'لا إرسال بلا تعديل');
  const ab0 = await s.inputValue('#svF [name=about]'); await s.fill('#svF [name=about]', ab0 + ' تجربة'); await s.fill('#svF [name=about]', ab0); ok(await s.isDisabled('#svF .lh-btn'), 'إرجاع النص يلغي التعديل');
  await s.fill('#svF [name=progs]', 'النقل الخيري: مركبات مهيأة'); await s.fill('#svF [name=web]', 'example.org'); await s.locator('#svF .sv-ch label', { hasText: 'كبار السن' }).click(); ok(/البرامج/.test(await s.innerText('#svN')) && /الموقع/.test(await s.innerText('#svN')), 'ملخص التعديلات: ' + await s.innerText('#svN'));
  await s.reload(); await s.waitForTimeout(700); ok(await s.inputValue('#svF [name=progs]') == 'النقل الخيري: مركبات مهيأة', 'المسودة تبقى بعد إعادة التحميل');
  await s.check('#svF [name=wantLink]'); await s.fill('#svF [name=fixNote]', 'المقر الصحيح حي المثال');
  await send(); ok(/اسمك/.test(await er()), 'الاسم مطلوب'); await s.fill('#svF [name=name]', 'ممثل تجريبي'); await send(); ok(/صفتك/.test(await er()), 'الصفة مطلوبة'); await s.selectOption('#svF [name=role]', 'المدير التنفيذي'); await s.fill('#svF [name=reach]', '0501112233'); await send(); ok(/مخوّل/.test(await er()), 'التفويض مطلوب'); await s.check('#svF [name=agree]');
  const [ur] = await Promise.all([s.waitForRequest((q) => q.method() == 'POST' && q.url().includes('/api/public/update/')), send()]); await s.waitForSelector('#svU .sv-dn'); const sent = Object.keys(ur.postDataJSON().data).sort().join();
  ok(sent == 'ben,fixNote,progs,wantLink,web', 'أُرسل المتغير فقط: ' + sent); ok(/رقم المتابعة/.test(await s.innerText('#svU')), 'رقم متابعة');
  await s.goto(U); await s.waitForTimeout(600); ok(!(await s.inputValue('#svF [name=progs]')).includes('النقل'), 'لا يُنشر شيء قبل الاعتماد');

  // 5) الخادم: لا بيانات أشخاص ولا ملفات، ولا مصدر غريب، ولا جمعية مجهولة
  const by = { name: 'ممثل', role: 'مفوض', phone: '0501112233', agree: true }, X = BASE + '/api/public/update/';
  ok((await post(X + aid.lic, { ...by, data: { chair_name: 'شخص', em: 'x@example.test', logo: 'x', n: 'اسم آخر' } })).status == 422, 'حقول غير عامة تُهمل');
  ok((await post(X + aid.lic, { ...by, data: { about: 'س' } }, { Origin: 'https://evil.example' })).status == 403, 'مصدر غريب مرفوض'); ok((await post(X + '99999999', { ...by, data: { about: 'س' } })).status == 404, 'جمعية مجهولة'); ok((await post(X + aid.lic, { ...by, agree: false, data: { about: 'س' } })).status == 422, 'بلا تفويض مرفوض');
  ok((await post(X + aid.lic, { ...by, data: { web: 'javascript:alert(1)' } })).status == 422, 'رابط غير آمن مرفوض');

  // 6) اللوحة: تنبيه التحقق، والاعتماد مقفل حتى يؤكد الفريق، والخادم يرفض بدونه
  const R = (await (await fetch(BASE + '/api/update-requests')).json()).data.find((r) => r.submitter_name == 'ممثل تجريبي'); ok(R && R.direct, 'الطلب في لوحة الفريق');
  const raw = await post(BASE + `/api/update-requests/${R.id}/review`, { decision: 'approve', apply: ['progs'] }); ok(raw.status == 409, 'الخادم يرفض الاعتماد قبل التحقق ' + raw.status);
  await s.goto(BASE + '/#/admin/updates'); await s.waitForTimeout(900); await s.evaluate((i) => { UPDX.rv = i; renderAdmin(); }, R.id); await s.waitForSelector('#rvVer');
  const who = await s.innerText('.ds-who'); ok(/ممثل تجريبي/.test(who) && /0501112233/.test(who) && await s.isDisabled('#rvOk'), 'بيانات المرسل ظاهرة والاعتماد مقفل'); await s.check('#rvVer'); ok(await s.isEnabled('#rvOk'), 'التأكيد يفتح الاعتماد');
  await s.screenshot({ path: 'tests/out/direct_review.png', fullPage: true });
  await s.click('#rvOk'); await s.waitForTimeout(1200); const D = (await (await fetch(BASE + '/api/update-requests/' + R.id)).json()).data; ok(D.status == 'approved' && D.applied.includes('progs'), 'اعتُمد ' + D.status + ' ' + D.applied);
  await s.goto(BASE + '/association/' + aid.lic); await s.waitForTimeout(800); ok(/النقل الخيري/.test(await s.innerText('.page.on')), 'ظهر في صفحة الجمعية');

  // 7) حد الإرسال
  let st = []; for (let i = 0; i < 6; i++) st.push((await post(X + aid.lic, { ...by, data: { about: 'نبذة رقم ' + i } })).status); ok(st.includes(201) && st.at(-1) == 429, 'حد الإرسال ' + st);

  // 8) كل المقاسات والمظهر الداكن: لا تجاوز، وأهداف لمس، وخط مقروء، وإتاحة
  for (const w of [320, 390, 768, 1024, 1440]) for (const u of ['contact', 'update', 'update/' + aid.lic, 'found', 'partner']) { const m = await open(PUB + '/' + u, { viewport: { width: w, height: 844 } }); const o = await m.evaluate(() => { const E = [...document.querySelectorAll('.page.on *')].filter((e) => e.checkVisibility()); return { ov: Math.max(document.documentElement.scrollWidth - innerWidth, ...E.map((e) => { const r = e.getBoundingClientRect(); return e.closest('.hpot,.lh-sr') || !r.width ? 0 : Math.round(-r.left); })), sm: E.filter((e) => e.matches('a,button,input:not([type=checkbox],.hpot),select,textarea,summary') && !e.closest('.sv-hit p') && e.getBoundingClientRect().height < 43.5).map((e) => e.outerHTML.slice(0, 60)), tx: E.filter((e) => [...e.childNodes].some((n) => n.nodeType == 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13 && parseFloat(getComputedStyle(e).fontSize) > 0).length }; }); ok(o.ov <= 1 && !o.sm.length && !o.tx, `/${u.split('/').length > 1 ? 'update/…' : u} عرض ${w} ${JSON.stringify(o)}`); await m.context().close(); }
  if (AXE) for (const cs of ['light', 'dark']) for (const u of ['contact', 'update', 'update/' + aid.lic, 'found', 'partner']) { const m = await open(PUB + '/' + u, { colorScheme: cs }); await m.addScriptTag({ content: AXE }); const v = await m.evaluate(async () => (await axe.run(document.querySelector('.page.on'), { runOnly: ['wcag2a', 'wcag2aa'] })).violations.map((v) => v.id + ' ' + v.nodes.map((n) => n.html.slice(0, 90)).join(' ; '))); ok(!v.length, `إتاحة ${u.slice(0, 7)} ${cs} ${v.join(' | ')}`); await m.context().close(); } else console.log('skip axe');
  ok(!errs.length, 'بلا أخطاء في الصفحة ' + [...new Set(errs)].slice(0, 3)); await b.close();
})().catch((e) => { console.log('FAIL توقف: ' + e.message.slice(0, 500)); process.exit(1); });
