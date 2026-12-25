// بيانات صفحات الزوار في ذاكرة العامل. كل تعديل في اللوحة يكتب سطراً في سجل التدقيق، فرقم آخر سطر هو رقم النسخة:
// (ومعه نسخ أقسام اللوحة). زيارة بلا تعديل جديد تقرأ بضعة صفوف بدل آلاف الصفوف، وأي تعديل يظهر للزائر في الزيارة التالية مباشرة.
// إن تعذّرت القاعدة بعد أول تحميل يبقى الموقع يعمل بآخر نسخة محفوظة.
import { pagePayload } from './db.js';
import { readState } from './state.js';
import { isLaunch } from './edition.js';

const TTL = 5 * 60_000; // حد أعلى لما قد يتغير بلا سجل (تعديل مباشر في القاعدة)
const mem = new Map();

export async function publicData(env) {
  const k = isLaunch(env) ? 'launch' : 'lab', hit = mem.get(k);
  let v;
  try { v = (await env.DB.prepare("SELECT coalesce((SELECT max(id) FROM audit_log), 0) || ':' || coalesce((SELECT sum(version) FROM app_state), 0) AS v").first()).v; } catch (e) { if (hit) return hit; throw e; }
  if (hit && hit.v === v && Date.now() - hit.at < TTL) return hit;
  try {
    const [{ pub }, state] = await Promise.all([pagePayload(env), readState(env, null)]);
    const d = { v, at: Date.now(), pub, state, js: {} };
    mem.set(k, d);
    return d;
  } catch (e) { if (hit) return hit; throw e; }
}

// ─── نصوص المنصة السابقة في صفحة الزائر ───
// الكتل نفسها تبقى فارغة لأن الكود يشير إلى معرّفاتها، ونصوصها لا تصل المتصفح ولا محركات البحث
const OLD = ['[data-lab]', '.note', '[data-page="consult"]', '[data-page="communities"]', '[data-page="pro"]', '#home', '.h-fields', '#hPartners', '#hNews'];
const NOJS = '<noscript><style>body>:not(noscript){display:none!important}</style><div style="max-width:640px;margin:15vh auto;padding:24px;font:18px/1.9 system-ui,Tahoma,sans-serif"><h1>مجلس الجمعيات الأهلية بمنطقة عسير</h1><p>يحتاج الموقع إلى تفعيل جافاسكربت في متصفحك. وللتواصل معنا: <a href="mailto:info.ase@ccsa.org.sa" dir="ltr">info.ase@ccsa.org.sa</a></p></div></noscript>';
let page = { tag: null, html: '' };
export async function visitorHtml(asset) {
  const tag = asset.headers.get('ETag');
  if (tag && page.tag === tag) return page.html;
  const drop = { text(t) { t.remove(); } };
  let rw = new HTMLRewriter().on('body', { element(e) { e.prepend(NOJS, { html: true }); } });
  for (const s of OLD) rw = rw.on(s, drop).on(s + ' *', drop);
  const html = await rw.transform(asset).text();
  page = { tag, html };
  return html;
}
