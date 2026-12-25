// الدفعة الثانية قبل الإطلاق: التخزين المؤقت لصفحة الزائر، النسخ الاحتياطي والاستعادة، حذف بيانات الشخص، تنبيهات الأجهزة، إضافة جمعية، الأدوار وروابط الدخول
// التشغيل: BASE = فريق (launch) على قاعدة تجريبية بها SITE_MODE=public. PUB = زائر
const { chromium } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), crypto = require('crypto'), { execFileSync } = require('child_process');
const BASE = process.env.BASE, PUB = process.env.PUB, ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(), errs = [], rq = (await b.newContext()).request;
  const J = async (u, m, d, h, c = rq) => { const r = await c.fetch(BASE + u, { method: m || 'GET', data: d, headers: h, maxRedirects: 0 }); return { s: r.status(), j: await r.json().catch(() => null), r }; };
  const adm = async (h = '', w = 1440, o = {}) => { const c = await b.newContext({ viewport: { width: w, height: 900 }, ...o }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(BASE + '/#/admin' + h); await p.waitForFunction(() => typeof SESSION !== 'undefined' && SESSION && UPDX.list, null, { timeout: 20000 }); return p; };
  const msg = (x) => J('/api/public/contact', 'POST', { kind: 'general', name: 'مرسل تجريبي', phone: '0500000001', message: 'رسالة تجريبية طويلة', ...x });

  // 1) وحدات الخادم: الذاكرة تعمل بلا قراءة جديدة، وتبقى عند تعطل القاعدة، والنسخ القديمة تُحذف بالترتيب الصحيح
  const pc = await import(path.join(__dirname, '../worker/src/pubcache.js')), bk = await import(path.join(__dirname, '../worker/src/backup.js'));
  { let ver = 1, big = 0, down = false; const st = (q) => ({ first: async () => { if (down) throw new Error('quota'); return /max\(id\)/.test(q) ? { v: ver } : null; }, all: async () => { big++; return { results: [] }; } });
    const env = { EDITION: 'launch', DB: { prepare: st, batch: async (l) => { if (down) throw new Error('quota'); big++; return l.map(() => ({ results: [] })); } } };
    await pc.publicData(env); const n = big; await pc.publicData(env); await pc.publicData(env); ok(big === n && n > 0, 'الزيارة الثانية لا تقرأ البيانات من جديد');
    ver++; await pc.publicData(env); ok(big > n, 'أي تعديل يجدد نسخة الزائر فورًا'); down = true; ok((await pc.publicData(env)).pub, 'عند تعطل القاعدة يبقى الموقع بآخر نسخة');
    { down = false; const R = new Map(), FILES = { get: async (k) => (R.has(k) ? { json: async () => JSON.parse(R.get(k)) } : null), put: async (k, v) => void R.set(k, v) }, iso = async () => (await import(path.join(__dirname, '../worker/src/pubcache.js') + '?i=' + Math.random())).publicData, e2 = { ...env, FILES };
      big = 0; await (await iso())(e2); const one = big; await (await iso())(e2); ok(one > 0 && big === one, 'عامل جديد يأخذ النسخة المشتركة ولا يقرأ القاعدة'); await (await iso())({ ...e2, VERSION: { id: 'n' } }); ok(big > one, 'والنشر الجديد يبنيها من جديد');
      down = true; ok((await (await iso())(e2)).pub, 'وعامل جديد يعمل والقاعدة متوقفة'); down = false; }
    const now = Date.parse('2027-03-01T05:00:00Z'), keys = Array.from({ length: 100 }, (_, i) => `backup/db/${new Date(now - i * 864e5).toISOString().slice(0, 10)}T050000000Z-auto.json`), gone = [];
    await bk.prune({ FILES: { list: async ({ prefix }) => ({ objects: prefix === 'backup/db/' ? keys.map((key) => ({ key })) : [{ key: 'backup/files/x', uploaded: new Date(now - 70 * 864e5) }, { key: 'backup/files/y', uploaded: new Date(now) }] }), delete: async (k) => gone.push(...k) } }, now);
    const left = keys.filter((k) => !gone.includes(k)); ok(left.length >= 19 && left.length <= 23 && left.slice(0, 14).join() === keys.slice(0, 14).join() && gone.includes('backup/files/x') && !gone.includes('backup/files/y'), 'تبقى نسخ أسبوعين ثم أسبوعية حتى 8 أسابيع: ' + left.length); }

  // 2) صفحة الزائر: بلا نصوص المنصة السابقة، ولمن عطّل جافاسكربت، والتعديل يظهر فورًا
  const vis = async (u = '/') => (await rq.get(PUB + u)).text(), H = await vis();
  ok(!/أماكن محجوزة|أسماء توضيحية|النموذج توضيحية|للجمعيات الأعضاء|يُفتح الحجز المباشر|احجز استشارة|دخول الجمعيات|سجلاً مكرراً/.test(H) && /<noscript>/.test(H), 'لا نصوص قديمة في مصدر الصفحة');
  { const c = await b.newContext({ javaScriptEnabled: false }), p = await c.newPage(); await p.goto(PUB + '/'); const t = await p.innerText('body'); ok(/تفعيل جافاسكربت/.test(t) && !/احجز|لوحة التحكم/.test(t), 'من عطّل جافاسكربت يجد اسم المجلس ووسيلة تواصل ' + t.replace(/\s+/g, ' ').slice(0, 300)); await c.close(); }
  { const t0 = Date.now(); for (let i = 0; i < 10; i++) await vis('/directory'); console.log('     10 زيارات في ' + (Date.now() - t0) + ' مللي ثانية'); }

  { const r = async (u) => { const x = await rq.get(PUB + u); return [x.status(), x.headers()['cache-control'] || '', x.headers()['x-content-type-options'] || '']; }, js = H.match(/\/assets\/pub\.[0-9a-f]+\.js/)[0], a = await r(js), m = await r('/assets/none.0123456789.js'), i = await r('/plogo/cof.png');
    ok(a[0] === 200 && /immutable/.test(a[1]) && a[2] === 'nosniff' && i[0] === 200 && /max-age/.test(i[1]) && m[0] === 404 && !/immutable/.test(m[1]), 'ملفات البناء مباشرة بترويساتها، والغائب لا يُحفظ: ' + JSON.stringify([a, i, m])); }

  // 3) إضافة جمعية من اللوحة ثم تظهر للزائر
  const A = await adm('/directory'); await A.click('text=أضف جمعية'); await A.waitForSelector('#ff_name_ar'); await A.click('#modal [type=submit]'); ok(await A.getAttribute('#ff_name_ar', 'aria-invalid') === 'true', 'الحقول المطلوبة تُنبّه');
  const lic0 = await A.evaluate(() => String(DB[0].lic)); await A.fill('#ff_name_ar', 'جمعية الاختبار التجريبية'); await A.fill('#ff_license_no', lic0); for (const k of ['governorate_id', 'supervisor_id', 'field_id']) await A.selectOption('#ff_' + k, { index: 1 }); await A.click('#modal [type=submit]');
  ok(/مسجّل/.test(await A.textContent('#ff_license_no_h')), 'رقم مسجّل من قبل يُرفض باسم صاحبه'); await A.fill('#ff_license_no', '990011'); await A.fill('#ff_license_issued_on', '2026-12-01'); await A.fill('#ff_license_expires_on', '2029-12-01'); await A.click('#modal [type=submit]');
  await A.waitForSelector('.lfs', { timeout: 20000 }); ok(/جمعية الاختبار التجريبية|الاختبار التجريبية/.test(await A.textContent('#acontent')), 'تفتح صفحة الجمعية بعد إضافتها');
  ok(/الاختبار التجريبية/.test(await (await rq.get(BASE + '/directory')).text()), 'وتظهر في الدليل');

  // 4) النسخ الاحتياطي: المهمة اليومية، والاستعادة من اللوحة، والاستعادة الكاملة
  const put = async (k, v) => { const c = (await J('/api/state')).j.data[k]; return J('/api/state/' + k, 'PUT', { value: JSON.stringify(v), version: c ? c.version : 0 }); }, val = async (k) => JSON.parse((await J('/api/state')).j.data[k].value);
  const fd = { file: { name: 'a.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 test') }, vis: 'internal' }, doc = await (await rq.post(BASE + '/api/docs', { multipart: fd })).json();
  await put('asirDecX', [{ id: 1, t: 'قرار محفوظ' }]); await put('asirDocs', { v: 1, list: [{ id: 1, n: 'وثيقة', key: doc.key, vis: 'internal' }] });
  await rq.get(BASE + '/cdn-cgi/handler/scheduled'); let L = []; for (let i = 0; i < 20 && !L.length; i++) { await new Promise((r) => setTimeout(r, 400)); L = (await J('/api/backups')).j.data; }
  ok(L.length === 1 && L[0].kind === 'auto' && L[0].associations === 540, 'المهمة اليومية أخذت نسخة كاملة: ' + JSON.stringify(L[0] || {}));
  await put('asirDecX', []); await put('asirDocs', { v: 1, list: [] }); await J('/api/docs/delete', 'POST', { key: doc.key }); ok((await rq.get(BASE + doc.url)).status() === 404, 'الملف المحذوف لا يُفتح');
  const S = await adm('/settings'); await S.waitForSelector('[data-bk=open]'); await S.click('[data-bk=open]'); await S.waitForSelector('[data-bkr=asirDecX]'); await S.click('[data-bkr=asirDecX]'); await S.click('#askd [data-a="1"]');
  for (let i = 0; i < 20 && !(await val('asirDecX')).length; i++) await S.waitForTimeout(300); ok((await val('asirDecX'))[0].t === 'قرار محفوظ', 'قسم القرارات عاد من اللوحة');
  const rs = await J(`/api/backups/${L[0].name}/restore`, 'POST', { key: 'asirDocs' }); ok(rs.j.missing === 0 && (await rq.get(BASE + doc.url)).status() === 200, 'والوثيقة المحذوفة عادت بملفها'); ok((await J('/api/backups')).j.data.filter((x) => x.kind === 'before').length === 2, 'وحُفظ الوضع السابق قبل كل استعادة');
  ok((await J('/api/files/' + encodeURIComponent('backup/db/' + L[0].name + '.json'))).s === 404 && (await rq.get(PUB + '/files/public/backup/db/' + L[0].name + '.json')).status() === 404 && [401, 403].includes((await rq.get(PUB + '/api/backups')).status()), 'النسخة لا تُفتح من أي مسار آخر');
  { const D = fs.mkdtempSync(path.join(os.tmpdir(), 'bk-')), gz = path.join(D, 'b.json'); fs.writeFileSync(gz, await (await rq.get(BASE + '/api/backups/' + L[0].name)).body()); const raw = fs.readFileSync(gz, 'utf8'); ok(!/session_key|push_vapid|preview_code/.test(raw), 'لا مفاتيح دخول في الملف');
    const py = `import sqlite3,glob,sys,json
c=sqlite3.connect(':memory:')
for f in sorted(glob.glob(sys.argv[1]+'/migrations/*.sql')): c.executescript(open(f,encoding='utf8').read())
c.commit(); c.execute('PRAGMA foreign_keys=ON'); c.executescript('BEGIN;'+open(sys.argv[2],encoding='utf8').read()+'COMMIT;')
b=json.load(open(sys.argv[3],encoding='utf8'))
print(all(c.execute('select count(*) from "%s"'%t).fetchone()[0]>=len(d['rows']) for t,d in b['tables'].items()), len(c.execute('PRAGMA foreign_key_check').fetchall()), c.execute("select count(*) from associations").fetchone()[0], c.execute("select value from app_state where key='asirDecX'").fetchone()[0])`;
    const R = path.join(__dirname, '..'); execFileSync('python3', [path.join(R, 'tools/restore_backup.py'), gz, path.join(D, 'r.sql')]); const o = execFileSync('python3', ['-c', py, R, path.join(D, 'r.sql'), gz]).toString(); ok(/^True 0 540 /.test(o) && /قرار محفوظ/.test(o), 'الاستعادة الكاملة في قاعدة جديدة تطابق الأصل: ' + o.trim().slice(0, 60)); fs.rmSync(D, { recursive: true }); }

  // 5) التنبيهات: خدمة تجريبية تتحقق من التوقيع
  const got = [], srv = http.createServer((q, r) => { got.push(q.headers); r.writeHead(q.url === '/gone' ? 410 : 201); r.end(); }); await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const P0 = `http://127.0.0.1:${srv.address().port}`;
  ok((await J('/api/push', 'POST', { endpoint: 'https://evil.example/x' })).s === 422, 'لا يُقبل إلا عنوان خدمة متصفح معروفة');
  await J('/api/push', 'POST', { endpoint: P0 + '/a' }); await J('/api/push', 'POST', { endpoint: P0 + '/gone' }); const V = (await J('/api/push')).j; ok(V.mine === 2, 'سُجّل الجهازان');
  await msg({ name: 'صاحب الطلب', phone: '0555555555', email: 'p@example.org' }); for (let i = 0; i < 20 && got.length < 2; i++) await new Promise((r) => setTimeout(r, 200));
  { const a = (got[0] || {}).authorization || '', [, t] = a.match(/t=([^,]+)/) || [, '..'], [h, p, s] = t.split('.'), k = Buffer.from(V.key, 'base64url'), pk = crypto.createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: k.subarray(1, 33).toString('base64url'), y: k.subarray(33).toString('base64url') }, format: 'jwk' });
    const c = JSON.parse(Buffer.from(p, 'base64url').toString() || '{}'); ok(got.length === 2 && crypto.verify('sha256', Buffer.from(h + '.' + p), { key: pk, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url')) && c.aud === P0 && c.exp > Date.now() / 1000 && got[0]['content-length'] === '0', 'رسالة الزائر تُنبّه الأجهزة بتوقيع صحيح وبلا أي بيانات'); }
  await new Promise((r) => setTimeout(r, 300)); ok((await J('/api/push')).j.devices === 1, 'الجهاز الذي ألغى التنبيه يُحذف'); ok((await J('/api/push/waiting')).j.msgs >= 1, 'والجهاز يعرف العدد فقط');
  ok(!/push_/.test(JSON.stringify((await J('/api/settings')).j)), 'مفتاح التنبيه لا يظهر في الإعدادات');
  { const r = await rq.get(PUB + '/sw.js'); ok(/javascript/.test(r.headers()['content-type']) && !!new Function(await r.text()), 'ملف التنبيهات يعمل للجهاز'); }
  { const p = await adm('/inbox'); await p.waitForSelector('[data-psh]'); ok(/نبّهني/.test(await p.textContent('[data-psh]')), 'زر التنبيه في صفحة الرسائل'); await p.context().close(); }

  // 6) حذف بيانات الشخص
  await msg({ name: 'صاحب الطلب', phone: '+966555555555', message: 'رسالته الثانية هنا' }); await msg({ name: 'شخص آخر', phone: '0566666666', message: 'لا علاقة له بالطلب' });
  const pl = await A.evaluate(() => DB.find((o) => !o.closed && o.n && o.lic).lic), up = await J('/api/public/update/' + pl, 'POST', { name: 'صاحب الطلب', role: 'مدير', phone: '0555555555', agree: true, data: { about: 'نبذة تجريبية جديدة عن الجمعية' } }); ok(up.s === 201, 'طلب تحديث منه ' + up.s);
  const m1 = (await J('/api/messages')).j.data.find((m) => m.name === 'صاحب الطلب'); await J('/api/messages/' + m1.id, 'PATCH', { note: 'ملاحظة فيها اسم صاحب الطلب' });
  const I = await adm('/inbox'); await I.waitForSelector(`[data-io="${m1.id}"]`); await I.click(`[data-io="${m1.id}"]`); await I.click('[data-ier]'); await I.waitForSelector('#ff_all'); await I.click('#modal [type=submit]'); await I.waitForFunction(() => !document.querySelector('#modal.on') && ADM.inbox.rows && !ADM.inbox.rows.some((m) => m.name === 'صاحب الطلب'), null, { timeout: 15000 });
  const all = JSON.stringify([(await J('/api/messages')).j, (await J('/api/update-requests')).j, (await J('/api/audit?limit=500')).j]); ok(!/صاحب الطلب|555555555|p@example\.org|رسالته الثانية/.test(all) && /شخص آخر/.test(all), 'لا أثر له في الرسائل والطلبات والسجل، ورسائل غيره باقية');

  // 7) الأدوار: يدخل برابطه الشخصي ويرى أبوابه فقط، وإلغاء الرابط يخرجه
  const role = async (key, name, perms) => { await J('/api/roles', 'POST', { key, name, desc: '' }); await J('/api/roles/' + key, 'PATCH', { perms, active: true }); const u = await J('/api/users', 'POST', { email: key + '@example.org', name: 'موظف ' + name, role: key }), k = await J('/api/login-links', 'POST', { userId: u.j.id, days: 7, label: 'اختبار' }); return { u: u.j.id, k: k.j }; };
  const want = { media_t: [{ home: 'read', content: 'write' }, 'اليوم,الموقع', ['/api/messages', '/api/users', '/api/backups', '/api/update-links', '/api/audit']], view_t: [{ home: 'read', directory: 'read', inbox: 'read', updates: 'read' }, 'اليوم,الجمعيات,الرسائل', ['/api/users', '/api/backups', '/api/audit']] };
  for (const [key, [perms, doors, no]] of Object.entries(want)) { const r = await role(key, key === 'media_t' ? 'الإعلام' : 'اطلاع', perms), url = new URL(r.k.url || r.k.link || '', BASE), c = await b.newContext({ viewport: { width: 1440, height: 900 } }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(BASE + url.pathname); await p.click('button'); await p.waitForLoadState(); await p.goto(BASE + '/#/admin'); await p.waitForFunction(() => typeof SESSION !== 'undefined' && SESSION && document.querySelector('#acontent') && document.querySelector('#acontent').textContent.length > 20, null, { timeout: 20000 });
    ok(await p.evaluate(() => DS_NAV.filter((d) => dsPages(d).length).map((d) => d.t).join()) === doors, key + ' يرى أبوابه فقط: ' + doors);
    const F = (u, m = 'GET') => p.evaluate(async ([u, m]) => (await fetch(u, { method: m, headers: { 'Content-Type': 'application/json' }, body: m === 'GET' ? undefined : '{}' })).status, [u, m]);
    ok(await p.evaluate(async () => (await (await fetch('/api/me')).json()).role) === key, key + ' دخل برابطه'); const st = []; for (const u of no) st.push(await F(u)); ok(st.every((s) => s === 403), key + ' يُمنع من غيرها ' + st.join());
    const w = [await F('/api/users', 'POST'), await F('/api/associations', 'POST'), await F('/api/messages/1/erase', 'POST'), await F('/api/update-links', 'POST')]; ok(w.every((s) => s === 403), key + ' لا يضيف ولا يحذف ' + w.join());
    const id = (await J('/api/login-links')).j.data.find((x) => x.userId === r.u).id; await J('/api/login-links/' + id, 'DELETE'); const me = await p.evaluate(async () => (await (await fetch('/api/me')).json()).role); ok(me !== key, 'إلغاء الرابط ينهي جلسة ' + key); await c.close(); }

  ok(!errs.length, 'لا أخطاء في المتصفح ' + errs.slice(0, 3).join(' | ')); srv.close(); await b.close(); process.exit();
})().catch((e) => { console.log('FAIL ' + e.message + '\n' + (e.stack || '').split('\n').filter((l) => /launch2/.test(l)).join('\n')); process.exit(1); });
