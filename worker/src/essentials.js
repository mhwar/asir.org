// البيانات الأساسية (12 بنداً): تأكيد كل بند على حدة، بمصدره وتاريخه.
// يُحفظ في association_profiles.verified_json بمفتاح e_<البند>، بجانب تأكيد المجموعات القديم (lic, con, lead…) الذي يبقى كما هو.
//   مؤكد:       { on: 'YYYY-MM-DD', by, src }
//   تغيّر بعده: { on: '', at: 'YYYY-MM-DD' }  — قيمة جديدة بلا تأكيد تُسقط أي تأكيد أقدم منها

export const ESS = ['n', 'lic', 'exp', 'gov', 'cls', 'scope', 'about', 'ben', 'email', 'mobile', 'rep', 'pres'];

// عمود قاعدة البيانات ← البند. المفوض والمدير التنفيذي قد يكونان ممثل البيانات، فتغيّرهما يُسقط تأكيده
const BY_COL = { name_ar: 'n', license_no: 'lic', license_expires_on: 'exp', governorate_id: 'gov', field_id: 'cls',
  scope_type: 'scope', scope_govs: 'scope', about: 'about', beneficiaries: 'ben', email: 'email', mobile: 'mobile',
  rep_is: 'rep', rep_name: 'rep', rep_role: 'rep', rep_mobile: 'rep', delegate_name: 'rep', delegate_mobile: 'rep', exec_name: 'rep', exec_mobile: 'rep',
  president_name: 'pres', president_mobile: 'rep' };
// حقل طلب التحديث ← البند (ما أرسلته الجمعية واعتمده الفريق مؤكد من مصدره)
const BY_REQ = { n: 'n', lic: 'lic', exp: 'exp', gov: 'gov', scope: 'scope', scopeGovs: 'scope', about: 'about', ben: 'ben', email: 'email', mobile: 'mobile',
  repIs: 'rep', repName: 'rep', repRole: 'rep', repMobile: 'rep', pres: 'pres' };

export const itemsOfCols = (cols) => [...new Set(cols.map((c) => BY_COL[c]).filter(Boolean))];
export const itemsOfReq = (keys) => [...new Set(keys.map((k) => BY_REQ[k]).filter(Boolean))];

/** confirm: بنود أُكدت الآن من src. changed: بنود تغيّرت قيمتها؛ ما لم يُؤكد منها يعود «غير مؤكد» */
export async function stamp(env, id, { confirm = [], changed = [], by = '', src = '' }) {
  const ok = confirm.filter((k) => ESS.includes(k)), drop = changed.filter((k) => ESS.includes(k) && !ok.includes(k));
  if (!ok.length && !drop.length) return [];
  const cur = await env.DB.prepare('SELECT verified_json FROM association_profiles WHERE association_id = ?1').bind(id).first();
  let V = {}; try { V = cur?.verified_json ? JSON.parse(cur.verified_json) : {}; } catch { V = {}; }
  const today = new Date().toISOString().slice(0, 10);
  for (const k of ok) V[`e_${k}`] = { on: today, by, src };
  for (const k of drop) V[`e_${k}`] = { on: '', at: today };
  await env.DB.prepare(`INSERT INTO association_profiles (association_id, verified_json) VALUES (?1, ?2)
     ON CONFLICT(association_id) DO UPDATE SET verified_json = excluded.verified_json`).bind(id, JSON.stringify(V)).run();
  return ok;
}

/** ما ينقص حمولة الصفحة لحساب الأساسيات في السجل: الفئات المستفيدة، وممثل البيانات (بلا جواله) */
export function essFacts(p, c) {
  const W = { 'المفوض': ['delegate_name', 'delegate_mobile'], 'المدير التنفيذي': ['exec_name', 'exec_mobile'], 'رئيس مجلس الإدارة': ['president_name', 'president_mobile'] }[p.rep_is];
  const [n, r, m] = W ? [c[W[0]], p.rep_is, c[W[1]]] : [c.rep_name, c.rep_role, c.rep_mobile];
  const o = {};
  if (p.beneficiaries && p.beneficiaries !== '[]') o.ben = 1;
  if (n) o.rep = [n, r || '', m ? 1 : 0];
  return o;
}
