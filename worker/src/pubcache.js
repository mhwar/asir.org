// بيانات صفحات الزوار في ذاكرة العامل. كل تعديل في اللوحة يكتب سطراً في سجل التدقيق، فرقم آخر سطر هو رقم النسخة:
// (ومعه نسخ أقسام اللوحة). زيارة بلا تعديل جديد تقرأ بضعة صفوف بدل آلاف الصفوف، وأي تعديل يظهر للزائر في الزيارة التالية مباشرة.
// إن تعذّرت القاعدة بعد أول تحميل يبقى الموقع يعمل بآخر نسخة محفوظة.
import { pagePayload } from './db.js';
import { readState } from './state.js';
import { isLaunch } from './edition.js';

const TTL = 60 * 60_000; // حد أعلى لما قد يتغير بلا سجل (تعديل مباشر في القاعدة)
const mem = new Map();

// ثلاث طبقات: ذاكرة العامل، ثم ملف مشترك في R2 بين كل العمال، ثم القاعدة. الخطة المجانية تقف عند 5 ملايين صف في اليوم،
// والبناء من القاعدة يقرأ آلاف الصفوف، فلا يحدث إلا بعد تعديل أو نشر أو مرور ساعة.
async function stored(env, k) {
  try { const o = env.FILES && await env.FILES.get(`cache/public-${k}.json`); return o ? { ...(await o.json()), js: {} } : null; } catch { return null; }
}
export async function publicData(env) {
  const k = isLaunch(env) ? 'launch' : 'lab', ver = (env.VERSION && env.VERSION.id) || '', hit = mem.get(k);
  const fresh = (d, v) => d && d.v === v && d.ver === ver && Date.now() - d.at < TTL;
  try {
    const { v } = await env.DB.prepare("SELECT coalesce((SELECT max(id) FROM audit_log), 0) || ':' || coalesce((SELECT sum(version) FROM app_state), 0) AS v").first();
    if (fresh(hit, v)) return hit;
    let d = await stored(env, k);
    if (!fresh(d, v)) {
      const [{ pub }, state] = await Promise.all([pagePayload(env), readState(env, null)]);
      d = { v, ver, at: Date.now(), pub, state };
      if (env.FILES) await env.FILES.put(`cache/public-${k}.json`, JSON.stringify(d), { httpMetadata: { contentType: 'application/json' } }).catch((e) => console.error('pubcache', e));
      d.js = {};
    }
    mem.set(k, d);
    return d;
  } catch (e) { // القاعدة متوقفة أو بلغت حدها اليومي: آخر نسخة محفوظة
    const d = hit || await stored(env, k);
    if (d) return d;
    throw e;
  }
}

// ─── نصوص المنصة السابقة في صفحة الزائر ───
// الكتل نفسها تبقى فارغة لأن الكود يشير إلى معرّفاتها، ونصوصها لا تصل المتصفح ولا محركات البحث
const OLD = ['[data-lab]', '.note', '[data-page="consult"]', '[data-page="communities"]', '[data-page="pro"]', '#home', '.h-fields', '#hNews'];
const NOJS = '<noscript><style>body>:not(noscript){display:none!important}</style><div style="max-width:640px;margin:15vh auto;padding:24px;font:18px/1.9 system-ui,Tahoma,sans-serif"><h1>مجلس الجمعيات الأهلية بمنطقة عسير</h1><p>يحتاج الموقع إلى تفعيل جافاسكربت في متصفحك. وللتواصل معنا: <a href="mailto:info.ase@ccsa.org.sa" dir="ltr">info.ase@ccsa.org.sa</a></p></div></noscript>';
let page = { tag: null, html: '' };
export async function visitorHtml(asset) {
  const tag = asset.headers.get('ETag');
  if (tag && page.tag === tag) return page.html;
  // قسم الشركاء داخل الرئيسية السابقة لكنه يظهر للزائر، فنصه يبقى (عدا المخصص للمختبر)
  let part = false;
  const drop = { text(t) { t.remove(); } }, old = { text(t) { if (!part) t.remove(); } };
  let rw = new HTMLRewriter().on('body', { element(e) { e.prepend(NOJS, { html: true }); } })
    .on('#hPartners', { element(e) { part = true; e.onEndTag(() => { part = false; }); } })
    .on('#hPartners [data-lab]', drop).on('#hPartners [data-lab] *', drop);
  for (const s of OLD) rw = rw.on(s, old).on(s + ' *', old);
  const html = await rw.transform(asset).text();
  page = { tag, html };
  return html;
}
