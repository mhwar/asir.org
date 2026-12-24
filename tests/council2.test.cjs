// القرارات والشراكات في باب «المجلس»، وامتلاء عرض الشاشة في اللوحة كلها، وما لا يصل الزائر من سجل الشراكات
// التشغيل: BASE = فريق (launch)، PUB = زائر. AXE اختياري
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const BASE = process.env.BASE, PUB = process.env.PUB, ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(), errs = [];
  const page = async (o = {}) => { const c = await b.newContext({ viewport: { width: 1440, height: 900 }, ...o }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); return p; };
  const p = await page(), wait = (n = 350) => p.waitForTimeout(n), txt = (s) => p.evaluate((s) => document.querySelector(s).innerText, s);
  const fill = async (o) => { for (const [k, v] of Object.entries(o)) { const s = '#modal #ff_' + k; if (await p.locator(s).evaluate((e) => e.tagName) == 'SELECT') await p.selectOption(s, v); else await p.fill(s, v); } };
  const save = async () => { await p.click('#modal [type=submit]'); await wait(); }, er = () => p.locator('#modal.on .er').count();
  const open = async (h) => { await p.goto(BASE + '/#/admin/' + h); await p.waitForSelector('.dsx .ds-tabs'); await wait(600); };
  await open('decisions'); await p.evaluate(() => { window.__noConfirm = true; DECX = []; renderAdmin(); }); await wait();

  // 1) القرارات
  await p.click('.ds-none .pri'); await wait(); await save(); ok(await er() == 1, 'نص القرار مطلوب');
  await fill({ d: 'قرار <b>الاختبار</b>', on: '2099-01-01' }); await save(); ok(await er() == 1, 'لا يُسجّل قرار بتاريخ لم يأتِ');
  await fill({ on: '2025-02-10', due: '2025-01-01' }); await save(); ok(await er() == 1, 'الموعد لا يسبق القرار');
  await fill({ due: '2025-03-01', o: 'منسق الاختبار', tk: 'مهمة أولى\nمهمة ثانية' }); await save();
  let t = await txt('.cq-l'); ok(/<b>الاختبار/.test(t) && /فات موعده/.test(t) && /0 من 2/.test(t) && /مجلس الإدارة، 10 فبراير 2025/.test(t), 'السطر يحمل المصدر والمسؤول والمهام والموعد الفائت');
  await p.click('[data-qo]'); await wait(); await p.click('#modal [data-tk="0"]'); ok(await p.inputValue('#cqS') == 'قيد التنفيذ', 'إنجاز مهمة ينقل القرار إلى التنفيذ'); await p.fill('#cqN', 'ملاحظة القرار'); await save();
  await p.click('[data-qo]'); await wait(); ok(/ملاحظة القرار/.test(await txt('.dp-lg')), 'سجل القرار يحمل الملاحظة'); await p.click('#modal [data-ed]'); await wait(); await fill({ tk: 'مهمة ثالثة\nمهمة أولى' }); await save();
  ok(await p.evaluate(() => DECX[0].tasks.map((t) => t.t + t.done).join()) == 'مهمة ثالثةfalse,مهمة أولىtrue', 'تعديل المهام يبقي المنجز');
  await p.evaluate(() => goMod('home')); await wait(500); ok(/قرار واحد فات موعده/.test(await txt('.ds-q')), '«اليوم» يذكّر بالقرار المتأخر');
  await p.evaluate(() => { window.print = () => {}; cqRep(); }); await wait(800); ok(await p.evaluate(() => /قرار <b>الاختبار/.test((document.querySelector('#rptDoc') || {}).textContent)), 'تقرير القرارات للاجتماع'); await p.evaluate(() => closeAll());
  await wait(1500); await open('decisions?f='); await p.reload(); await p.waitForSelector('.cq-l'); ok(/منسق الاختبار/.test(await txt('.cq-l')), 'القرار محفوظ بعد التحديث، والتصفية من الرابط');
  await p.click('[data-qo]'); await wait(); await p.click('#modal [data-tk="0"]'); ok(await p.inputValue('#cqS') == 'منفّذ', 'اكتمال المهام يعني تنفيذ القرار'); await save(); ok(/منفّذ/.test(await txt('.cq-l .pill2')), 'القرار المنفّذ لا يُعد متأخرًا');

  // 2) الشراكات
  await p.click('.ds-tabs [data-dpg="partners|"]'); await wait(500); const n0 = await p.locator('.cr-l li').count(); ok(n0 > 30 && await p.locator('.cr-d').count() == 1, 'سجل الشراكات كاملًا، والجهة المكررة منبّه عليها');
  await p.click('[data-rm]'); await p.click('#askd button:has-text("ادمج")'); await wait(1800); const n1 = await p.locator('.cr-l li').count(); await p.reload(); await p.waitForSelector('.cr-l'); await wait(500);
  ok(n1 < n0 && await p.locator('.cr-l li').count() == n1 && !await p.locator('.cr-d').count(), 'دمج المكرر يثبت بعد التحديث');
  await p.click('.ds-hd .pri, [onclick="crEd()"]'); await wait(); await fill({ n: 'منافذ السعودية' }); await save(); ok(await er() == 1, 'الجهة المسجّلة لا تُكرر');
  await fill({ n: 'جهة الاختبار الظاهرة', from: '2025-01-01', to: '2024-01-01' }); await save(); ok(await er() == 1, 'النهاية لا تسبق البداية');
  await fill({ to: '2025-06-01', url: 'example' }); await save(); ok(await er() == 1, 'رابط الاتفاقية كامل'); await fill({ url: 'https://example.test/a.pdf', cn: 'اسم الممثل السري', cm: '0500000001', ce: 'rep@example.test', notes: 'ملاحظة داخلية سرية', ob: 'التزام الاختبار', goal: 'هدف داخلي' }); await p.click('#modal [name=show]'); await save();
  t = await txt('.cr-l li'); ok(/جهة الاختبار الظاهرة/.test(t) && /انتهت مدتها/.test(t), 'الشراكة المنتهية مدتها أول القائمة');
  await p.click('.cr-l [data-ro]'); await wait(); t = await txt('#modal'); ok(!/الممثل السري|0500000001/.test(t) && /التزام الاختبار/.test(t), 'ممثل الجهة مخفي حتى تُظهر بيانات الأشخاص'); await p.click('#modal [data-ed]'); await wait(); ok(!await p.locator('#ff_cn').count(), 'والتعديل لا يكشفه'); await save(); ok(await p.evaluate(() => PARTNERS[0].cont.n) == 'اسم الممثل السري', 'ولا يفقده');
  await p.click('.cr-l [data-ro]'); await wait(); await p.click('#modal [data-tk="0"]'); await p.fill('#crD', '2025-02-01'); await save(); ok(await p.evaluate(() => PARTNERS[0].obl[0].done && PARTNERS[0].next == '2025-02-01'), 'إنجاز الالتزام وموعد المتابعة');
  await p.fill('#crQ', 'لا يوجد هذا'); await wait(500); await p.click('[data-rx]'); await wait(); ok(await p.locator('.cr-l li').count() == n1 + 1, 'بحث بلا نتيجة ثم مسح التصفية');
  // إخفاء جهة ثم ما يصل الزائر
  const hid = await p.evaluate(() => { const x = PARTNERS.find((z) => z.show && z.id != PARTNERS[0].id); document.querySelector(`[data-rs="${x.id}"]`).click(); return x.n; }); await wait(1800);
  const st = await import(path.resolve(__dirname, '../worker/src/state.js')), raw = await p.evaluate(() => JSON.stringify(PARTNERS)), row = (v, k = 'asirPartners') => ({ all: async () => ({ results: [{ key: k, value: v, version: 1 }] }) });
  const read = async (ed, user, v, k) => (await st.readState({ EDITION: ed, DB: { prepare: () => row(v, k) } }, user))[k || 'asirPartners'];
  for (const ed of ['launch', 'lab']) { const s = (await read(ed, null, raw)).value; ok(!/السري|0500000001|rep@|سرية|هدف داخلي|التزام|example\.test/.test(s) && !s.includes(hid) && /جهة الاختبار الظاهرة/.test(s), `الزائر (${ed}): اسم الجهة الظاهرة فقط، بلا ممثلها وملاحظاتها، وبلا الجهات المخفية`); }
  const u = (perms) => ({ role: 'r', perms: new Map(Object.entries(perms)) }), D = '[{"id":"m1","d":"قرار"}]';
  ok(!(await read('launch', null, D, 'asirDecX')) && !(await read('launch', u({ content: 'write' }), D, 'asirDecX')) && !!(await read('launch', u({ board: 'read' }), D, 'asirDecX')) && !(await read('lab', u({ board: 'read' }), D, 'asirDecX')), 'القرارات لمن له باب «المجلس» فقط، والمختبر كما كان');
  const wr = async (ed, perms) => st.writeState({ EDITION: ed, DB: { prepare: () => ({ bind: () => ({ first: async () => null, run: async () => ({ meta: { changes: 1 } }) }) }) } }, u(perms), 'asirDecX', { value: '[]', version: 0 }).then(() => 1, (e) => 0);
  ok(await wr('launch', { board: 'write' }) && !await wr('launch', { board: 'read' }) && !await wr('lab', { board: 'write' }), 'الحفظ يتبع مستوى «المجلس» في الإطلاق');
  const role = (P) => p.evaluate((P) => { const o = SESSION.perms; SESSION.perms = P; const r = ['decisions', 'partners'].map((m) => { goMod(m); return ADM.mod == m ? (document.querySelector('.jpage .pri,.ds-ph .pri,[onclick="cqEd()"],[onclick="crEd()"]') ? 'يعدّل' : 'يطّلع') : 'لا'; }).join('، '); SESSION.perms = o; return r; }, P);
  const R = [await role({ home: 'read', partners: 'write' }), await role({ home: 'read', board: 'read' }), await role({ home: 'read', board: 'write' })]; ok(R.join('|') == 'لا، لا|يطّلع، يطّلع|يعدّل، يعدّل', 'الواجهة تتبع الجدول: ' + R.join(' | '));
  const vp = await page(); await vp.goto(PUB + '/'); await vp.waitForTimeout(1200); ok(await vp.evaluate(() => PARTNERS.length > 30 && typeof cqEd == 'undefined'), 'شركاء الأثر يظهرون للزائر، ولا تصله أدوات المجلس'); await vp.close();

  // ما جُلب من المنشور: روابط الأنظمة الرسمية (ولا يُستبدل ما أضافه الفريق)، وخبر الاتفاقية في سجل الشريك، وأخبار اللجنة في صفحتها
  const v2 = await page(); await v2.goto(PUB + '/'); await v2.waitForTimeout(1200); ok(await v2.evaluate(() => docPub().filter((d) => /^https:\/\/(laws\.boe|www\.uqn)\.gov\.sa\//.test(d.url)).length == 3), 'الأنظمة الثلاثة بروابطها الرسمية للزائر');
  const dl = await page(); await dl.addInitScript(() => localStorage.setItem('asirDocs', JSON.stringify({ v: 1, list: [{ id: 'a', n: 'لائحة مجلس الجمعيات الأهلية', cat: 'law', vis: 'public', url: '' }, { id: 'b', n: 'نظام الجمعيات والمؤسسات الأهلية', cat: 'law', vis: 'public', url: 'https://example.test/mine' }] })));
  await dl.goto(PUB + '/'); await dl.waitForTimeout(1200); const du = await dl.evaluate(() => DOCS.list.map((d) => d.url)); ok(/uqn\.gov\.sa/.test(du[0]) && du[1] == 'https://example.test/mine', 'القائمة المحفوظة تُكمَّل، ورابط الفريق يبقى');
  const tm = await page(); await tm.goto(BASE + '/#/admin/partners'); await tm.waitForSelector('.cr-l'); await tm.waitForTimeout(500);
  const tk = await tm.evaluate(() => { const x = PARTNERS.find((z) => /تراحم/.test(z.n)); crOpen(x.id); return document.querySelector('#modal').innerText; }); ok(/عن الاتفاقية/.test(tk) && /مذكرة تفاهم مع لجنة «تراحم»/.test(tk), 'سجل الشريك يحمل خبر اتفاقيته');
  const nw = await tm.evaluate(() => { closeAll(); return dcList().map((c) => [c.n, dcNews(c).map((x) => x.id).join()]).filter((x) => x[1]).join('|'); }); ok(/بلقرن,x-ev-belqarn/.test(nw) && /رجال ألمع,x-ev-volday/.test(nw) && nw.split('|').length == 2, 'أخبار اللجنة في صفحة لجنتها فقط');
  await tm.evaluate(() => { goMod('subc'); ADM.sc = dcList().find((c) => c.n == 'بلقرن').id; renderAdmin(); }); await tm.waitForTimeout(400); ok(await tm.locator('#dcN').count() == 1 && /\/read\/x-ev-belqarn/.test(await tm.getAttribute('.dc-t a', 'href')), 'خبر اللجنة يفتح صفحته في الموقع');

  // 3) العرض: كل صفحات اللوحة تملأ الشاشة، بلا خروج ولا نص صغير، وفحص الوصول للصفحتين
  const axe = process.env.AXE && fs.readFileSync(process.env.AXE, 'utf8'), bad = [], seed = await p.evaluate(() => JSON.stringify([DECX, PARTNERS]));
  await Promise.all([[3440, 'light'], [2560, 'light'], [1920, 'dark'], [1440, 'light'], [390, 'light'], [390, 'dark']].map(async ([w, th]) => { const q = await page({ viewport: { width: w, height: 1000 } }); await q.goto(BASE + '/#/admin/decisions'); await q.waitForSelector('.dsx .ds-tabs'); await q.waitForTimeout(500); if (axe) await q.evaluate(axe);
    await q.evaluate(([s, th]) => { [DECX, PARTNERS] = JSON.parse(s); DECX.push({ ...DECX[0], id: 'm2', st: 'معتمد', o: '' }); ADM.cq.f = ''; applyPref(th); }, [seed, th]);
    for (const m of ['decisions', 'partners', 'cqOpen', 'cqEd', 'crOpen', 'crEd', ...(w > 1000 ? ['home', 'directory', 'updates', 'inbox', 'content', 'gaps', 'plan', 'subc', 'board', 'docs', 'users', 'roles', 'settings', 'policy', 'audit'] : [])]) {
      const dlg = /^c[qr]/.test(m); await q.evaluate(([m, dlg]) => { closeAll(); if (dlg) window.eval(m)(m[1] == 'q' ? 'm2' : PARTNERS[0].id); else dsGo(m); }, [m, dlg]); await q.waitForTimeout(400);
      const o = await q.evaluate(async ([dlg, deep]) => { await Promise.all(document.getAnimations().filter((x) => x.effect.getComputedTiming().endTime < 5000).map((x) => x.finished.catch(() => 0))); const T = dlg ? document.querySelector('#modal') : document.querySelector('.jpage'), vis = (e) => e.checkVisibility({ checkOpacity: true }), side = document.querySelector('.ds-side').offsetWidth, c = document.querySelector('.acontent').getBoundingClientRect();
        return { ov: document.documentElement.scrollWidth - innerWidth, fill: dlg ? 1 : c.width / (innerWidth - side), sm: deep ? [...T.querySelectorAll('*')].filter((e) => vis(e) && !e.closest('.ptile') && [...e.childNodes].some((n) => n.nodeType == 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13).map((e) => e.className || e.tagName).slice(0, 2) : [],
          ax: window.axe && deep ? (await axe.run(T, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((v) => v.id + ' ' + v.nodes[0].target + ' ' + (v.nodes[0].any[0] || {}).message) : [] }; }, [dlg, /^(decisions|partners|c[qr])/.test(m) && w < 2000]);
      if (o.ov > 0 || o.fill < 0.9 || o.sm.length || o.ax.length) bad.push(`${w} ${th} ${m}: ${JSON.stringify(o)}`); } await q.close(); }));
  ok(!bad.length, 'المحتوى يملأ 90٪ من العرض على الأقل من 390 إلى 3440 ' + bad.join('\n     '));
  // حذف شريك من القائمة الأصلية يبقى بعد التحديث
  await open('partners'); const dn = await p.evaluate(() => { const x = PARTNERS.find((z) => PDEF.some((d) => d.id == z.id)); crEd(x.id); return x.n; }); await wait(); await p.click('#modal button:has-text("احذف الشراكة")'); await wait(200); await p.click('#askd button:has-text("حذف")'); await wait(1800);
  await p.reload(); await p.waitForSelector('.cr-l'); await wait(500); ok(!(await txt('.cr-l')).includes(dn) && await p.evaluate(() => PARTNERS.length > 30), 'حذف شريك أصلي يثبت بعد التحديث');
  await p.evaluate(() => { DECX = []; SS('asirDecX', DECX); PARTNERS = PDEF.map((x) => ({ ...x })); savePartners(); }); await wait(1500);
  ok(!errs.length, 'بلا أخطاء ' + errs.slice(0, 3)); await b.close();
})().catch((e) => { console.error('FAIL ' + e.message); process.exit(1); });
