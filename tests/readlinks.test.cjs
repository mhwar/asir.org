// رابط مستقل لكل خبر وفعالية وقصة: عنوانه وملخصه وصورته في بطاقة المشاركة، وفي خريطة الموقع، ولا تتسرب مسودة أو محذوف
// BASE = فريق (launch مع SITE_MODE=public)، والزائر يُقرأ من PUB (launch + public)
const { chromium } = require('playwright'), { pick } = require('../tools/readseed.cjs');
const BASE = process.env.BASE, PUB = process.env.PUB, ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const get = async (u) => { const r = await fetch(u, { redirect: 'manual' }); return { s: r.status, t: await r.text() }; };
const un = (s) => String(s || '').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const meta = (h, k) => un((h.match(new RegExp(`<meta (?:property|name)="${k}" content="([^"]*)"`)) || [])[1]);
(async () => {
  const seedMod = await import('../worker/src/readseed.js').catch(async () => { const fs = require('fs'), t = fs.readFileSync(__dirname + '/../worker/src/readseed.js', 'utf8'); return { READ_SEED: new Function(t.replace('export const READ_SEED =', 'return'))() }; });
  const b = await chromium.launch(), errs = [], p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); p.on('pageerror', (e) => errs.push(e.message));

  // 1) ما يعرفه الخادم يطابق ما في الموقع
  await p.goto(PUB + '/'); await p.waitForFunction(() => typeof CT != 'undefined'); const live = await p.evaluate(pick);
  ok(JSON.stringify(live) == JSON.stringify(seedMod.READ_SEED), `المحتوى المرجعي متطابق (${Object.keys(live).length})، وإلا شغّل tools/readseed.cjs`);

  // 2) بطاقة المشاركة للأنواع الثلاثة
  for (const type of ['news', 'event', 'story', 'agree']) { const [id, x] = Object.entries(live).find(([, v]) => v.type == type && v.img); const r = await get(PUB + '/read/' + id), ld = JSON.parse(r.t.match(/application\/ld\+json">(.*?)<\/script>/)[1])['@graph'];
    ok(r.s == 200 && meta(r.t, 'og:title').startsWith(x.t) && meta(r.t, 'og:description') == (x.lead || x.t) && meta(r.t, 'og:image').endsWith(x.img) && meta(r.t, 'twitter:image').endsWith(x.img) && !/og:image:width/.test(r.t) && r.t.includes(`canonical" href="${PUB}/read/${id}"`) && ld.length == 3, `${type}: عنوان وملخص وصورة وبيانات منظمة`); }
  const none = await get(PUB + '/read/no-such-item'); ok(none.s == 404 && /المحتوى غير متاح/.test(meta(none.t, 'og:title')), 'رابط غير موجود ← 404');
  const map = await get(PUB + '/sitemap.xml'); ok(Object.keys(live).every((id) => map.t.includes(`/read/${id}<`)), 'خريطة الموقع تضم كل المنشور');

  // 3) الرابط يفتح الخبر نفسه، وزر النسخ يعطيه من أي صفحة
  const id = Object.keys(live).find((k) => live[k].type == 'news'); await p.goto(PUB + '/read/' + id); await p.waitForTimeout(900);
  ok((await p.textContent('#readPg h1')).includes(live[id].t.slice(0, 20)) && (await p.title()).startsWith(live[id].t.slice(0, 20)), 'الرابط النظيف يفتح الخبر');
  ok(await p.evaluate(() => document.querySelector('#readPg [data-copy]').dataset.copy) == `${PUB}/read/${id}`, 'زر النسخ يعطي الرابط النظيف');
  await p.goto(PUB + '/association/553'); await p.waitForTimeout(700); ok(await p.evaluate((i) => ctUrl(ctFind(i)), id) == `${PUB}/read/${id}`, 'والرابط صحيح ولو فُتح من صفحة جمعية');
  for (const [u, t] of [['/privacy', 'سياسة الخصوصية'], ['/accessibility', 'بيان إمكانية الوصول'], ['/stories', 'قصص أثر']]) { await p.goto(PUB + u); await p.waitForTimeout(500); ok((await p.title()).startsWith(t), 'عنوان الصفحة ' + u + ': ' + await p.title()); }

  // 4) مسودة ومنشور ومحذوف ومخفي: الخادم لا يعرض إلا المنشور، حتى لعضو الفريق
  const [hid, del] = Object.keys(live).filter((k) => k.startsWith('x-')).slice(0, 2), T = await (await b.newContext()).newPage(); T.on('pageerror', (e) => errs.push(e.message));
  await T.goto(BASE + '/#/admin/content?tab=studio'); await T.waitForFunction(() => typeof ctSave == 'function' && document.body.classList.contains('inadmin')); await T.waitForTimeout(800);
  await T.evaluate(async ([hid, del]) => { const n = (id, o) => Object.assign({ id, type: 'news', st: 'pub', t: 'خبر', c: 'المجلس', k: '', dt: '', lead: '', body: '', imgs: [], aid: null, as: [], m: [], pt: [], ch: '', so: '', src: '', url: '', when: '2026-12-01' }, o);
    CT.unshift(n('ctest-pub', { t: 'خبر منشور "بين علامتين" <b>', lead: 'ملخص منشور' }), n('ctest-draft', { st: 'draft', t: 'عنوان سري للمسودة', lead: 'ملخص سري' })); CT.find((x) => x.id == hid).st = 'draft'; CT = CT.filter((x) => x.id != del); CT_DEL.push(del); await ctSave(); }, [hid, del]); await T.waitForTimeout(1200);
  let r = await get(BASE + '/read/ctest-pub'); ok(r.s == 200 && meta(r.t, 'og:title').startsWith('خبر منشور "بين علامتين" <b>') && meta(r.t, 'og:description') == 'ملخص منشور' && /pwa\/og\.png$/.test(meta(r.t, 'og:image')) && !r.t.split('<script')[0].includes('<b>'), 'خبر جديد بلا صورة: بطاقته صحيحة وعنوانه آمن');
  r = await get(BASE + '/read/ctest-draft'); ok(r.s == 404 && !/سري/.test(r.t.slice(0, r.t.indexOf('</head>')).replace(/<script(?! type="application\/ld)[\s\S]*?<\/script>/g, '')), 'المسودة لا تظهر في البطاقة');
  ok((await get(BASE + '/read/' + hid)).s == 404 && (await get(BASE + '/read/' + del)).s == 404, 'المخفي والمحذوف ← 404');
  r = await get(BASE + '/sitemap.xml'); if (r.s == 200) ok(r.t.includes('/read/ctest-pub<') && ![`ctest-draft`, hid, del].some((x) => r.t.includes(`/read/${x}<`)), 'خريطة الموقع: المنشور فقط');
  ok(!errs.length, 'بلا أخطاء ' + errs.slice(0, 3)); await b.close();
})().catch((e) => { console.error('FAIL ' + e.message); process.exit(1); });
