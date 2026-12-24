// شؤون المجلس في لوحة الإطلاق: بناء الخطة من الصفر، المتابعة، القراءات، التصفية والرابط، اللجان الفرعية، الصلاحيات، والزائر
// التشغيل: BASE = فريق (launch)، PUB = زائر (launch + SITE_MODE=public). AXE اختياري
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const BASE = process.env.BASE, PUB = process.env.PUB, ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(), errs = [];
  const page = async (o = {}) => { const c = await b.newContext({ viewport: { width: 1440, height: 900 }, ...o }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); return p; };
  const p = await page(), wait = (n = 350) => p.waitForTimeout(n), txt = (s) => p.evaluate((s) => document.querySelector(s).innerText, s);
  const fill = async (o) => { for (const [k, v] of Object.entries(o)) { const s = '#modal #ff_' + k; if (await p.locator(s).evaluate((e) => e.tagName) == 'SELECT') await p.selectOption(s, v); else await p.fill(s, v); } };
  const save = async () => { await p.click('#modal [type=submit]'); await wait(); };
  await p.goto(BASE + '/#/admin/plan'); await p.waitForSelector('.dsx .ds-tabs'); await wait(600);
  // الاختبار يبدأ من حالة نظيفة مهما سبقه، وعلى سنة ماضية حتى لا تتغير نتيجته مع التاريخ
  await p.evaluate(() => { PLN = null; SBC = null; ADM.reveal = false; renderAdmin(); }); await wait();
  ok(await p.evaluate(() => [...document.querySelectorAll('.ds-tabs button')].map((x) => x.textContent).join('|')) == 'الخطة|القرارات|اللجان الفرعية|الشراكات|الأعضاء والدورات|الوثائق', 'باب المجلس: ست صفحات');

  // 1) بناء الخطة من الشاشة دون ملف
  await p.click('[data-new]'); await wait();
  ok(await p.inputValue('#ff_v') && await p.inputValue('#ff_m'), 'الرؤية والرسالة تُنقلان من صفحة «عن المجلس»');
  await fill({ y: '20' }); await save(); ok(await p.locator('#modal.on .er').count() == 1, 'سنة غير صحيحة: الخطأ تحت الحقل ولا يُحفظ');
  await fill({ y: '2025' }); await save(); ok(await p.locator('.dp-sp li').count() == 4 && !await p.locator('#modal.on').count(), 'تبدأ الخطة وتفتح صفحة البناء');
  await p.click('[data-dped^="p:"]'); await save(); ok(await p.locator('#modal.on .er').count() == 1, 'اسم الركيزة مطلوب'); await fill({ t: 'ركيزة <b>الاختبار</b>' }); await save();
  await p.click('.dp-tr [data-dped^="g::"]'); await fill({ t: 'هدف الاختبار' }); await save();
  await p.click('.dp-tr [data-dped^="k::"]'); await fill({ t: 'عدد اللقاءات', tg: '10', q0: '1', q1: '2', q2: '3', q3: '3' }); await save();
  ok(await p.locator('#modal.on .er').count() == 1 && /مجموع الأرباع 9/.test(await txt('#modal .er .h')), 'مجموع الأرباع لا يطابق المستهدف: تنبيه واضح'); await fill({ q3: '4' }); await save();
  await p.click('.dp-tr [data-dped^="k::"]'); await fill({ t: 'نسبة الرضا', u: '%', tg: '120' }); await save(); ok(await p.locator('#modal.on .er').count() == 1, 'النسبة لا تتجاوز 100'); await fill({ tg: '80' }); await save();
  await p.click('.acts2 .pri'); await wait(); await fill({ t: 'لقاء الاختبار', ow: 'منسق الاختبار', cost: '15000', ms: 'الخطوة الأولى\nالخطوة الثانية' });
  await p.evaluate(() => { for (const s of ['[name=m][value="3"]', '[name=m][value="4"]', '[name=kp]']) document.querySelector('#modal ' + s).click(); }); await save();
  ok(/<b>/.test(await txt('.dp-tr h2')) && await p.locator('.dp-tr').count() == 1 && /لقاء الاختبار/.test(await txt('.dp-tr')), 'الشجرة كاملة، والمبادرة تحت ركيزتها، والنص لا يُفسَّر رموزًا');
  await wait(1800); const S = await (await fetch(BASE + '/api/state')).json().catch(() => null), raw = S && JSON.stringify(S);
  ok(raw && /لقاء الاختبار/.test(raw), 'الخطة محفوظة في الخادم');

  // 2) الملخص والمتابعة: سنة ماضية، فالمبادرة متأخرة والأرباع بلا قراءة
  await p.click('[data-dv=sum]'); await wait(); let t = await txt('.dp-v ~ .ds-two');
  ok(/انتهى موعدها في أبريل/.test(t) && /لم تُسجّل قراءة الربع الرابع/.test(t), 'الملخص يعرض المتأخرة والقراءة الناقصة');
  await p.click('.ds-camp [data-dpgo="i:st:متأخرة"]'); await wait(); ok(await p.locator('.dp-li li').count() == 1 && decodeURIComponent(p.url()).includes('st=متأخرة'), 'الرقم يفتح قائمته، والتصفية في الرابط');
  await p.selectOption('[data-dpf2=st]', ''); await wait(); await p.fill('#dpQ', 'لا يوجد'); await wait(500); ok(await p.locator('[data-dpx]').count() == 1, 'بحث بلا نتيجة: زر مسح التصفية'); await p.click('[data-dpx]'); await wait();
  await p.click('[data-dl=time]'); await wait(); ok(await p.locator('.dp-t li .y').count() == 2, 'العرض على الأشهر'); await p.click('[data-dl=list]');
  await p.click('.dp-li [data-dpi]'); await wait(); await p.click('#modal [data-ms="0"]'); ok(await p.inputValue('#dpP') == '50' && await p.inputValue('#dpS') == 'قيد التنفيذ', 'إنجاز معلم يحسب النسبة ويغيّر الحالة');
  await p.fill('#dpN', 'ملاحظة الاختبار'); await save(); await p.click('.dp-li [data-dpi]'); await wait(); ok(/ملاحظة الاختبار/.test(await txt('.dp-lg')), 'سجل التحديثات يحمل الملاحظة');
  await p.click('#modal [data-ed]'); await wait(); await fill({ ms: 'خطوة جديدة\nالخطوة الأولى' }); await save(); ok(await p.evaluate(() => { const i = PLN.plan.I[0]; return i.done.join() == '1' && i.pr == 50 && i.st == 'قيد التنفيذ' && i.cost == 15000 && i.m.join() == '3,4'; }), 'تعديل المعالم يبقي المنجز منها والحالة');

  // 3) القراءات: عدد ونسبة
  await p.click('[data-dv=k]'); await wait(); await p.click('.dp-lk [data-dpk="K1"]'); await wait(); await p.fill('#dpR0', '1'); await p.fill('#dpR1', '2'); await p.fill('#dpR2', '3'); await p.fill('#dpR3', '4'); await save();
  await p.click('.dp-lk [data-dpk="K2"]'); await wait(); await p.fill('#dpR3', '130'); await save(); ok(await p.locator('#modal.on .er').count() == 1, 'قراءة نسبة فوق 100 مرفوضة'); await p.fill('#dpR3', '40'); await save();
  t = await txt('.dp-lk'); ok(/على المسار/.test(t) && /متأخر/.test(t), 'حالة المؤشر من قراءته');
  await p.evaluate(() => { window.__noConfirm = true; dpUi({ v: 'set' }); renderAdmin(); }); await wait(); await p.click('[data-dped^="g:G1"]'); await wait(); await p.click('#modal [data-del]'); await wait();
  ok(await p.evaluate(() => !PLN.plan.G.length && !PLN.plan.K.length && PLN.plan.I.length == 1 && !PLN.plan.I[0].kp.length) && /مبادرات بلا مؤشر/.test(await txt('#acontent')), 'حذف الهدف يحذف مؤشراته ويبقي المبادرة');

  // 4) اللجان الفرعية
  await p.click('.ds-tabs [data-dpg="subc|"]'); await wait(); ok(await p.locator('.dc-l li').count() == 14, 'اللجان الأربع عشرة'); await p.click('[data-sc="1"]'); await wait();
  ok(p.url().endsWith('/subc?c=1') && /خميس مشيط/.test(await txt('#dsH')), 'صفحة لكل لجنة برابطها'); await p.click('[data-ma]'); await wait(); await fill({ n: 'اسم الاختبار الكامل' }); await p.evaluate(() => { const s = document.querySelector('#ff_a'); s.value = s.options[1].value; }); await save();
  t = await txt('.dc-m'); ok(!/اسم الاختبار الكامل/.test(t) && /رئيس اللجنة، \S+/.test(t), 'العضو بدوره وجمعيته، واسمه مخفي');
  await p.click('[data-ma]'); await wait(); await fill({ n: 'عضو آخر', r: 'رئيس اللجنة' }); await save(); ok(await p.locator('#modal.on .er').count() == 1, 'رئيس واحد للجنة'); await fill({ r: 'عضو' }); await save();
  await p.click('[data-me="0"]'); await wait(); ok(await p.locator('#ff_n').count() == 0 && !/اسم الاختبار/.test(await txt('#modal')), 'التعديل لا يكشف الاسم المخفي'); await save(); ok(await p.evaluate(() => SBC.list[0].mem[0].n) == 'اسم الاختبار الكامل', 'ولا يفقده عند الحفظ');
  await p.click('.acts2 .pri'); await wait(); await fill({ d: '2099-01-01' }); await save(); ok(await p.locator('#modal.on .er').count() == 1, 'لا يُسجّل اجتماع لم ينعقد'); await fill({ d: await p.evaluate(() => new Date().toISOString().slice(0, 10)), s: 'قرار الاختبار' }); await save(); ok(/قرار الاختبار/.test(await txt('.dc-t')), 'الاجتماع وملخصه');
  await p.goBack(); await wait(500); ok(await p.locator('.dc-l').count() == 1 && /نشطة/.test(await txt('.dc-l li')), 'الرجوع يعيد القائمة، واللجنة نشطة');
  await p.evaluate(() => { SBC.list[0].meet[0].d = '2025-01-10'; SBC.list[0].meet = SBC.list[0].meet.slice(0, 1); goMod('home'); }); await wait(500); t = await txt('.ds-q'); ok(/لم تجتمع منذ أربعة أشهر/.test(t) && /مبادرة واحدة فات موعدها/.test(t), '«اليوم» يذكّر بالمبادرة المتأخرة واللجنة');

  // 5) الصلاحيات: بلا باب المجلس لا يُرى شيء، وبالاطلاع لا أزرار تعديل
  const role = (P) => p.evaluate((P) => { const o = SESSION.perms; SESSION.perms = P; ADM.sc = null; ADM.dp.v = 'i'; goMod('plan'); const r = { mod: ADM.mod, door: !!document.querySelector('.ds-side [data-door=board]'), edit: document.querySelectorAll('.acts2 .pri,[data-dv=set]').length, btn: (document.querySelector('.dp-li [data-dpi]') || {}).textContent, cost: /ريال/.test(document.querySelector('#acontent').innerText) }; SESSION.perms = o; return r; }, P);
  const r1 = await role({ home: 'read', content: 'write' }), r2 = await role({ home: 'read', board: 'read' }), r3 = await role({ home: 'read', board: 'write', plan: 'write' });
  ok(r1.mod == 'home' && !r1.door, 'دور بلا «المجلس» لا يرى الخطة ' + JSON.stringify(r1)); ok(r2.mod == 'plan' && !r2.edit && r2.btn == 'افتح' && !r2.cost, 'الاطلاع بلا تعديل ولا تكلفة ' + JSON.stringify(r2)); ok(r3.edit == 2 && r3.btn == 'حدّث' && r3.cost, 'دور يعدّل المجلس ' + JSON.stringify(r3));

  // 6) جوال وحاسب، فاتح وداكن: لا خروج عن العرض، لا نص صغير، ووصول
  const axe = process.env.AXE && fs.readFileSync(process.env.AXE, 'utf8'), seed = await p.evaluate(() => JSON.stringify([PLN, SBC])), bad = [];
  await Promise.all([[390, 'light'], [390, 'dark'], [1440, 'light'], [1440, 'dark']].map(async ([w, th]) => { const q = await page({ viewport: { width: w, height: 844 } }); await q.goto(BASE + '/#/admin/plan'); await q.waitForSelector('.dsx .ds-tabs'); await q.waitForTimeout(500); if (axe) await q.evaluate(axe);
    await q.evaluate(([s, th]) => { [PLN, SBC] = JSON.parse(s); PLN.plan.G = [{ k: 'G1', p: 'P1', t: 'هدف الاختبار' }]; PLN.plan.K = [{ k: 'K1', g: 'G1', t: 'عدد اللقاءات', u: 'عدد', tg: 10, q: [1, 2, 3, 4], ac: [1, 1, 0, null] }]; PLN.plan.I[0].kp = ['K1']; applyPref(th); }, [seed, th]);
    for (const [n, f] of [['ملخص', () => dpGo('sum')], ['مبادرات', () => dpGo('i')], ['أشهر', () => { ADM.dp.lay = 'time'; dpGo('i'); }], ['مؤشرات', () => dpGo('k')], ['بناء', () => dpGo('set')], ['نافذة مبادرة', () => dpInit('I1')], ['نموذج', () => DP_ED.i('I1')], ['قراءة', () => dpRead('K1')], ['مؤشر', () => DP_ED.k('K1')], ['لجان', () => { closeAll(); dsGo('subc'); }], ['لجنة', () => dcGo(1)]]) {
      await q.evaluate(f); await q.waitForTimeout(420);
      const o = await q.evaluate(async () => { const T = document.querySelector('#modal.on') || document.querySelector('.jpage'), vis = (e) => e.checkVisibility({ checkOpacity: true }); const ax = window.axe ? (await axe.run(T, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((v) => v.id + ' ' + v.nodes[0].target) : [];
        return { ov: document.documentElement.scrollWidth - innerWidth, sm: [...T.querySelectorAll('*')].filter((e) => vis(e) && [...e.childNodes].some((n) => n.nodeType == 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13).map((e) => e.className || e.tagName).slice(0, 2), tap: innerWidth < 500 ? [...T.querySelectorAll('button,select,input:not([type=checkbox]):not([type=search])')].filter((e) => vis(e) && e.offsetHeight < 40 && !e.matches('.mx')).map((e) => e.textContent.slice(0, 20) || e.id).slice(0, 2) : [], ax }; });
      if (o.ov > 0 || o.sm.length || o.tap.length || o.ax.length) bad.push(`${w} ${th} ${n}: ${JSON.stringify(o)}`); } }));
  ok(!bad.length, 'العرض والوصول ' + bad.join('\n     '));

  // 7) الزائر: لا بيانات ولا واجهة
  const v = await (await fetch(PUB + '/')).text(), s = await fetch(PUB + '/api/state'); ok(!/لقاء الاختبار|asirPlan"/.test(v) && !(s.status == 200 && /asirPlan|asirSubc/.test(await s.text())), 'الزائر لا يصله شيء من الخطة ولا اللجان');
  const st = await import(path.resolve(__dirname, '../worker/src/state.js')), env = (ed) => ({ EDITION: ed, DB: { prepare: () => ({ all: async () => ({ results: [{ key: 'asirPlan', value: '{"plan":{"I":[{"k":"I1","cost":5}]}}', version: 1 }] }) }) } });
  const got = async (ed, perms) => { const x = (await st.readState(env(ed), { role: 'r', perms: new Map(Object.entries(perms)) })).asirPlan; return !x ? 'لا' : /cost/.test(x.value) ? 'بالتكلفة' : 'بلا تكلفة'; };
  const G = [await got('launch', { content: 'write' }), await got('launch', { board: 'read' }), await got('launch', { plan: 'read' }), await got('lab', { content: 'write' })].join('، ');
  ok(G == 'لا، بلا تكلفة، بالتكلفة، بلا تكلفة', 'الخادم يطبّق جدول الصلاحيات نفسه: ' + G);

  // 8) تقرير الاجتماع
  await p.evaluate(() => { window.print = () => {}; goMod('plan'); dpRep(); }); await wait(900); ok(await p.evaluate(() => /لقاء الاختبار/.test((document.querySelector('#rptDoc') || {}).textContent)), 'تقرير الاجتماع يحمل المبادرات');
  await p.evaluate(() => { PLN = { v: 1, year: 2025, plan: { vision: '', mission: '', P: [], G: [], K: [], I: [], ISS: [] } }; SS('asirPlan', PLN); }); await wait(1500);
  ok(!errs.length, 'بلا أخطاء ' + errs.slice(0, 3)); await b.close();
})().catch((e) => { console.error('FAIL ' + e.message); process.exit(1); });
