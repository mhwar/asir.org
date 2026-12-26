// إصلاحات ما قبل الإطلاق: صندوق الرسائل، تعديل زميلين معًا، روابط أكثر من 100 جمعية وما أُرسل منها، التصدير، ظهور الوثائق، الخريطة
// التشغيل: BASE = فريق (launch) على قاعدة محلية تجريبية، PUB = زائر
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const BASE = process.env.BASE, PUB = process.env.PUB, ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(), errs = [], rq = (await b.newContext()).request;
  const J = async (u, m, d, B = BASE) => { const r = await rq.fetch(B + u, { method: m || 'GET', data: d }); return { s: r.status(), j: await r.json().catch(() => null) }; };
  const page = async (w = 1440, o = {}) => { const p = await (await b.newContext({ viewport: { width: w, height: 900 }, ...o })).newPage(); p.on('pageerror', (e) => errs.push(e.message)); return p; };
  const adm = async (h, w) => { const p = await page(w); await p.goto(BASE + '/#/admin' + (h || '')); await p.waitForFunction(() => typeof SESSION !== 'undefined' && SESSION && typeof UPDX !== 'undefined' && UPDX.links && UPDX.list, null, { timeout: 20000 }); return p; };

  // 1) الرسائل: الطويل يُرفض برسالة، والشكل الغريب لا يعطّل الصندوق
  const msg = (details) => J('/api/public/contact', 'POST', { kind: 'founding', name: 'مرسل تجريبي', phone: '0500000000', message: 'رسالة تجريبية', details });
  const long = await msg({ idea: 'ف'.repeat(5000) }); ok(long.s === 422 && /أطول/.test(long.j.error.message), 'الفكرة الطويلة تُرفض برسالة مفهومة ' + long.s);
  const big = await msg({ idea: 'ف'.repeat(2900), notes: 'ن'.repeat(2900) }); ok(big.s < 300, 'تفاصيل تزيد على 4000 حرف تُقبل ' + big.s);
  await msg({ offer: 'نص لا قائمة', help: { a: 1 }, idea: 'فكرة ثانية' });
  const M = await J('/api/messages'); ok(M.s === 200 && M.j.data.some((m) => m.details && m.details.notes && m.details.notes.length === 2900) && M.j.data.some((m) => m.details && m.details.offer === 'نص لا قائمة' && !m.details.help), 'الصندوق يُقرأ كاملًا');
  const a = await adm('/inbox'); await a.waitForFunction(() => /فكرة ثانية/.test(document.querySelector('#acontent').textContent), null, { timeout: 15000 }).catch(() => {}); ok(/مرسل تجريبي/.test(await a.textContent('#acontent')), 'شاشة الرسائل تعرضها');

  const cut = JSON.stringify({ idea: 'ف'.repeat(5000) }).slice(0, 4000), src = fs.readFileSync(path.join(__dirname, '../worker/src/messages.js'), 'utf8'), rd = new Function(src.match(/function readDetails[\s\S]*?\n}\n/)[0] + 'return readDetails')();
  ok(rd(cut).idea.length > 3900 && rd('{تالف') === null && rd('[1]') === null && rd(null) === null, 'رسالة قُصّت قبل الإصلاح تُقرأ، والتالفة لا تُسقط الصندوق');

  // 2) زميلان يعدّلان القسم نفسه
  const A = await adm('/decisions'), B = await adm('/decisions');
  const add = (p, id, t) => p.evaluate(async ([id, t]) => { DECX.unshift({ id, t, st: 'معتمد', tasks: [] }); SS('asirDecX', DECX); await new Promise((r) => setTimeout(r, 0)); return syncResult('asirDecX'); }, [id, t]);
  const state = async (k) => JSON.parse((await J('/api/state')).j.data[k].value), settle = (p, k) => p.waitForFunction((k) => SYNC.pend[k] == null && !SYNC.busy[k], k, { timeout: 15000 });
  await add(B, 9001, 'قرار الزميل ب'); await add(A, 9002, 'قرار الزميل أ'); await settle(A, 'asirDecX');
  let D = await state('asirDecX'); ok(D.some((d) => d.id === 9001) && D.some((d) => d.id === 9002), 'قرارا الزميلين محفوظان معًا');
  ok(await A.evaluate(() => DECX.some((d) => d.id === 9001)), 'صفحة الأول تعرض قرار الثاني بعد الدمج');
  // الشارة تجمع كل الأقسام، وقد يُحفظ غيره عند فتح اللوحة
  ok(await A.waitForFunction(() => !Object.keys(SYNC.pend).length && document.querySelector('#syncSt b').textContent === 'محفوظ', null, { timeout: 15000 }).then(() => 1, () => 0), 'وشارة الحفظ تصير «محفوظ»');
  await add(A, 9003, 'قرار ثالث'); await settle(A, 'asirDecX'); D = await state('asirDecX'); ok([9001, 9002, 9003].every((i) => D.some((d) => d.id === i)), 'والحفظ التالي لا يمحو ما دُمج');
  await B.evaluate(() => { DECX.find((d) => d.id === 9001).owner = 'المنسق'; SS('asirDecX', DECX); }); await settle(B, 'asirDecX');
  await A.evaluate(() => { DECX.find((d) => d.id === 9001).due = '2027-02-01'; DECX.splice(DECX.findIndex((d) => d.id === 9002), 1); SS('asirDecX', DECX); }); await settle(A, 'asirDecX');
  D = await state('asirDecX'); const x = D.find((d) => d.id === 9001); ok(x.owner === 'المنسق' && x.due === '2027-02-01' && !D.some((d) => d.id === 9002), 'حقلان مختلفان في القرار نفسه يبقيان، والمحذوف يبقى محذوفًا');
  ok(await A.evaluate(() => { const C = { n: 0 }, r = syncM3([{ id: 1, n: 'أ' }], [{ id: 1, n: 'أ' }, { id: 2, n: 'لجنتي' }], [{ id: 1, n: 'أ' }, { id: 2, n: 'لجنة زميلي' }], C); return r.length === 3 && new Set(r.map((x) => x.id)).size === 3 && !C.n; }), 'رقم واحد لعنصرين جديدين: يبقى الاثنان');
  ok(await A.evaluate(() => { const C = { n: 0 }, r = syncM3({ q: [1, 2, 3], t: 'س' }, { q: [1, 9, 3], t: 'ص' }, { q: [5, 2, 3], t: 'ع' }, C); return r.q.join() === '5,9,3' && r.t === 'ص' && C.n === 1; }), 'الحقل نفسه: يبقى الأخير ويُنبَّه إليه');
  await A.route('**/api/state/asirDecX', (r) => r.fulfill({ status: 403, json: { error: { message: 'مرفوض' } } })); await A.evaluate(() => { DECX[0].t += ' '; SS('asirDecX', DECX); }); await settle(A, 'asirDecX'); await A.waitForTimeout(300);
  ok(await A.textContent('#syncSt b') === 'لم يُحفظ', 'ما رُفض حفظه لا يظهر «محفوظ»'); await A.context().close(); await B.context().close();

  // 3) روابط كل الجمعيات دفعة واحدة، وما أُرسل منها فعلًا
  const ids = (await a.evaluate(() => dsAct().map((o) => o.id))), mk = await J('/api/update-links', 'POST', { association_ids: ids, days: 30, pin: false });
  ok(mk.s === 201 && mk.j.links.length === ids.length && ids.length > 500, `روابط ${ids.length} جمعية دفعة واحدة`);
  const one = (await rq.get(mk.j.links[ids.length - 1].url)).status(); ok(one === 200, 'والرابط الأخير يعمل');
  await J('/api/update-links', 'POST', { association_ids: ids, days: 30, pin: false });
  const LL = (await J('/api/update-links?latest=1')).j.data; ok(LL.length >= ids.length && LL.filter((l) => l.state === 'active').length === ids.length && LL.every((l) => !l.sent_at), 'بعد أكثر من ألف رابط: آخر رابط لكل جمعية يصل اللوحة');
  const T = await adm(''); await T.waitForSelector('[data-dstg=made]'); const n = (p, k) => p.$eval(`[data-dstg=${k}] b`, (e) => +e.textContent);
  ok(await n(T, 'made') > 500 && await n(T, 'sent') === 0, 'المُنشأ يظهر «جاهز ولم يُرسل» لا «أُرسل»');
  await T.context().route('https://wa.me/**', (r) => r.abort()); await T.click('[data-dstg=made]'); await T.waitForSelector('[data-lkmd]'); await T.click('[data-lkmd]'); await T.waitForSelector('[data-sw="0"]');
  await T.evaluate(() => document.querySelector('[data-sw="0"]').addEventListener('click', (e) => e.preventDefault())); await T.click('[data-sw="0"]'); await T.waitForTimeout(900);
  ok((await J('/api/update-links?latest=1')).j.data.filter((l) => l.sent_at).length === 1, 'فتح رسالة واتساب يُسجَّل إرسالًا');
  const T2 = await adm(''); await T2.waitForSelector('[data-dstg=made]'); ok(await n(T2, 'sent') === 1, 'ويراه زميل آخر بعد فتح اللوحة');
  ok(await T2.evaluate(() => { const l = Object.values(dsLinks()).find((l) => !l.sent_at && l.state === 'active'); return !dsStale({ ...l, created_at: '2026-01-01T00:00:00Z' }) && dsStale({ ...l, sent_at: '2026-01-01T00:00:00Z' }); }), 'لا تذكير لما لم يُرسل');
  ok(await T2.evaluate(() => { const o = dsAct()[0], L = essOf(o).L.map((x) => ({ ...x, st: dsAsk(x.k) ? 'ok' : 'miss' })); return dsStage(o, { L, ok: 0 }, {}) === 'ok'; }), 'المؤكدة تُحسب على ما يطلبه الرابط');

  // 4) التصدير والوثائق
  ok(await T2.evaluate(() => !EXP_COLS.some((c) => ['hs', 'comp'].includes(c[0])) && EXP_COLS.length > 15), 'لا مؤشر صحة في التصدير');
  await T2.evaluate(() => docEdit(null)); await T2.waitForSelector('#dcF'); ok(await T2.inputValue('#dcF [name=vis]') === 'internal', 'الوثيقة الجديدة داخلية افتراضيًا');
  await T2.fill('#dcF [name=n]', 'وثيقة تجريبية'); await T2.fill('#dcF [name=url]', 'https://example.org/a.pdf'); await T2.selectOption('#dcF [name=vis]', 'public'); await T2.click('#dcOk'); await T2.waitForSelector('#askd button', { state: 'visible' });
  ok(/للعموم/.test(await T2.textContent('#askd')), 'النشر للعموم يطلب تأكيدًا'); await T2.keyboard.press('Escape'); await T2.waitForTimeout(400); ok(await T2.evaluate(() => !DOCS.list.some((d) => d.n === 'وثيقة تجريبية')), 'وبلا تأكيد لا تُضاف');

  // 5) الموقع: الخريطة، وآيفون القديم، والملفات الغائبة، وصفحة العطل، وبيانات محركات البحث
  for (const cs of ['light', 'dark']) { const p = await page(1280, { colorScheme: cs }); await p.goto(PUB + '/association/451'); await p.waitForSelector('.la-mp .hq'); if (cs === 'dark') await p.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    const F = await p.$$eval('.la-mp path', (e) => e.map((x) => [x.classList.contains('hq'), getComputedStyle(x).fill])), hq = F.find((f) => f[0])[1]; ok(!F.some((f) => f[1] === 'rgb(0, 0, 0)') && F.filter((f) => f[1] === hq).length === 1, 'خريطة المقر ملوّنة ومقرها مميّز، ' + cs); }
  const js = fs.readdirSync(path.join(__dirname, '../dist/site/assets')).filter((f) => /\.js$/.test(f)); ok(js.length >= 2 && !js.some((f) => /\(\?<[=!]/.test(fs.readFileSync(path.join(__dirname, '../dist/site/assets', f), 'utf8'))), 'لا تعبير يعطّل آيفون القديم');
  ok((await rq.get(PUB + '/assets/pub.0000000000.js')).headers()['cache-control'] === 'no-store', 'الملف الغائب لا يُحفظ في جهاز الزائر');
  const bad = await rq.get(PUB + '/files/public/%E0%A4%A', { headers: { Accept: 'text/html' } }); ok(bad.status() === 503 && /غير متاح مؤقتًا/.test(await bad.text()), 'عند العطل صفحة اعتذار لا سطر برمجي');
  ok(!/memberOf/.test(await (await rq.get(PUB + '/association/451')).text()), 'لا وصف بالعضوية في بيانات محركات البحث');
  ok(!errs.length, 'لا أخطاء في المتصفح ' + errs.slice(0, 3).join(' | '));
  await b.close();
})().catch((e) => { console.log('FAIL ' + e.message); process.exit(1); });
