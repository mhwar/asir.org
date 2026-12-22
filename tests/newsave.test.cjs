// حفظ الأخبار: لا نجاح قبل التأكيد، ولا ضياع عند انتهاء الجلسة أو التعارض، ولا مسودات للزائر، والمحذوف يبقى محذوفاً، والإعلان يصل للزائر
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8787';
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async (path = '/#/admin/content?tab=studio', base = BASE) => { const c = await b.newContext({ viewport: { width: 1440, height: 900 } }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(base + path); await p.waitForFunction(() => typeof CT != 'undefined' && document.body.classList.contains('routed')); await p.waitForTimeout(500); return p; };
  const server = async (p) => p.evaluate(async () => { const s = (await (await fetch('/api/state')).json()).data.asirContent; return s ? JSON.parse(s.value) : null; });
  const toast = (p) => p.evaluate(() => { const t = document.getElementById('toast'); return t.classList.contains('on') ? t.textContent : ''; });
  const write = async (p, title, o = {}) => { await p.click('#csNew'); await p.click('[data-csn=news]'); await p.fill('#csF input[name=t]', title); await p.fill('#csF textarea[name=lead]', o.lead || 'ملخص الاختبار'); if (o.when && await p.locator('#csF input[name=when]').isVisible()) await p.fill('#csF input[name=when]', o.when); };

  // 1) النجاح بعد التأكيد فقط
  const A = await open();
  let release; const gate = new Promise((r) => { release = r; });
  await A.route('**/api/state/asirContent', async (r) => { if (r.request().method() == 'PUT') await gate; await r.continue(); });
  await write(A, 'خبر التأكيد', { when: '2026-12-01' });
  await A.click('#csPub'); await A.waitForTimeout(1200);
  ok(!/نُشر/.test(await toast(A)) && await A.locator('#csPub').isDisabled(), '1 لا رسالة نجاح قبل رد قاعدة البيانات');
  release(); await A.waitForFunction(() => /نُشر/.test(document.getElementById('toast').textContent), null, { timeout: 5000 }); await A.waitForTimeout(900); if (await A.locator('#csBack').count()) await A.click('#csBack');
  ok((await server(A)).items.some((x) => x.t == 'خبر التأكيد' && x.st == 'pub'), '1 وصل إلى قاعدة البيانات ثم ظهرت الرسالة');
  ok(await A.evaluate(() => !localStorage.getItem('asirCtDraft')), '1 تُمسح مسودة الجهاز بعد التأكيد');
  await A.unroute('**/api/state/asirContent');
  const ord = await A.evaluate(() => { const n = CT.filter((x) => x.type == 'news'), i = n.findIndex((x) => x.t == 'خبر التأكيد'); return [i, n[i + 1] && n[i + 1].when <= '2026-12-01', i == 0 || n[i - 1].when > '2026-12-01']; });
  ok(ord[1] && ord[2], '1 الخبر الجديد في موضعه حسب التاريخ ' + JSON.stringify(ord));

  // 2) انتهاء الجلسة: التعديل يبقى ثم يُحفظ عند عودتها
  let dead = true;
  await A.route('**/api/state/asirContent', (r) => (dead && r.request().method() == 'PUT' ? r.fulfill({ status: 401, contentType: 'application/json', body: '{"error":{"code":"unauthenticated"}}' }) : r.continue()));
  await write(A, 'خبر الجلسة المنتهية'); await A.click('#csPub'); await A.waitForTimeout(1500);
  ok(await A.evaluate(() => !!document.querySelector('#csF') && document.querySelector('#csF input[name=t]').value == 'خبر الجلسة المنتهية'), '2 المحرر باقٍ بما كُتب');
  ok(await A.evaluate(() => !!SYNC.pend.asirContent && !!localStorage.getItem('asirCtDraft')), '2 التعديل معلّق ولم يُحذف');
  dead = false; await A.evaluate(() => dispatchEvent(new Event('focus'))); await A.waitForTimeout(1500);
  ok((await server(A)).items.some((x) => x.t == 'خبر الجلسة المنتهية'), '2 حُفظ تلقائياً عند عودة الجلسة');
  await A.unroute('**/api/state/asirContent');

  // 3) التعارض: عضوان يعدّلان في الوقت نفسه
  const B = await open(), C = await open();
  await B.evaluate(() => { const x = CT.find((z) => z.t == 'خبر التأكيد'); x.lead = 'ملخص من العضو ب'; return ctSave(); });
  await C.evaluate(() => { const x = CT.find((z) => z.t == 'خبر التأكيد'); x.home = true; const y = CT.find((z) => z.type == 'event'); y.place = 'مكان من العضو ج'; return ctSave(); });
  await C.waitForTimeout(1500);
  let S = await server(A), m = S.items.find((x) => x.t == 'خبر التأكيد');
  ok(m.lead == 'ملخص من العضو ب' && m.home === true && S.items.some((x) => x.place == 'مكان من العضو ج'), '3 دُمج تعديلا العضوين ولم يضع أيهما');
  const D = await open(), E = await open();
  await D.evaluate(() => { CT.find((z) => z.t == 'خبر التأكيد').body = 'نص د'; return ctSave(); });
  await E.evaluate(() => { CT.find((z) => z.t == 'خبر التأكيد').body = 'نص هـ'; return ctSave(); }); await E.waitForTimeout(1500);
  S = await server(A);
  ok(S.items.some((x) => x.t == 'خبر التأكيد' && x.body == 'نص د') && S.items.some((x) => /نسختي/.test(x.t) && x.body == 'نص هـ' && x.st == 'draft'), '3 تعديل الحقل نفسه: بقيت الأولى وحُفظت الثانية مسودة');

  // 4) المسودة لا تصل إلى الزائر
  const F = await open();
  await write(F, 'مسودة سرية للاختبار'); await F.click('#csDraft'); await F.waitForTimeout(1500);
  const seeded = await F.evaluate(async () => { const x = CT.find((z) => z.id.startsWith('x-') && z.st == 'pub' && z.type == 'news'); x.st = 'draft'; await ctSave(); return { id: x.id, t: x.t }; });
  const proj = await F.evaluate(async () => (await (await fetch('/api/state')).json()).data.asirContent.value);
  const { STATE_KEYS } = await import('../worker/src/state.js');
  const spec = STATE_KEYS.asirContent, out = spec.pub ? spec.pub(JSON.parse(proj)) : JSON.parse(proj);
  ok(!JSON.stringify(out).includes('مسودة سرية للاختبار') && !out.items.some((x) => x.id == seeded.id || x.st != 'pub'), '4 إسقاط الزائر بلا مسودات');
  ok((out.del || []).includes(seeded.id), '4 المسودة المرجعية لا تعود منشورة من نسخة الكود');

  // 5) صورة محذوفة من عنصر مرجعي تبقى محذوفة بعد إعادة التحميل
  const id = await F.evaluate(async () => { const x = CT.find((z) => CT_ADD.some((d) => d.id == z.id && (d.imgs || []).length) && z.st == 'pub'); x.imgs = []; await ctSave(); return x.id; });
  const G = await open();
  ok(await G.evaluate((i) => CT.find((x) => x.id == i).imgs.length == 0, id), '5 الصور المحذوفة لا تعود');
  const n = await G.evaluate(async () => { const x = CT.find((z) => z.id.startsWith('x-')); CT.splice(CT.indexOf(x), 1); CT_DEL.push(x.id); await ctSave(); return x.id; });
  ok(await (await open()).evaluate((i) => !CT.some((x) => x.id == i), n), '5 العنصر المحذوف لا يعود');

  // 6) شريط الإعلان يُحفظ ويصل للزائر، ولا يصل وهو متوقف
  await G.evaluate(() => { ADM.content = 'ann'; renderAdmin(); }); await G.fill('#annT', 'إعلان اختبار للزوار'); await G.click('#annOn'); await G.waitForTimeout(1500);
  const H = await open('/'); await H.waitForTimeout(300);
  ok(await H.evaluate(() => (document.querySelector('#annbar') || {}).textContent.includes('إعلان اختبار للزوار')), '6 الشريط يظهر في الصفحة الرئيسية من قاعدة البيانات');
  await G.click('#annOff'); await G.waitForTimeout(1500);
  ok(!(await (await open('/')).evaluate(() => !!document.querySelector('#annbar'))), '6 يختفي عند الإخفاء');

  // 7) استئناف ما كُتب بعد إغلاق النافذة
  await G.evaluate(() => { ADM.content = 'studio'; renderAdmin(); }); await write(G, 'خبر لم يكتمل'); await G.reload().catch(() => {}); await G.waitForTimeout(900); await G.evaluate(() => { ADM.content = 'studio'; go('admin/content?tab=studio'); }); await G.waitForTimeout(500);
  await G.click('#csRes'); ok(await G.inputValue('#csF input[name=t]') == 'خبر لم يكتمل', '7 استئناف المسودة من الجهاز');
  await G.screenshot({ path: 'tests/out/news_editor.png', fullPage: true });
  ok(!errs.length, 'بلا أخطاء في الصفحة ' + JSON.stringify(errs.slice(0, 3)));
  await b.close();
})().catch((e) => { console.error('FAIL ' + e.message); process.exit(1); });
