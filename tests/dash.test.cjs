// لوحة الفريق (EDITION=launch): الأبواب، قائمة اليوم، أدوات عرض السجل، قائمة الإرسال، مراجعة تحديث، الرسائل، الأخبار، الصلاحيات، والدخول
// التشغيل: BASE = فريق (launch)، PUB = زائر (launch + SITE_MODE=public)
const { chromium } = require('playwright');
const BASE = process.env.BASE, PUB = process.env.PUB, ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(), errs = [], bad = [];
  const page = async (o = {}) => { const c = await b.newContext({ viewport: { width: 1440, height: 900 }, ...o }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); p.on('response', (r) => { if (r.status() >= 400 && /\/api\//.test(r.url())) bad.push(r.status() + ' ' + new URL(r.url()).pathname); }); return p; };
  const at = async (p, u, s) => { await p.goto(BASE + '/#/admin' + u); await p.waitForSelector(s, { timeout: 15000 }); await p.waitForTimeout(400); };
  const J = (body) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const jget = async (u) => (await (await fetch(BASE + u)).json()).data;

  // بيانات الاختبار عبر الواجهات نفسها: رسالة من الموقع، ورابط تحديث تملؤه جمعية
  const mail = await fetch(PUB + '/api/public/contact', J({ kind: 'general', name: 'مرسل الاختبار', email: 'sender@example.test', message: 'نص رسالة الاختبار ' + 'طويل '.repeat(30) }));
  ok(mail.status == 201 && (await fetch(BASE + '/api/public/contact', J({ kind: 'general', name: 'مرسل الاختبار', email: 'sender@example.test', message: 'نص رسالة الاختبار ' + 'طويل '.repeat(30) }))).status == 201, 'الرسالة تصل من نموذج الموقع');
  const L = (await (await fetch(BASE + '/api/update-links', J({ association_ids: [24] }))).json()).links[0];
  const asc = await page(); await asc.goto(L.url.replace(/^https?:\/\/[^/]+/, BASE)); await asc.fill('input[name=pin]', L.pin); await asc.click('button[type=submit],button'); await asc.waitForTimeout(1200);
  const sent = await asc.evaluate(async () => { const f = new FormData(); f.set('data', JSON.stringify({ about: 'نبذة تجريبية يرسلها ممثل الجمعية لاختبار المراجعة في اللوحة.', web: 'https://example.test' })); f.set('submitter_name', 'مرسل تجريبي'); f.set('submitter_role', 'المدير التنفيذي'); return (await fetch('/api/u/' + location.pathname.split('/').pop(), { method: 'POST', body: f })).status; });
  ok(sent == 201, 'الجمعية ترسل تحديثها من الرابط');

  // 1) الأبواب وقائمة اليوم
  const p = await page(); await at(p, '', '.dsx [data-dq]');
  const doors = await p.evaluate(() => [...document.querySelectorAll('.ds-side [data-door]')].map((e) => e.querySelector('span').textContent));
  ok(doors.join('|') == 'اليوم|الجمعيات|الرسائل|الموقع|المجلس|الإعدادات', 'الأبواب ' + doors.join('|'));
  const today = await p.evaluate(() => ({ t: document.querySelector('.ds-q').innerText, n: +document.querySelector('.ds-side [data-door=today] em').textContent, rows: document.querySelectorAll('.ds-q li').length, btn: [...document.querySelectorAll('.ds-q li')].every((l) => l.querySelectorAll('button').length == 1) }));
  ok(/مرسل الاختبار/.test(today.t) && /أرسلت تحديث/.test(today.t) && today.n == today.rows && today.btn, 'اليوم: الرسالة والتحديث في القائمة، وزر واحد لكل سطر ' + today.rows);
  const visited = {}; for (const k of ['assoc', 'msg', 'site', 'board', 'set']) { await p.click(`.ds-side [data-door=${k}]`); await p.waitForTimeout(700); visited[k] = await p.evaluate(() => [document.querySelector('#dsH').textContent.trim(), document.querySelector('#dsD').textContent.trim().length > 10, document.querySelector('.ds-side .on').dataset.door]); }
  ok(Object.entries(visited).every(([k, v]) => v[0] && v[1] && v[2] == k), 'كل باب باسم ووصف ' + JSON.stringify(Object.values(visited).map((v) => v[0])));

  // 2) أدوات عرض السجل: ثلاثة أشكال، تصفية، ترتيب، أعمدة، وتبقى بعد إعادة الفتح
  await at(p, '/directory', '.lft'); const total = await p.evaluate(() => ADM.lf.ids.length);
  await p.click('[data-lay=cards]'); await p.waitForTimeout(200); const cards = await p.locator('.lft').count() == 0;
  await p.click('[data-lay=gov]'); await p.waitForTimeout(200); const govs = await p.locator('.ds-govs').count(); await p.click('[data-lay=table]'); await p.waitForTimeout(200);
  ok(cards && govs == 1 && await p.locator('.lft').count() == 1, 'التبديل بين جدول وبطاقات وحسب المحافظة');
  const gov = await p.evaluate(() => [...document.querySelector('[data-lff=gov]').options][1].value); await p.selectOption('[data-lff=gov]', gov); await p.waitForTimeout(300);
  const f = await p.evaluate((g) => ({ n: ADM.lf.ids.length, all: ADM.lf.ids.every((i) => DBI[i].gov == g), chip: document.querySelectorAll('[data-chx]').length }), gov);
  ok(f.n > 0 && f.n < total && f.all && f.chip == 1, `التصفية بالمحافظة ${f.n} من ${total}`);
  await p.click('[data-chx]'); await p.waitForTimeout(300); ok(await p.evaluate(() => ADM.lf.ids.length) == total, 'إزالة التصفية من شارتها');
  await p.fill('#lfQ', 'خميس'); await p.waitForTimeout(500); ok(await p.evaluate(() => ADM.lf.ids.length && document.activeElement.id == 'lfQ'), 'البحث يصفّي ويبقى المؤشر في الحقل'); await p.fill('#lfQ', ''); await p.waitForTimeout(500);
  const heads = () => p.locator('.lft thead th').count(), h0 = await heads(); await p.evaluate(() => { const c = [...document.querySelectorAll('[data-col]')].find((e) => e.checked); c.checked = false; c.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(300);
  ok(await heads() == h0 - 1, 'إخفاء عمود'); await p.reload(); await p.waitForSelector('.lft'); await p.waitForTimeout(400); ok(await heads() == h0 - 1, 'اختيارات العرض تبقى بعد إعادة الفتح');
  // النظرة السريعة تنتقل بين الجمعيات وتُغلق بمفتاح الهروب
  await p.locator('.lft tbody tr').first().hover(); await p.locator('.lft tbody [data-lfk]').first().click(); await p.waitForSelector('#dsPk'); const n1 = await p.textContent('#dsPk h2'); await p.click('#dsPk [data-pn="1"]'); await p.waitForTimeout(200); const n2 = await p.textContent('#dsPk h2');
  const ft = await p.evaluate(() => [...document.querySelectorAll('#dsPk .ft button')].every((e) => e.checkVisibility())); await p.keyboard.press('Escape'); await p.waitForTimeout(400); ok(n1 != n2 && ft && !(await p.locator('#dsPk').count()), 'النظرة السريعة: التالية، وأزرارها ظاهرة، والإغلاق');

  // 3) قائمة الإرسال: رابط ثم رمز لكل جمعية، ويسجل ما فُتح
  await p.evaluate(() => dsLinksRun(ADM.lf.ids.slice(0, 2), 30)); await p.waitForSelector('[data-sw]'); await p.waitForTimeout(300);
  const wa = await p.evaluate(() => [...document.querySelectorAll('[data-sw],[data-sp2]')].map((a) => decodeURIComponent(a.href)));
  ok(wa.length == 4 && wa.every((u) => u.startsWith('https://wa.me/')) && wa.filter((u) => /\/u\//.test(u)).length == 2 && !wa.some((u) => /\/u\//.test(u) && /\b\d{6}\b/.test(u.split('text=')[1])), 'رابط الجمعية ورمزها في رسالتين منفصلتين');
  await p.context().route('https://wa.me/**', (r) => r.abort()); await p.evaluate(() => document.querySelectorAll('[data-sw],[data-sp2]').forEach((a) => a.removeAttribute('target') || a.addEventListener('click', (e) => e.preventDefault())));
  await p.click('[data-sw="0"]'); await p.waitForTimeout(300); ok(await p.evaluate(() => ADM.snd.rows[0].s1 == 1 && !ADM.snd.rows[0].s2), 'يُسجَّل فتح الرابط وينتظر الرمز');

  // 4) مراجعة التحديث: اعتماد بند دون آخر
  await at(p, '', '.ds-q'); ok(await p.evaluate(() => ADM.mod) == 'home', 'عنوان اللوحة يفتح اليوم دائمًا'); await p.evaluate(() => [...document.querySelectorAll('.ds-q li')].find((l) => /أرسلت تحديث/.test(l.innerText)).querySelector('button').click()); await p.waitForSelector('#rvOk');
  ok(await p.locator('#rvOk').isVisible() && await p.locator('#rvNo').isVisible(), 'زرّا الاعتماد والرفض ظاهران'); await p.uncheck('[data-ap=web]'); ok(/بندًا واحدًا/.test(await p.textContent('#rvOk')), 'الزر يذكر ما سيُعتمد'); await p.click('#rvOk'); await p.waitForTimeout(1500);
  const rq = (await jget('/api/update-requests')).find((r) => r.association_id == 24), o24 = await p.evaluate(async () => { const F = await recFull(24); return { about: F.profile.about, web: F.profile.website ?? F.profile.web, shown: DBI[24].about }; });
  ok(rq.status == 'partial' && /نبذة تجريبية/.test(o24.about) && !/example/.test(o24.web || ''), 'اعتُمدت النبذة وحدها ' + JSON.stringify([rq.status, o24]));

  // 5) الرسائل: الرد جاهز، والحالة تُحفظ في الخادم
  await at(p, '/inbox', '#ibT'); ok(/السلام عليكم/.test(await p.inputValue('#ibT')) && !/sender@example/.test(await p.textContent('.ds-msg')), 'رد جاهز، وبيانات المرسل مخفية حتى يُطلب إظهارها');
  await p.click('[data-irv]'); await p.waitForTimeout(400); ok(/sender@example\.test/.test(await p.textContent('.ds-msg')) && await p.locator('[data-ire]').count() == 1, 'إظهار بيانات التواصل يفتح الرد بالبريد');
  await p.fill('#ibN', 'تم التواصل'); await p.dispatchEvent('#ibN', 'change'); await p.click('[data-ist=done]'); await p.waitForTimeout(700); const M = await jget('/api/messages'), m0 = M.filter((m) => m.status == 'done')[0]; ok(m0 && m0.note == 'تم التواصل', 'إنهاء الرسالة وملاحظتها محفوظان');

  // 6) الأخبار: شكل العرض، والصفحات، والإظهار في الرئيسية
  await at(p, '/content?tab=studio', '.ds-nw'); const per = await p.locator('.ds-nw li').count(); await p.click('[data-np="1"]'); await p.waitForTimeout(300); const pg2 = await p.locator('.lfpg span').textContent(); await p.click('[data-nl=cards]'); await p.waitForTimeout(200);
  ok(per == 20 && /^21/.test(pg2) && await p.locator('.ds-nw.cd').count() == 1, 'الأخبار: صفحات وبطاقات ' + pg2);
  await p.fill('#csQ', 'زيارة'); await p.waitForTimeout(400); await p.locator('.ds-nw summary').first().click(); const wasHome = await p.locator('.ds-nw [data-nh]').first().textContent(); await p.locator('.ds-nw [data-nh]').first().click(); await p.waitForTimeout(1200);
  ok(await p.locator('.ds-nw [data-nh]').first().evaluate((e) => e.textContent) != wasHome, 'إظهار الخبر في الرئيسية من قائمته');

  // 7) الصلاحيات: تفعيل دور مقترح، وكل دور يرى أبوابه فقط
  await at(p, '/roles', '.ds-rt'); if (await p.locator('[data-rn=data]').count()) { await p.click('[data-rn=data]'); await p.waitForTimeout(1200); }
  const role = (await jget('/api/roles')).find((r) => r.key == 'data'); ok(role && role.active && role.perms.directory == 'write' && role.perms.inbox == 'write' && !role.perms.content && !role.perms.users, 'دور مسؤول البيانات بصلاحياته ' + JSON.stringify(role && role.perms));
  const see = async (perms, key) => p.evaluate(([perms, key]) => { SESSION.role = key; SESSION.perms = perms; goMod('home'); return [...document.querySelectorAll('.ds-side [data-door] span')].map((e) => e.textContent).join('|'); }, [perms, key]);
  ok(await see(role.perms, 'data') == 'اليوم|الجمعيات|الرسائل', 'مسؤول البيانات يرى أبوابه فقط'); ok(await see({ home: 'read', content: 'write' }, 'media') == 'اليوم|الموقع', 'مسؤول الإعلام يرى الموقع فقط');
  ok(await p.evaluate(() => { goMod('users'); return ADM.mod != 'users'; }), 'لا يفتح المستخدم صفحة خارج صلاحياته');

  // 8) الدخول: عنوان /admin، ورابط هادئ في التذييل للزائر، ولا زر لوحة في الصفحة
  const to = async (base) => { const r = await fetch(base + '/admin', { redirect: 'manual' }); return r.status + ' ' + (r.headers.get('location') || '').replace(/^https?:\/\/[^/]+/, ''); };
  ok(await to(BASE) == '302 /#/admin' && await to(PUB) == '302 /lab', 'عنوان /admin للفريق ' + await to(BASE) + ' وللزائر ' + await to(PUB));
  const v = await page(); await v.goto(PUB + '/'); await v.waitForTimeout(900); ok(await v.evaluate(() => { const a = document.querySelector('.ftm'), f = document.querySelector('.fab'); return a && a.checkVisibility() && a.getAttribute('href') == '/admin' && !(f && f.checkVisibility()); }), 'رابط «دخول الفريق» في التذييل ولا زر عائم');

  // 9) الجوال: شريط سفلي بخمسة أبواب، ولا تمرير أفقي، ولا نص دون 13 ولا هدف لمس صغير
  const m = await page({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  for (const [u, s] of [['', '.ds-q'], ['/directory', '.lfpg,.ds-cards'], ['/updates?tab=links', '.ds-box'], ['/inbox', '.ds-bar'], ['/content?tab=site', '.ds-box'], ['/content?tab=studio', '.ds-nw'], ['/gaps', '.ds-gd'], ['/board', '.panel'], ['/roles', '.ds-rt']]) {
    await at(m, u, s); const r = await m.evaluate(() => ({ ov: document.documentElement.scrollWidth - innerWidth, btm: [...document.querySelectorAll('.ds-btm [data-door]')].filter((e) => e.checkVisibility()).length, small: [...document.querySelectorAll('.dsx *')].filter((e) => [...e.childNodes].some((n) => n.nodeType == 3 && n.data.trim()) && e.checkVisibility() && parseFloat(getComputedStyle(e).fontSize) < 12.9).slice(0, 3).map((e) => e.tagName + '.' + e.className + ' ' + e.textContent.trim().slice(0, 15)) }));
    ok(r.ov <= 0 && r.btm == 5 && !r.small.length, 'جوال ' + (u || '/') + ' ' + JSON.stringify(r)); }
  ok(!errs.length, 'بلا أخطاء ' + errs.slice(0, 3)); ok(!bad.length, 'لا طلبات مرفوضة ' + [...new Set(bad)]);
  await b.close();
})().catch((e) => { console.error('FAIL ' + e.stack); process.exit(1); });
