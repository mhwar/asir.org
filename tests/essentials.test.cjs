// البيانات الأساسية (نسخة الإطلاق): السجل، والملف من صفحة واحدة، والتأكيد لكل بند، وأثر طلب الجمعية المعتمد
// التشغيل: BASE = فريق، بمتغير EDITION=launch، على قاعدة محلية بلا بيانات تواصل
const { chromium } = require('playwright');
const BASE = process.env.BASE;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); p.on('pageerror', (e) => errs.push(e.message));
  const T = (s) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, s);
  const full = (id) => p.evaluate(async (id) => (await (await fetch(`/api/associations/${id}/full`)).json()).data, id);
  const wait = (f, a) => p.waitForFunction(f, a, { timeout: 8000 });
  await p.goto(BASE + '/#/admin/directory'); await p.waitForSelector('.lfd');

  // 1) السجل
  const heads = await p.evaluate(() => [...document.querySelectorAll('.lft th')].map((x) => x.innerText.replace(/[▲▼\s]+/g, ' ').trim()).filter(Boolean));
  ok(heads.join('|') == 'الجمعية|المحافظة|الترخيص|جهة الاتصال|الأساسيات|آخر تأكيد', 'أعمدة السجل: ' + heads.join('|'));
  ok(!/الفاعلية/.test(await T('#acontent')), 'مؤشر الفاعلية ليس في العرض الافتراضي');
  ok(/^5 من 12/.test(await T('.lft tbody .es')), 'العدّ «5 من 12» لجمعية بلا بيانات تواصل');
  await p.fill('#lfQ', '451'); await wait(() => document.querySelectorAll('.lft tbody tr').length < 25); ok(await p.evaluate(() => document.activeElement.id) == 'lfQ', 'البحث يعمل والتركيز يبقى في خانته');
  await p.click('[data-lfx]'); await p.selectOption('[data-lff=gov]', 'النماص'); ok(await p.evaluate(() => [...document.querySelectorAll('.lft td[data-l="المحافظة"]')].every((x) => x.innerText.trim() == 'النماص')), 'تصفية المحافظة');
  await p.click('[data-lfv=done]'); ok(/لا توجد جمعيات/.test(await T('.lfno')), 'عرض «مكتملة ومؤكدة» فارغ بنص واضح'); await p.click('[data-lfv=all]');

  // 2) الملف: 12 بنداً، ثم إضافة ممثل البيانات وتأكيده
  const id = await p.evaluate(() => ADM.lf.ids[0]); await p.click('.lft tbody tr td[data-l="المحافظة"]'); await p.waitForSelector('.lff [data-lfo]');
  ok(await p.evaluate(() => document.querySelectorAll('.lfs:first-of-type .lfr, .lfrs:not(.x) .lfr').length) == 12, 'الملف يعرض 12 بنداً أساسياً');
  ok(await p.evaluate(() => [...document.querySelectorAll('.lff details')].every((d) => !d.open)), 'البيانات الإضافية مطوية');
  ok(await p.evaluate(() => [...document.querySelectorAll('.lfrs:not(.x) .lfr')].every((r) => r.querySelectorAll('button').length == 1 && r.querySelector('.pill2'))), 'لكل بند حالة وزر واحد');
  await p.click('[data-lfed=rep]'); await p.waitForSelector('.lfform'); await p.selectOption('[name="p.repIs"]', 'شخص آخر');
  await p.fill('[name="c.repName"]', 'شخص تجريبي'); await p.fill('[name="c.repRole"]', 'منسق'); await p.fill('[name="c.repMobile"]', '٠٥٠٠٠٠٠٠٠١'); await p.selectOption('.lfform [name=src]', 'اتصال'); await p.click('.lfform [type=submit]');
  await wait(() => /مؤكد/.test(document.querySelector('[data-lfr=rep] .s')?.innerText || '')); let F = await full(id);
  ok(F.contacts.repName == 'شخص تجريبي' && F.contacts.repMobile && F.profile.verified.e_rep.src == 'اتصال', 'ممثل البيانات حُفظ وأُكد بمصدره، والأرقام العربية مقبولة');
  ok(!/شخص تجريبي/.test(await T('.lff')), 'الاسم مخفي ما دامت البيانات الشخصية مخفية');
  await p.click('[data-lfed=rep]'); await p.waitForSelector('[name="c.repName"]'); ok(await p.inputValue('[name="c.repName"]') == '', 'فتح النموذج لا يكشف الاسم المخفي');
  await p.fill('[name="c.repRole"]', 'مسؤول البيانات'); await p.click('.lfform [type=submit]'); await wait(() => !document.querySelector('.lfform')); F = await full(id);
  ok(F.contacts.repName == 'شخص تجريبي' && F.contacts.repRole == 'مسؤول البيانات', 'ترك المخفي فارغاً لا يمسحه'); ok(F.profile.verified.e_rep.on === '' && /غير مؤكد/.test(await T('[data-lfr=rep] .s')), 'تغيير بلا تأكيد يعيد البند «غير مؤكد»');

  // 3) تأكيد عدة بنود بعد مكالمة: لا شيء محدد مسبقاً، ولا يمتد لغير المحدد
  await p.click('[data-lfcf]'); await p.waitForSelector('.lfcf'); ok(await p.evaluate(() => !document.querySelector('.lfcl input:checked') && document.querySelector('#lfcGo').disabled), 'لا تأكيد مسبق');
  await p.check('.lfcl input[value=n]'); await p.check('.lfcl input[value=gov]'); await p.click('#lfcGo'); await wait(() => /مؤكد/.test(document.querySelector('[data-lfr=gov] .s').innerText) && !/غير/.test(document.querySelector('[data-lfr=gov] .s').innerText));
  ok(/غير مؤكد/.test(await T('[data-lfr=lic] .s')), 'رقم الترخيص لم يُؤكد معهما');

  const g2 = await p.evaluate(async (id) => { const L = await (await fetch('/api/lookups')).json(), g = L.governorates.find((x) => x.name != DBI[id].gov); return (await fetch('/api/associations/' + id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ governorate_id: g.id }) })).status; }, id); F = await full(id);
  ok(g2 == 200 && F.profile.verified.e_gov.on === '' && F.profile.verified.e_n.on, 'التعديل السريع يُسقط تأكيد البند الذي تغيّر وحده');
  // 4) نطاق الخدمة والفئات في مكانها، والإلغاء بلا أثر
  await p.click('[data-lfed=scope]'); await p.waitForSelector('[name="p.scope"]'); await p.selectOption('[name="p.scope"]', 'govs'); await p.click('.lfform [type=submit]'); ok(await p.evaluate(() => !!document.querySelector('.lfform')), 'نطاق بلا محافظات لا يُحفظ');
  await p.click('[data-chips="p.scopeGovs"] button'); await p.click('.lfform [type=submit]'); await wait(() => !document.querySelector('.lfform')); F = await full(id); ok(F.profile.scope == 'govs' && F.profile.scopeGovs.length == 1, 'النطاق حُفظ بمحافظاته');
  await p.click('[data-lfed=email]'); await p.waitForSelector('[name="c.email"]'); await p.fill('[name="c.email"]', 'x@example.test'); await p.keyboard.press('Escape'); ok(await p.evaluate(() => !document.querySelector('.lfform') && document.activeElement.dataset.lfed == 'email') && !(await full(id)).contacts.email, 'Escape يلغي ويعيد التركيز');

  // 5) طلب الجمعية المعتمد يُؤكد بنوده من مصدرها
  const r = await p.evaluate(async (id) => { const J = async (u, o) => (await fetch(u, o)).json(), H = { 'Content-Type': 'application/json' };
    const L = (await J('/api/update-links', { method: 'POST', headers: H, body: JSON.stringify({ association_ids: [id], days: 3, pin: false }) })).links[0]; return { url: L.url || '/u/' + L.token }; }, id);
  const q = await (await b.newContext()).newPage(); await q.goto(new URL(r.url, BASE).pathname.startsWith('/u/') ? BASE + new URL(r.url, BASE).pathname : r.url); await q.waitForTimeout(500);
  const sub = await q.evaluate(async () => { const f = new FormData(); f.set('v', '2'); f.set('data', JSON.stringify({ about: 'نبذة من الجمعية نفسها', ben: ['الأسر'] })); f.set('submitter_name', 'مرسل تجريبي'); f.set('submitter_role', 'منسق'); const x = await fetch('/api' + location.pathname, { method: 'POST', body: f }); return { s: x.status, j: await x.text() }; });
  ok(sub.s < 300, 'الجمعية أرسلت طلبها ' + sub.s + (sub.s < 300 ? '' : ' ' + sub.j.slice(0, 160)));
  await p.evaluate(async (id) => { const R = (await (await fetch('/api/update-requests')).json()).data.find((x) => x.association_id == id); await fetch(`/api/update-requests/${R.id}/review`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ decision: 'apply', apply: ['about', 'ben'] }) }); }, id);
  F = await full(id); ok(F.profile.about == 'نبذة من الجمعية نفسها' && F.profile.verified.e_about?.src == 'رابط التحديث' && F.profile.verified.e_ben?.on && F.profile.verified.e_n.on, 'النبذة والفئات مؤكدة من رابط التحديث، وتأكيد غيرها باقٍ');

  // 6) السجل يعكس ذلك بعد إعادة التحميل، والتنقل بين الجمعيات، والجوال
  await p.goto(BASE + '/?r=1#/admin/directory'); await p.waitForSelector('.lfd'); await p.click('[data-lfs=last]'); await p.click('[data-lfs=last]');
  const row = await T('.lft tbody tr'); ok(/9 من 12/.test(row) && /مسؤول البيانات/.test(row) && new RegExp(new Date().toISOString().slice(0, 10)).test(row), 'السجل: ' + row);
  await p.click('.lft tbody tr td[data-l="المحافظة"]'); await p.waitForSelector('.lfnv'); await p.click('[data-lfgo]:not([disabled])'); await wait((i) => ADM.aid != i, id); ok(/^2 من/.test(await T('.lfnv small')), 'التالية تنقل ضمن نتائج السجل');
  const m = await b.newPage({ viewport: { width: 390, height: 844 } }); m.on('pageerror', (e) => errs.push(e.message)); for (const u of ['directory', 'assoc-' + id]) { await m.goto(BASE + '/?m=' + u + '#/admin/' + u); await m.waitForSelector('.lf'); await m.waitForTimeout(500); ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'الجوال بلا تمرير أفقي: ' + u); }
  ok(!errs.length, 'بلا أخطاء ' + errs.slice(0, 3)); await b.close();
})().catch((e) => { console.error('FAIL ' + e.message); process.exit(1); });
