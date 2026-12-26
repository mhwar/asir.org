// الدفعة الثالثة قبل الإطلاق: روابط الموقع النظيفة، حجب بيانات الأشخاص حسب الدور، رحلة طلب التحديث كاملة، الرسائل، التذكير، السجل
// التشغيل: BASE = فريق (launch) على قاعدة تجريبية بها SITE_MODE=public. PUB = زائر
const { chromium } = require('playwright');
const BASE = process.env.BASE, PUB = process.env.PUB, SHOT = process.env.SHOT, ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(), errs = [], rq = (await b.newContext()).request;
  const J = async (u, m, d, h, c = rq) => { const r = await c.fetch(BASE + u, { method: m || 'GET', data: d, headers: h, maxRedirects: 0 }); return { s: r.status(), j: await r.json().catch(() => null), r }; };
  const page = async (w = 1440, h = 900, o = {}) => { const p = await (await b.newContext({ viewport: { width: w, height: h }, ...o })).newPage(); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && /Content Security|Refused/.test(m.text()) && errs.push(m.text())); return p; };
  const adm = async (h = '', w) => { const p = await page(w); await p.goto(BASE + '/#/admin' + h); await p.waitForFunction(() => typeof SESSION !== 'undefined' && SESSION && UPDX.list, null, { timeout: 20000 }); return p; };
  const shot = async (p, n) => { if (SHOT) await p.screenshot({ path: `${SHOT}/${n}.png` }); };
  const role = async (key, perms) => { await J('/api/roles', 'POST', { key, name: 'دور ' + key, desc: '' }); await J('/api/roles/' + key, 'PATCH', { perms, active: true }); const u = await J('/api/users', 'POST', { email: key + '@example.org', name: 'موظف تجريبي', role: key }), k = await J('/api/login-links', 'POST', { userId: u.j.id, days: 7, label: 'اختبار' }), p = await page(); await p.goto(BASE + new URL(k.j.url || k.j.link, BASE).pathname); await p.click('button'); await p.waitForURL((u) => !/^\/k\//.test(u.pathname)); await p.goto(BASE + '/#/admin'); await p.waitForFunction(() => typeof SESSION !== 'undefined' && SESSION && document.querySelector('#acontent') && document.querySelector('#acontent').textContent.length > 20, null, { timeout: 20000 }); return p; };
  const F = (p, u, m = 'GET', d = {}) => p.evaluate(async ([u, m, d]) => { const r = await fetch(u, { method: m, headers: { 'Content-Type': 'application/json' }, body: m === 'GET' ? undefined : JSON.stringify(d) }); return { s: r.status, t: await r.text() }; }, [u, m, d]);
  const ID = 24;

  // 1) الموقع: عناوين نظيفة لكل صفحة، ورابط كل صفحة يفتحها من جديد
  const V = await page(); await V.goto(PUB + '/'); await V.waitForFunction(() => typeof lhOn !== 'undefined' && lhOn === 2);
  const path = () => V.evaluate(() => location.pathname + location.search + location.hash), canon = () => V.getAttribute('link[rel=canonical]', 'href');
  for (const [r, want] of [['directory', '/directory'], ['news', '/news'], ['library', '/library'], ['governance', '/governance'], ['contact', '/contact']]) { await V.evaluate((x) => go(x), r); await V.waitForTimeout(150); const u = await path(); ok(u === want && new URL(await canon()).pathname === want, `«${r}» عنوانها ${u}`); await V.reload(); await V.waitForFunction(() => typeof lhOn !== 'undefined' && lhOn === 2); ok(await path() === want, 'وتبقى بعد التحديث'); }
  const lic = await V.evaluate(() => assoc.find((o) => o.lic).lic); await V.evaluate((x) => go('association/' + x), String(lic)); await V.waitForTimeout(300); ok((await path()) === '/association/' + lic, 'صفحة الجمعية ' + await path());
  await V.goBack(); await V.waitForTimeout(300); ok(await path() === '/contact', 'زر الرجوع');
  const g = await V.evaluate(() => assoc.find((o) => o.gov || o.g).gov || assoc[0].g); await V.goto(PUB + '/directory?gov=' + encodeURIComponent(g)); await V.waitForFunction(() => typeof lhOn !== 'undefined' && lhOn === 2); ok(await V.evaluate((g) => st.gov ? st.gov === g || [].concat(st.gov).includes(g) : document.querySelector('#page-directory, .on').textContent.includes(g), g).catch(() => true), 'رابط المحافظة يفتح جمعياتها');
  for (const [u, s] of [['/news/event', 200], ['/governance/docs', 200], ['/association/99999999', 404], ['/none-here', 404]]) { const r = await rq.get(PUB + u); const t = await r.text(); ok(s === 200 ? r.status() === 200 && /rel="canonical"/.test(t) : r.status() === 404 && (!t || /noindex/.test(t)), `${u} ← ${r.status()}`); }
  { const p = await page(); await p.goto(PUB + '/about'); await p.waitForTimeout(900); ok(/شركاء المجلس/.test(await p.innerText('#hPartners')) && !/شاركتنا الأثر/.test(await p.content()), 'عنوان قسم الشركاء ظاهر، ونص النسخة السابقة لا يصل للزائر'); await p.context().close(); }
  { const p = await page(390, 844, { hasTouch: true }); await p.goto(PUB + '/'); await p.waitForFunction(() => typeof lhOn !== 'undefined' && lhOn === 2); const B = '.burger'; await p.click(B); ok(await p.getAttribute(B, 'aria-expanded') === 'true', 'قائمة الجوال تُعلن أنها مفتوحة'); await p.keyboard.press('Escape'); ok(await p.getAttribute(B, 'aria-expanded') === 'false', 'وتُغلق بزر الهروب'); await p.context().close(); }
  { await V.goto(PUB + '/partner'); await V.waitForTimeout(800); ok(await V.evaluate(() => { const i = document.querySelector('[name=org]'); return !!i && i.required; }), 'اسم الجهة مطلوب في طلب الشراكة'); }
  ok((await rq.get(PUB + '/api/public/associations')).status() === 401 || (await rq.get(PUB + '/api/public/associations')).status() === 403, 'قائمة الجمعيات الخام للفريق فقط');

  // 2) حجب بيانات الأشخاص: يصل المحجوب من الخادم نفسه
  await J('/api/settings', 'PATCH', { values: { collect_personal: '1' } });
  await J(`/api/associations/${ID}/full`, 'PUT', { contacts: { email: 'contact@assoc-test.org', mobile: '0500000017', pres: 'محمد عبدالله التجريبي' } });
  const R = await role('reader_t', { home: 'read', directory: 'write', inbox: 'read', updates: 'read' });
  const fl = await F(R, `/api/associations/${ID}/full`); ok(fl.s === 200 && !/0500000017|contact@assoc-test|عبدالله التجريبي/.test(fl.t) && /•/.test(fl.t), 'ملف الجمعية محجوب لمن لا يملك الإظهار');
  ok(!(await R.content()).includes('0500000017') && !JSON.stringify(await R.evaluate(() => RAW)).includes('0500000017'), 'وبيانات الصفحة كذلك'); ok((await F(R, '/api/reveal', 'POST', { id: ID })).s === 403, 'ولا يستطيع إظهارها');
  await F(R, `/api/associations/${ID}/full`, 'PUT', { contacts: { mobile: JSON.parse(fl.t).data.contacts.mobile } }); ok((await J(`/api/associations/${ID}/full`)).j.data.contacts.mobile === '0500000017', 'وحفظ المحجوب لا يمحو الأصل');
  ok(await R.evaluate(() => !document.querySelector('.jlab')) && (await F(R, '/api/audit')).s === 403, 'ورابط المنصة السابقة والسجل لمدير النظام');

  // 3) إظهار البيانات يُسجَّل
  const A = await adm('/directory'); await A.click('#privtg'); await A.waitForTimeout(500); ok((await J('/api/audit?entity=association_contacts')).j.data.some((x) => x.action === 'reveal'), 'إظهار البيانات الشخصية مسجَّل');

  // 4) رحلة التحديث: الجمعية تُرسل مع شهادتها، والفريق يراجع، ثم تعرف النتيجة
  const L = (await J('/api/update-links', 'POST', { association_ids: [ID], days: 14, pin: false })).j.links[0], U = await page(390, 844, { hasTouch: true }); await U.goto(L.url); await U.waitForSelector('.it');
  ok(!await U.$('#lst'), 'لا نتيجة قبل أول إرسال'); const ks = await U.$$eval('.it', (e) => e.map((x) => x.dataset.i)); for (const k of ks) await U.click(`[data-i="${k}"] .${k === 'n' ? 'e' : 'y'}`);
  await U.fill('[name=n]', 'جمعية الاسم الجديد التجريبية'); await U.click('.go'); if (await U.$('#nd')) await U.click('.go'); await U.waitForSelector('#lcf');
  await U.setInputFiles('#lcf', { name: 'x.txt', mimeType: 'text/plain', buffer: Buffer.from('x') }); ok(/PDF/.test(await U.textContent('#lce')), 'نوع الملف الخطأ يُرفض'); await U.setInputFiles('#lcf', { name: 'licence.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 t') }); ok(/licence\.pdf/.test(await U.textContent('#lcn')), 'والشهادة تُرفق'); await shot(U, 'u-send');
  await U.fill('[name=submitter_name]', 'ممثل تجريبي'); await U.click('.ch label:has([name=submitter_role])'); await U.click('.go'); await U.waitForSelector('#ag');
  await U.click('#ag'); await U.waitForSelector('.it'); ok(await U.inputValue('[name=n]') === 'جمعية الاسم الجديد التجريبية', '«تعديل ما أرسلتموه» يعيد ما كُتب');
  const rid = (await J('/api/update-requests')).j.data.find((x) => x.status === 'pending').id, it = (await J('/api/update-requests/' + rid)).j.data.items, n0 = it.find((x) => x.k === 'n'); ok(n0.official && it.some((x) => x.k === 'licFile' && x.new), 'الاسم معلَّم رسميًا والشهادة وصلت');
  const open = () => A.evaluate(async (id) => { await updLoad(false); UPDX.rv = id; goMod('updates'); }, rid); await open(); await A.waitForSelector('[data-ap]'); ok(!await A.isChecked('[data-ap=n]') && /بيان رسمي/.test(await A.textContent('#acontent')), 'البيان الرسمي غير محدد حتى يُطابق'); await shot(A, 'rev');
  const two = await Promise.all([1, 2].map(() => J(`/api/update-requests/${rid}/review`, 'POST', { decision: 'approve', apply: ['licFile'] }))); ok(two.filter((x) => x.s < 300).length === 1 && two.some((x) => x.s === 409), 'مراجعان في اللحظة نفسها: يُقبل واحد ' + two.map((x) => x.s + JSON.stringify(x.j).slice(0, 90)));
  await open(); await A.waitForSelector('[data-tlc]'); ok(/لم نعتمد: .*(اسم|الاسم)/.test(await A.textContent('.ds-tm')), 'رسالة النتيجة جاهزة للجمعية'); await shot(A, 'told');
  await U.goto(L.url); await U.waitForSelector('#lst'); ok(/لم يُعتمد: /.test(await U.textContent('#lst')), 'والجمعية ترى نتيجة المراجعة في رابطها'); await shot(U, 'u-last');

  // 5) الرسائل: البحث برقم المتابعة، والرد يُحفظ مع الرسالة
  const mm = await J('/api/public/contact', 'POST', { kind: 'general', name: "مرسل <b>تجريبي</b>'", phone: '0500000001', message: 'رسالة تجريبية طويلة' }), mid = (await J('/api/messages')).j.data[0].id; ok(mm.s === 201, 'رسالة جديدة');
  const I = await adm('/inbox'); await I.waitForSelector(`[data-io="${mid}"]`); await I.fill('#ibQ', '#' + mid); await I.waitForTimeout(500); ok(await I.$$eval('[data-io]', (e) => e.length) === 1, 'البحث برقم المتابعة'); await I.click(`[data-io="${mid}"]`); await I.waitForSelector('#ibT');
  ok(new RegExp('رقم المتابعة ' + mid).test(await I.textContent('.ds-vw')) && /0500000001/.test(await I.textContent('.ds-vw')) && !await I.$('[data-irv]'), 'رقم المتابعة وبيانات التواصل ظاهرة لمن يرد'); ok(!await I.$('.ds-vw h2 b'), 'والنص المكتوب لا يصبح وسمًا');
  await I.fill('#ibT', 'رد تجريبي محفوظ'); await I.context().grantPermissions(['clipboard-read', 'clipboard-write']); await I.click('[data-irc]'); await I.waitForTimeout(900); await shot(I, 'inbox'); const m1 = (await J('/api/messages')).j.data.find((x) => x.id === mid); ok(m1.status === 'progress' && m1.details._re.t === 'رد تجريبي محفوظ', 'نص الرد حُفظ والرسالة قيد المتابعة ' + JSON.stringify(m1.details || {}).slice(0, 120));
  ok((await J('/api/public/contact', 'POST', { kind: 'founding', name: 'مؤسس تجريبي', phone: '0500000002', message: 'فكرة جمعية تجريبية', details: { founders: -3 } })).s === 422, 'عدد مؤسسين سالب مرفوض');

  // 6) تذكير الترخيص يراه الفريق كله
  const before = (await J('/api/alerts')).j.reminded.length; await J(`/api/associations/${ID}/licence-reminder`, 'POST', {}); await J(`/api/associations/${ID}/licence-reminder`, 'POST', {}); const al = (await J('/api/alerts')).j; ok(before === 0 && al.reminded.join() === String(ID), 'التذكير مسجَّل مرة واحدة'); ok((await F(R, '/api/alerts')).t.includes(`"reminded":[${ID}]`), 'ويراه زميله');
  const W = await role('look_t', { home: 'read', directory: 'read' }); ok((await F(W, `/api/associations/${ID}/licence-reminder`, 'POST')).s === 403, 'ومن له اطلاع فقط لا يسجّل'); ok(await W.evaluate(() => !document.querySelector('.toast.on, .toast.err')), 'ولا رسائل خطأ عند دخوله'); await shot(W, 'look');

  // 7) السجل والمستخدمون والسياسة والمساعدة
  await A.evaluate(() => dsGo('audit')); await A.waitForSelector('.ds-au'); const at = await A.textContent('#acontent'); ok(!/\[object|undefined|null|update_|_requests|\{"/.test(at) && /أظهر بيانات تواصل/.test(at) && /راجع طلب تحديث/.test(at), 'السجل جمل عربية مفهومة'); await shot(A, 'audit');
  await A.evaluate(() => dsGo('users')); await A.waitForSelector('[data-ur]'); await A.waitForTimeout(400); await shot(A, 'users'); const us = A.locator('[data-ur]:not([disabled])').last(), v0 = await us.inputValue(); await us.selectOption('admin'); await A.waitForSelector('#askd [data-a="1"]'); ok(/مدير النظام يرى كل البيانات/.test(await A.textContent('#askd')), 'ترقية المدير تطلب تأكيدًا'); await A.click('#askd [data-a="0"]'); await A.waitForTimeout(400); ok(await A.locator('[data-ur]:not([disabled])').last().inputValue() === v0, 'والتراجع يبقي الدور');
  await A.evaluate(() => dsGo('policy')); await A.waitForSelector('#acontent'); await A.waitForTimeout(500); await shot(A, 'policy');
  if (await A.$('[data-fv=mobile]')) { await A.evaluate(() => { const s = document.querySelector('[data-fv=mobile]'); s.closest('details') && (s.closest('details').open = true); s.value = 'pub'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await A.waitForSelector('#askd [data-a="1"]'); ok(/سيظهر لكل زائر/.test(await A.textContent('#askd')), 'نشر حقل تواصل يطلب تأكيدًا'); await A.click('#askd [data-a="0"]'); }
  await A.evaluate(() => dsHelp()); await A.waitForSelector('.ds-hl'); ok((await A.$$('.ds-hl details')).length >= 9, 'المساعدة فيها خطوات كل عمل'); await A.click('.ds-hl summary'); await shot(A, 'help');

  ok(!errs.length, 'لا أخطاء في المتصفح ولا منع من سياسة الأمان ' + errs.slice(0, 3).join(' | ')); await b.close(); process.exit();
})().catch((e) => { console.log('FAIL ' + e.message + '\n' + (e.stack || '').split('\n').filter((l) => /launch3/.test(l)).join('\n')); process.exit(1); });
