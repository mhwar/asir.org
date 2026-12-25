// رابط التحديث الخاص (EDITION=launch): إنشاء بلا رمز، إعادة عرض الرابط نفسه، الصفحة بخطواتها، الإخفاء، التأكيد، المراجعة، والتذكير
// التشغيل: BASE = فريق (launch) على قاعدة محلية تجريبية
const { chromium } = require('playwright');
const BASE = process.env.BASE, ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(), errs = [], rq = (await b.newContext()).request;
  const J = async (u, m, d) => { const r = await rq.fetch(BASE + u, { method: m || 'GET', data: d }); return { s: r.status(), j: await r.json().catch(() => null) }; };
  const page = async (w = 390, h = 844) => { const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 700 })).newPage(); p.on('pageerror', (e) => errs.push(e.message)); return p; };
  const fit = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  const axe = async (p, n) => { if (!process.env.AXE) return; await p.addScriptTag({ path: process.env.AXE }); const v = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.map((x) => x.id + ' ' + x.nodes[0].html.slice(0, 90))); ok(!v.length, 'إتاحة الوصول: ' + n + ' ' + v.join(' | ')); };
  const small = (p) => p.evaluate(() => [...document.querySelectorAll('button,select,input:not([type=file]),summary,a')].filter((e) => e.checkVisibility()).map((e) => [e.closest('.ch label') || e, e]).filter(([x]) => { const r = x.getBoundingClientRect(); return r.height < 44; }).map(([, e]) => e.outerHTML.slice(0, 60)));
  const pers = (v) => J('/api/settings', 'PATCH', { values: { collect_personal: v } }), ID = 24;
  const mk = async () => (await J('/api/update-links', 'POST', { association_ids: [ID], days: 14, pin: false })).j.links[0];
  const lk = async () => (await J('/api/update-links?association_id=' + ID)).j.data[0], full = async () => (await J(`/api/associations/${ID}/full`)).j.data;

  // 1) الرابط: بلا رمز، يُعاد عرضه نفسه، ولا يُحسب فتحه من معاينة الرسائل
  await pers('1'); await J(`/api/associations/${ID}/full`, 'PUT', { contacts: { email: 'contact@assoc-test.org', mobile: '0500000017', pres: 'محمد عبدالله التجريبي', exec: 'سارة خالد التجريبية', execMobile: '0500000029' }, profile: { repIs: 'المدير التنفيذي' } });
  const a = await mk(), L = await lk(), sh = await J('/api/update-links/show', 'POST', { ids: [L.id] });
  ok(!a.pin && L.can_show && sh.j.links[0].url === a.url, 'الرابط نفسه يُعرض للفريق من جديد');
  ok((await rq.fetch(BASE + '/api/update-links/show', { method: 'POST', data: { ids: [999999] } })).status() === 409, 'رابط غير موجود لا يُعرض');
  const html = await (await rq.get(a.url)).text(); await rq.get(a.url);
  ok((await lk()).opens === 0, 'معاينة واتساب للرابط لا تُحسب فتحًا');
  ok(!['contact@assoc-test.org', '0500000017', '0500000029', 'محمد عبدالله', 'سارة خالد'].some((x) => html.includes(x)) && !/const RAW|"raw"/.test(html), 'لا أسماء ولا أرقام كاملة في الصفحة');

  // 2) الخطوة الأولى
  const p = await page(); await p.goto(a.url); await p.waitForSelector('.it');
  ok(/هل هذه البيانات صحيحة/.test(await p.textContent('h1')) && /ينتهي بالرقمين 17/.test(await p.textContent('[data-i=mobile]')) && await fit(p), 'المسجّل يظهر للتأكيد، والجوال مخفي جزئيًا'); await axe(p, 'التأكيد');
  ok(!(await small(p)).length, 'مساحات اللمس ' + (await small(p)).join());
  await p.click('.go'); ok(/بلا إجابة/.test(await p.textContent('.nx p')) && await p.isVisible('.it'), 'تنبيه واحد لما لم يُجب عنه');
  const ks = await p.$$eval('.it', (e) => e.map((x) => x.dataset.i)); for (const k of ks) await p.click(`[data-i="${k}"] .y`);
  await p.click('[data-i=mobile] .e'); await p.fill('[name=mobile]', '123'); await p.click('.go'); ok(/05xxxxxxxx/.test(await p.textContent('.ed .er')), 'الجوال غير الصحيح يُنبَّه إليه مكانه'); await p.fill('[name=mobile]', '٠٥٠٠٠٠٠٠٤٤');
  await p.click('[data-i=exp] .e'); await p.fill('[name=exp]', '2020-01-01'); await p.click('.go'); ok(/مضى/.test(await p.$$eval('.er', (e) => e.map((x) => x.textContent).join())), 'تاريخ مضى لا يُقبل'); await p.click('[data-i=exp] .y'); await p.click('.go');

  // 3) الخطوة الثانية والرجوع والحفظ
  await p.waitForSelector('#nd'); await axe(p, 'الإكمال'); ok(!(await small(p)).length && await fit(p), 'الناقص في صفحة واحدة ' + (await small(p)).join());
  await p.fill('[name=about]', 'نبذة تجريبية من صفحة الرابط.'); await p.check('[name=ben][value="كبار السن"]', { force: true }); await p.check('[name=scope][value=govs]', { force: true }); await p.click('.go'); ok(/محافظة واحدة/.test(await p.$$eval('.er', (e) => e.map((x) => x.textContent).join())), 'النطاق بالمحافظات يحتاج محافظة'); await p.check('[name=scopeGovs] >> nth=0', { force: true });
  await p.click('.go'); await p.waitForSelector('#wh'); await p.goBack(); await p.waitForSelector('#nd'); ok(await p.inputValue('[name=about]') === 'نبذة تجريبية من صفحة الرابط.', 'زر الرجوع في الجوال يعيد خطوة ولا يضيع المكتوب');
  await p.reload(); await p.waitForSelector('.it'); ok(await p.locator('[aria-pressed=true]').count() === ks.length, 'إعادة الفتح تحفظ الإجابات');
  await p.click('.go'); await p.waitForSelector('#nd'); await p.click('.go'); await p.waitForSelector('#wh');

  // 4) الإرسال
  await p.click('.go'); ok(/الاسم/.test(await p.$$eval('.er', (e) => e.map((x) => x.textContent).join())), 'الاسم والصفة مطلوبان'); await p.fill('[name=submitter_name]', 'مرسل تجريبي'); await p.check('[name=submitter_role][value="المدير التنفيذي"]', { force: true }); await axe(p, 'الإرسال'); await p.click('.go'); await p.waitForSelector('.dn'); await axe(p, 'بعد الإرسال');
  ok(/شكرًا/.test(await p.textContent('h1')) && !(await p.evaluate(() => localStorage.getItem('asirU:' + D.id))).includes('050'), 'رسالة الوصول، ولا يبقى رقم في الجهاز');
  await p.click('.mo summary >> nth=1'); await p.fill('[name=progs]', 'برنامج تجريبي'); await p.click('#ms .go'); await p.waitForFunction(() => /الإضافات/.test(document.querySelector('h1').textContent)); ok(true, 'الإضافات الاختيارية تصل');
  await p.reload(); await p.waitForSelector('.dn'); ok(true, 'فتح الرابط بعد الإرسال يعرض أن الرد وصل'); ok((await lk()).opens >= 1 && (await lk()).submissions === 2, 'الفتح والردود محسوبة');

  // 5) المراجعة: المؤكد كما هو يصير مؤكدًا، وما تغيّر بعد رد الجمعية لا يُؤكد بالخطأ
  const R = (await J('/api/update-requests')).j.data.filter((r) => r.association_id === ID && r.status === 'pending'), r1 = R.find((r) => r.fields.length > 1), d = (await J('/api/update-requests/' + r1.id)).j.data, it = d.items.find((i) => i.k === 'okItems');
  ok(it && it.new.includes('رقم الترخيص') && !it.new.includes('جوال واتساب') && !JSON.stringify(d.items).includes('sig'), 'المراجع يرى ما أكدته الجمعية ' + it.new.join('، '));
  await J(`/api/associations/${ID}/full`, 'PUT', { contacts: { pres: 'رئيس آخر' } });
  const rv = await J(`/api/update-requests/${r1.id}/review`, 'POST', { decision: 'approve', apply: d.items.map((i) => i.k) }), V = (await full()).profile.verified;
  ok(rv.j.status === 'approved' && ['n', 'lic', 'exp', 'gov', 'cls', 'about', 'ben', 'scope', 'mobile', 'email', 'rep'].every((k) => V['e_' + k] && V['e_' + k].on) && !(V.e_pres && V.e_pres.on), 'الاعتماد يؤكد 11 بندًا، ولا يؤكد ما تغيّر بعد الرد');
  ok((await full()).contacts.mobile === '0500000044', 'الجوال الجديد حُفظ بعد الاعتماد');
  for (const r of R) if (r.id !== r1.id) await J(`/api/update-requests/${r.id}/review`, 'POST', { decision: 'reject' });

  // 6) الخادم لا يثق بالصفحة
  const send = async (u, o) => { const r = await rq.post(BASE + '/api/u/' + u.split('/u/')[1], { multipart: { v: '2', submitter_name: 'م', submitter_role: 'م', ...o } }); return { s: r.status(), j: await r.json() }; };
  ok((await send(a.url, { ok: '["bogus"]' })).s === 422 && (await send(a.url, { data: '{"nums":"5 برامج"}' })).s === 422 && (await send(a.url, { data: '{}', ok: '["n"]', submitter_name: '' })).s === 422, 'إرسال فارغ أو أرقام بلا مصدر أو بلا اسم مرفوض');
  ok((await rq.post(BASE + '/api/u/' + a.url.split('/u/')[1], { multipart: { data: '{"mobile":"0500000044"}' } })).status() === 422, 'لا إرسال بالصيغة القديمة من رابط بلا رمز');
  const guess = [await send(a.url, { data: '{"mobile":"0500000044"}' }), await send(a.url, { data: '{"mobile":"0500000045"}' })]; ok(guess.every((g) => g.s === 201 && Object.keys(g.j).join() === 'id'), 'الرد واحد سواء طابق الرقم المسجّل أو خالفه');

  // 7) بلا جمع بيانات القيادات: لا تُطلب ولا تُذكر
  await pers('0'); const c = await mk(), q = await page(1280, 800); ok((await rq.get(a.url)).status() === 404, 'الرابط الجديد يوقف السابق'); await q.goto(c.url); await q.waitForSelector('.it');
  ok(await q.evaluate(() => D.items.length === 8 && !D.items.some((i) => ['email', 'mobile', 'rep', 'pres'].includes(i.k))) && await fit(q), 'ثمانية بنود فقط عند إيقاف جمع بيانات القيادات');

  // 8) رابط برمز من قبل يبقى صالحًا ويفتح الصفحة الجديدة
  const o = (await J('/api/update-links', 'POST', { association_ids: [ID] })).j.links[0], z = await page(); await z.goto(o.url); ok(!(await z.content()).includes('const D='), 'الرابط ذو الرمز لا يعرض شيئًا قبله'); await z.fill('input[name=pin]', o.pin); await z.click('button'); await z.waitForSelector('.it'); ok(!(await lk()).can_show, 'والرابط ذو الرمز لا يُعاد عرضه');

  // 9) لوحة الفريق: نافذة واحدة، الرابط نفسه، والتذكير يراه الفريق كله
  await mk(); const t = await page(1440, 900); await t.context().route('https://wa.me/**', (r) => r.abort()); await t.goto(BASE + '/#/admin/assoc-' + ID); await t.waitForSelector('.lfs'); await t.waitForTimeout(900);
  await t.evaluate((i) => updLink([i]), ID); await t.waitForSelector('#lkGo'); ok(await t.locator('.modal h3, #modal h3').count() === 1 && /جهّز الرسالة/.test(await t.textContent('#lkGo')), 'لها رابط سارٍ: يُعاد إرساله نفسه');
  await t.click('#lkGo'); await t.waitForSelector('[data-sw]'); const m = await t.evaluate(() => ADM.snd.rows[0].msg); ok(/المطلوب: /.test(m) && /\/u\/[\w-]{40,}/.test(m) && (await J('/api/update-links?association_id=' + ID)).j.data.filter((l) => l.state === 'active').length === 1, 'الرسالة فيها المطلوب والرابط، ولم يُنشأ رابط آخر');
  await t.evaluate(() => { ADM.snd = null; UPDX.links.forEach((l) => { l.created_at = l.created_at.replace(/^[\d-]+/, '2026-01-01'); l.sent_at = l.created_at; }); dsLk('wait'); }); await t.waitForSelector('[data-lkr]'); await t.click('[data-lkr]'); await t.waitForSelector('[data-sw]'); ok(/نذكّركم/.test(await t.evaluate(() => ADM.snd.rows[0].msg)), 'رسالة تذكير بالرابط نفسه');
  await t.evaluate(() => document.querySelectorAll('[data-sw]').forEach((x) => x.removeAttribute('target') || x.addEventListener('click', (e) => e.preventDefault()))); await t.click('[data-sw="0"]'); await t.waitForTimeout(500); ok(!!(await lk()).reminded_at, 'يُسجَّل التذكير للفريق كله');
  ok(!errs.length, 'بلا أخطاء ' + errs.join(' | ')); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
