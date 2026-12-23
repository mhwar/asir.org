// رحلات الزائر: من يبحث عن جمعية، ومن يمثّلها، ومن يؤسس، ومن يدعم، والزائر الرسمي. كل رحلة تصل إلى غايتها على الجوال والحاسوب
// التشغيل: PUB = زائر (launch + SITE_MODE=public)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const PUB = process.env.PUB || 'http://127.0.0.1:8788';
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const AXE = (() => { for (const d of [process.env.AXE, path.join(__dirname, '../node_modules/axe-core/axe.min.js')]) if (d && fs.existsSync(d)) return fs.readFileSync(d, 'utf8'); return null; })();
const PAGES = ['', 'directory', 'news', 'news/event', 'news/agree', 'stories', 'library', 'about', 'governance', 'partners', 'brand', 'privacy', 'accessibility', 'read/x-n-kku-visit'];
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async (u, w = 390, o = {}) => { const p = await (await b.newContext({ viewport: { width: w, height: 844 }, ...o })).newPage(); p.setDefaultTimeout(8000); p.on('pageerror', (e) => errs.push(u + ': ' + e.message)); await p.goto(PUB + '/' + u); await p.waitForTimeout(900); return p; };
  const at = (p) => decodeURIComponent(p.url().replace(PUB, ''));

  const search = async () => {
    const p = await open(''), H = (q) => p.evaluate((q) => { const L = lhHit(q); return L ? L.map((a) => [a.n, a.gov, [a.grp, a.s1, a.s2].join(' ')]) : []; }, q);
    const all = (L, f) => L.length > 0 && L.every(f);
    ok(all(await H('بر ابها'), (x) => /بر/.test(x[0]) && (x[1] == 'أبها' || /أبها/.test(x[0]))), 'كلمتان بلا أل: بر ابها');
    ok(all(await H('تحفيظ القران بيشه'), (x) => /قر[آا]ن/.test(x[0] + x[2]) && /بيشة/.test(x[0] + x[1])), 'المجال مع المحافظة: تحفيظ القران بيشه');
    ok((await H('أيتام')).length == (await H('الأيتام')).length, 'أل التعريف لا تغيّر النتائج');
    const m = await H('مسنين'), k = await H('كبار السن'); ok(m.length > 0 && k.length > 0, 'المسنون وكبار السن ' + m.length + '، ' + k.length);
    ok((await H('٧٧١')).length == (await H('771')).length, 'الأرقام العربية في رقم الترخيص');
    const z = await H('أيتام'); ok(/يتام|يتيم/.test(z[0][0]), 'المطابق في الاسم أولًا');
    await p.fill('#lhQ', 'زقزوقيات'); ok(await p.isVisible('#lhSg a[href="#/directory"]') && await p.isVisible('#lhSg a[href="#/contact"]'), 'بلا نتائج: طريق إلى الدليل وإلى المجلس');
    await p.fill('#lhQ', 'أيتام'); const n = await p.evaluate(() => lhHit('أيتام').length); const sb = await p.locator('#lhSg').boundingBox(); ok(parseInt((await p.innerText('#lhSg .al')).match(/\d+/)) == n && await p.locator('#lhSg a:not(.al)').count() >= 4 && sb.y + sb.height < 844, 'النتائج بأسمائها في أول شاشة من الجوال'); await p.click('#lhSg .al'); await p.waitForTimeout(600);
    ok(at(p).includes('directory') && parseInt(await p.innerText('#altInfo b')) == n && await p.inputValue('#q2') == 'أيتام', 'عرض كل النتائج يفتح الدليل بالبحث نفسه ' + n);
    await p.context().close(); };

  const dir = async () => {
    const p = await open('directory'), N = async () => parseInt((await p.innerText('#altInfo')).match(/\d+/));
    ok(await p.locator('.dr').count() == 30 && await p.locator('.dr').first().getAttribute('href') != null, 'الدليل: ثلاثون صفًا، وكل صف رابط');
    const g = await p.evaluate(() => cnt(assoc, 'gov')[1][0]), f = await p.evaluate(() => cnt(assoc, 'grp')[0][0]);
    await p.selectOption('#dGov', g); await p.selectOption('#dGrp', f); await p.waitForTimeout(200);
    ok(await N() == await p.evaluate(([g, f]) => assoc.filter((a) => a.gov == g && a.grp == f).length, [g, f]), 'المحافظة والمجال معًا: ' + g + '، ' + f);
    await p.click('#dChips .clr'); await p.waitForTimeout(200); ok(await N() == await p.evaluate(() => assoc.length) && await p.inputValue('#dGov') == '', 'مسح الكل يعيد القوائم والعدد');
    await p.click('#amore'); ok(await p.locator('.dr').count() == 60 && await p.evaluate(() => document.activeElement.matches('.dr')), 'اعرض المزيد يضيف ثلاثين ويبقي التركيز');
    await p.locator('.dr').nth(40).scrollIntoViewIfNeeded(); await p.waitForTimeout(500); const y = await p.evaluate(() => scrollY), h = await p.locator('.dr').nth(40).getAttribute('href');
    await p.locator('.dr').nth(40).click(); await p.waitForTimeout(500); ok(at(p).endsWith(h.slice(1)) && await p.evaluate(() => scrollY) == 0, 'صفحة الجمعية تُفتح من أعلاها');
    await p.goBack(); await p.waitForTimeout(600); ok(y > 1000 && Math.abs(await p.evaluate(() => scrollY) - y) < 6, 'الرجوع يعيد إلى الصف نفسه ' + y);
    await p.fill('#q2', 'زقزوقيات'); await p.waitForTimeout(100); ok(await p.isVisible('.dr-0 h2'), 'بلا نتائج: رسالة واضحة'); await p.click('#dr0'); ok(await N() == await p.evaluate(() => assoc.length), 'امسح البحث والتصفية');
    await p.click('#dfOpen'); ok(await p.isVisible('#dfac'), 'خيارات أكثر'); await p.click('#dfClose'); ok(!(await p.isVisible('#dMapBtn')) && !(await p.isVisible('#dMap')), 'لا خريطة في دليل الزائر');
    await p.setViewportSize({ width: 1440, height: 900 }); await p.waitForTimeout(200); ok(await p.isVisible('#dfac') && !(await p.isVisible('#dfOpen')) && !(await p.isVisible('#dGov')), 'الشاشة الواسعة: لوح تصفية بجوار النتائج، بلا قوائم مكررة');
    const pick = async (k, i) => { const r = await p.evaluate(([k, i]) => { const e = document.querySelectorAll(`#dfBody [data-g=${k}] input`)[i]; return [e.value, +e.closest('label').querySelector('em').textContent]; }, [k, i]); await p.locator(`#dfBody [data-g=${k}] label >> nth=${i}`).click(); await p.waitForTimeout(150); return r; };
    const a1 = await pick('grp', 3); ok(await N() == a1[1], 'لوح التصفية: ' + a1); const a2 = await pick('gov', 0); ok(await N() == a2[1] && await p.evaluate(([x, y]) => altRows().every((a) => a.grp == x && a.gov == y), [a1[0], a2[0]]), 'ثم المحافظة بعددها ضمن المجال: ' + a2); await p.click('#dChips .clr'); await p.waitForTimeout(150); ok(await N() == await p.evaluate(() => assoc.length), 'مسح الكل من الرقاقات');
    await p.context().close(); };

  const ways = async () => {
    const p = await open('');
for (const [u, s] of [['update', '#svQ'], ['found', '#fdF'], ['partner', '#ptF']]) { await p.goto(PUB + '/?w=' + u); await p.waitForTimeout(500); await p.click('#burger'); await p.click('#nav a[href="#/services"]'); await p.waitForTimeout(500); const y = await p.locator('#lhServ .lh-sv a').first().boundingBox(); await p.click(`#lhServ a[href="#/${u}"]`); await p.waitForTimeout(400); ok(y.y < 500 && at(p).endsWith('#/' + u) && await p.isVisible(s), 'القائمة ثم الخدمات ثم ' + u); }
    for (const u of ['governance', 'partners']) { const r = await fetch(PUB + '/' + u); await p.goto(PUB + '/' + u); await p.waitForTimeout(700); const t = await p.evaluate((i) => document.getElementById(i).getBoundingClientRect().top, u == 'governance' ? 'governance' : 'hPartners'); ok(r.status == 200 && Math.abs(t) < 160, 'عنوان مباشر /' + u + ' ' + Math.round(t)); }
    await p.goto(PUB + '/?h=1'); await p.waitForTimeout(900); const H = await p.evaluate(() => document.body.scrollHeight); ok(H < 9400, 'طول الرئيسية على الجوال ' + H);
    await p.goto(PUB + '/stories'); await p.waitForTimeout(500); await p.locator('.sx').first().click(); await p.waitForTimeout(400); ok(at(p).includes('#/read/') && await p.locator('.ptools').count() == 0, 'القصة صفحة برابط، وأدوات النشر ليست للزائر');
    await p.context().close(); };

  const looks = async (w, dark) => {
    const p = await open('', w, { colorScheme: dark ? 'dark' : 'light' }), bad = [];
    for (const u of PAGES) { await p.goto(PUB + '/?v=' + encodeURIComponent(u) + '#/' + u); await p.waitForTimeout(500);
      const o = await p.evaluate(() => { const E = [...document.querySelectorAll('.page.on *')].filter((e) => e.checkVisibility() && !e.closest('svg')); const H = document.querySelectorAll('.page.on h1'), top = [...H].filter((e) => e.checkVisibility());
        return { h1: top.length, ov: document.documentElement.scrollWidth - innerWidth, tx: E.filter((e) => !e.matches('.lh-sr,.og,kbd') && [...e.childNodes].some((n) => n.nodeType == 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13.4).length, sm: E.filter((e) => e.matches('a,button,select') && getComputedStyle(e).display != 'inline' && e.getBoundingClientRect().height > 0 && e.getBoundingClientRect().height < 43.5).length }; });
      if (o.h1 != 1 || o.ov > 0 || o.tx || o.sm) bad.push((u || 'home') + ' ' + JSON.stringify(o));
      if (AXE && (w == 390 || w == 1440)) { await p.evaluate(AXE); const v = await p.evaluate(async () => (await axe.run(document.querySelector('.page.on'), { runOnly: ['wcag2a', 'wcag2aa'] })).violations.map((x) => x.id + ': ' + x.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | '))); if (v.length) bad.push((u || 'home') + ' axe ' + v.join(' ; ')); } }
    ok(!bad.length, 'عنوان واحد ونص ولمس مريحان وبلا تمرير أفقي: ' + w + (dark ? ' داكن' : '') + (bad.length ? '\n  ' + bad.join('\n  ') : '')); await p.context().close(); };

  await Promise.all([search(), dir(), ways(), looks(320), looks(390), looks(768), looks(1440), looks(390, 1), looks(1440, 1)].map((j) => j.catch((e) => ok(false, 'توقفت رحلة: ' + e.message.split('\n')[0]))));
  ok(!errs.length, 'بلا أخطاء في الصفحة ' + [...new Set(errs)].slice(0, 3)); await b.close();
})();
