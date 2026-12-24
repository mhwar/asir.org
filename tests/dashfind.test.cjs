// بحث اللوحة (EDITION=launch): الجمعية تفتح ملفها مباشرة، والصفحات بأسماء القائمة، ولا أثر للنافذة القديمة
// التشغيل: BASE = فريق (launch) على قاعدة محلية تجريبية
const { chromium } = require('playwright');
const BASE = process.env.BASE, ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(), errs = [];
  for (const [w, h] of [[1300, 850], [390, 844]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 700 })).newPage(); p.setDefaultTimeout(8000); p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(BASE + '/admin'); await p.waitForSelector('#jsq'); await p.waitForTimeout(1200);
    const find = async (q) => { if (!await p.$('#cmdk')) await p.click('#jsq'); await p.fill('#cmdq', q); await p.waitForTimeout(120); return p.evaluate(() => CMD.items.map((i) => i.g + ':' + (i.more ? 'more' : i.t))); };
    const A = await p.evaluate(() => { const o = DB.find((x) => !x.closed && String(x.lic).length === 3); return { id: o.id, lic: String(o.lic), n: o.n }; });
    ok((await find(A.lic))[0] === 'as:' + A.n, w + ' رقم الترخيص المطابق أول نتيجة'); await p.keyboard.press('Enter'); await p.waitForSelector('.lfs');
    ok(p.url().endsWith('#/admin/assoc-' + A.id) && !await p.evaluate(() => $('#adrawer').classList.contains('on')), w + ' تفتح ملف الجمعية لا النافذة القديمة');
    await p.goBack(); await p.waitForTimeout(500); ok(/admin\/home/.test(p.url()) && !await p.$('.lfs'), w + ' والرجوع يعيد إلى الصفحة السابقة');
    for (const [q, t] of [['خبر', 'pg:الأخبار والقصص'], ['الرسائل', 'pg:الرسائل'], ['الروابط', 'pg:الروابط المرسلة'], ['مستخدم', 'pg:المستخدمون'], ['الوثائق', 'pg:الوثائق']]) { const L = await find(q); ok(L.includes(t), w + ` «${q}» يجد الصفحة ` + L.slice(0, 3).join(' | ')); }
    ok((await find('خبر'))[0] === 'pg:الأخبار والقصص', w + ' «خبر» يبدأ بصفحته');
    ok((await find('الرسائل'))[0] === 'pg:الرسائل', w + ' اسم الصفحة يسبق غيره'); await p.keyboard.press('Enter'); await p.waitForTimeout(500); ok(await p.evaluate(() => ADM.mod === 'inbox'), w + ' والصفحة تفتح');
    await find('تحفيظ'); const n = await p.evaluate(() => DB.filter((o) => !o.closed && nz([o.n, o.gov, o.lic, o.grp].join(' ')).includes('تحفيظ')).length); await p.click('.cmdk-o.more'); await p.waitForTimeout(700);
    ok(await p.evaluate(() => ADM.mod === 'directory' && ADM.dir.q === 'تحفيظ' && ADM.lf.ids.length > 6) && n > 6, w + ' كل النتائج تفتح في السجل');
    const E = await find(''); ok(E[0] === 'rc:الرسائل' && E.includes('rc:' + A.n) && E.includes('act:أضف خبرًا'), w + ' الأخيرة أولًا ' + E.join(' | '));
    const all = await p.evaluate(() => { const S = new Set(); for (const q of ['', 'ا', 'ل', 'م', 'ر']) dsFind(q).forEach((i) => i.g === 'pg' && S.add(i.t)); return [...S]; }), nav = await p.evaluate(() => DS_NAV.flatMap((d) => d.p.map((x) => x[2])));
    ok(all.length && all.every((t) => nav.includes(t)) && !/شراكة|قرار/.test(await p.getAttribute('#cmdq', 'placeholder')), w + ' لا يذكر البحث إلا ما في اللوحة');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#cmdk .cmdk-o,#cmdk .cmdk-x')].every((x) => x.getBoundingClientRect().height >= 43.5)), w + ' يناسب الشاشة ومساحات اللمس');
    if (process.env.AXE) { await p.addScriptTag({ path: process.env.AXE }); const v = await p.evaluate(async () => (await axe.run('#cmdk', { runOnly: ['wcag2a', 'wcag2aa'] })).violations.map((x) => x.id + ' ' + x.nodes[0].html.slice(0, 90))); ok(!v.length, w + ' إتاحة الوصول ' + v.join(' | ')); }
    if (process.env.SHOT) { await find(A.lic); await p.screenshot({ path: `${process.env.SHOT}/find-${w}.png` }); await find('خبر'); await p.screenshot({ path: `${process.env.SHOT}/find2-${w}.png` }); await find(''); await p.screenshot({ path: `${process.env.SHOT}/find3-${w}.png` }); }
    // رابط قديم محفوظ للنافذة يفتح الملف، والرجوع لا يعلق
    await p.keyboard.press('Escape'); await p.goto('about:blank'); await p.goto(BASE + '/#/admin/home?open=as:' + A.id); await p.waitForSelector('.lfs'); await p.waitForTimeout(400); ok(p.url().endsWith('assoc-' + A.id) && !await p.evaluate(() => $('#adrawer').classList.contains('on')), w + ' الرابط القديم للنافذة يفتح الملف');
    await p.goBack(); await p.waitForTimeout(500); ok(!/assoc-/.test(p.url()), w + ' والرجوع منه لا يعلق'); await p.context().close();
  }
  ok(!errs.length, 'بلا أخطاء ' + errs.join(' | ')); await b.close();
})().catch((e) => { console.error('FAIL ' + e.message); process.exit(1); });
