// Association update links + update requests + council review.
import { maskAny } from './privacy.js';
import { fail } from './http.js';
import { audit, updateAssociation, dataIssues, healthFacts } from './db.js';
import { stamp, itemsOfReq, ESS } from './essentials.js';

const NOW = "strftime('%Y-%m-%dT%H:%M:%SZ','now')";
const enc = new TextEncoder();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const sha256 = async (t) => hex(await crypto.subtle.digest('SHA-256', enc.encode(t)));
const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const newToken = () => b64url(crypto.getRandomValues(new Uint8Array(24)));
const DATE = /^\d{4}-\d{2}-\d{2}$/;

// ─── field catalogue (server is the authority on what an association may submit) ───
const txt = (max) => (v) => { v = String(v ?? '').replace(/[<>]/g, '').trim(); if (v.length > max) fail(422, 'invalid', `النص أطول من ${max} حرفاً`); return v || null; };
const date = (v) => { if (!v) return null; if (!DATE.test(v) || isNaN(Date.parse(v))) fail(422, 'invalid', 'تاريخ غير صالح'); return v; };
const email = (v) => { v = String(v ?? '').trim(); if (!v) return null; if (/@test\.com$/i.test(v) || !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(v)) fail(422, 'invalid', 'بريد غير صالح'); return v.toLowerCase(); };
const mobile = (v) => { v = String(v ?? '').replace(/[\s-]/g, ''); if (!v) return null; if (!/^(05\d{8}|\+9665\d{8})$/.test(v)) fail(422, 'invalid', 'رقم الجوال بصيغة 05xxxxxxxx'); return v; };
const phone = (v) => { v = String(v ?? '').replace(/[\s-]/g, ''); if (!v) return null; if (!/^(\+966|0)?\d{8,10}$/.test(v)) fail(422, 'invalid', 'رقم الهاتف غير صحيح'); return v; };
const url = (v) => { v = String(v ?? '').trim(); if (!v) return null; if (!/^https?:\/\/[^\s]+\.[^\s]+$/i.test(v) || v.length > 200) fail(422, 'invalid', 'رابط غير صالح (يبدأ بـ https://)'); return v; };
const int = (max) => (v) => { if (v === '' || v == null) return null; const d = String(v).replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 1632).replace(/[۰-۹]/g, (c) => c.charCodeAt(0) - 1776).replace(/[^\d]/g, ''); if (!d) fail(422, 'invalid', 'اكتب رقماً صحيحاً'); const n = Number(d); if (!Number.isInteger(n) || n < 0 || n > max) fail(422, 'invalid', `رقم غير صالح (0 – ${max})`); return n; };
const year = (v) => { if (!v) return null; const n = Number(v); if (!Number.isInteger(n) || n < 1990 || n > 2100) fail(422, 'invalid', 'سنة غير صالحة'); return n; };
export const REV_BANDS = ['أقل من 500 ألف', '500 ألف – 2 مليون', '2 – 10 ملايين', 'أكثر من 10 ملايين'];
export const PLAT_ST = ['غير مسجّلة', 'مسجّلة غير مفعّلة', 'مفعّلة'];
export const EXEC_TYPES = ['متفرغ', 'غير متفرغ', 'متطوع', 'شاغر'];
export const REP_IS = ['المفوض', 'المدير التنفيذي', 'رئيس مجلس الإدارة', 'شخص آخر'];
const oneOf = (L) => (v) => { v = String(v ?? '').trim(); if (!v) return null; if (!L.includes(v)) fail(422, 'invalid', 'قيمة غير معروفة: ' + v); return v; };
const band = (v) => { v = String(v ?? '').trim(); if (!v) return null; if (!REV_BANDS.includes(v)) fail(422, 'invalid', 'شريحة غير معروفة'); return v; };
export const SCOPE_TYPES = ['hq', 'govs', 'region', 'national'];
const govList = (v) => { const a = Array.isArray(v) ? [...new Set(v.map((x) => String(x).trim()).filter(Boolean))].slice(0, 40) : []; if (a.some((x) => x.length > 40)) fail(422, 'invalid', 'اسم محافظة غير صالح'); return a.length ? a : null; };
// يتحقق أن أسماء محافظات النطاق موجودة في جدول المحافظات
export async function checkGovs(env, arr) {
  if (!arr || !arr.length) return;
  const { results } = await env.DB.prepare('SELECT name_ar AS n FROM governorates').all();
  const ok = new Set(results.map((r) => r.n));
  const bad = arr.filter((g) => !ok.has(g));
  if (bad.length) fail(422, 'invalid', 'محافظة غير معروفة: ' + bad.join('، '));
}
const list = (v) => { const a = Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean).slice(0, 20) : []; return a.length ? a : null; };

// دليل في كل سطر، وآخر السطر رابطه
const guides = (v) => { v = txt(1500)(v); if (!v) return null; const L = v.split('\n').map((x) => x.trim()).filter(Boolean); if (L.some((x) => !/\shttps:\/\/[^\s]+\.[^\s]+$/i.test(x))) fail(422, 'invalid', 'اكتب كل دليل في سطر: عنوانه ثم رابطه (يبدأ بـ https://)'); return L.join('\n'); };
// رقم في كل سطر يبدأ به السطر: «16,200 مشوار نقل خيري»
const nums = (v) => { v = txt(600)(String(v ?? '').replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 1632).replace(/[۰-۹]/g, (c) => c.charCodeAt(0) - 1776).replace(/(\d)[٬،](?=\d)/g, '$1,').replace(/(\d)٫(?=\d)/g, '$1.').replace(/٪/g, '%')); if (!v) return null; const L = v.split('\n').map((x) => x.trim()).filter(Boolean); if (L.length > 6) fail(422, 'invalid', 'ستة أرقام على الأكثر'); if (L.some((x) => !/^\+?\d[\d,.]*%?\s+\S/.test(x))) fail(422, 'invalid', 'ابدأ كل سطر بالرقم ثم وصفه، مثل: 16,200 مشوار نقل خيري'); return L.join('\n'); };

export const UFIELDS = {
  short:     { l: 'الاسم المختصر', kind: 'profile', col: 'short_name', v: txt(80) },
  about:     { l: 'نبذة عن الجمعية', kind: 'profile', col: 'about', v: txt(400) },
  web:       { l: 'الموقع الإلكتروني', kind: 'profile', col: 'website', v: url },
  social:    { l: 'حساب X أو انستقرام', kind: 'profile', col: 'social', v: (v) => { v = txt(100)(v); if (v && /^[a-z][a-z\d+.-]*:/i.test(v) && !/^https?:\/\//i.test(v)) fail(422, 'invalid', 'اكتب اسم الحساب أو رابطًا يبدأ بـ https://'); return v; } },
  ben:       { l: 'الفئات المستفيدة', kind: 'profile', col: 'beneficiaries', v: list, json: true },
  progs:     { l: 'أبرز البرامج والخدمات', kind: 'profile', col: 'programs', v: txt(1500) },
  // الحجم والحوكمة (الموجة الثانية) — أرقام تنظيمية لا بيانات شخصية
  staff:     { l: 'عدد الموظفين', kind: 'profile', col: 'staff_count', v: int(100000) },
  vols:      { l: 'عدد المتطوعين (آخر سنة)', kind: 'profile', col: 'volunteers_count', v: int(1000000) },
  volHours:  { l: 'ساعات التطوع (آخر سنة)', kind: 'profile', col: 'vol_hours', v: int(100000000) },
  volOpps:   { l: 'الفرص التطوعية (آخر سنة)', kind: 'profile', col: 'vol_opps', v: int(1000000) },
  volYear:   { l: 'سنة أرقام التطوع', kind: 'profile', col: 'vol_year', v: year },
  phone:     { l: 'الهاتف الرسمي', kind: 'profile', col: 'phone_official', v: phone },
  address:   { l: 'العنوان', kind: 'profile', col: 'address', v: txt(200) },
  postal:    { l: 'الرمز البريدي', kind: 'profile', col: 'postal_code', v: txt(10) },
  pobox:     { l: 'صندوق البريد', kind: 'profile', col: 'po_box', v: txt(20) },
  donate:    { l: 'موقع التبرعات', kind: 'profile', col: 'donate_url', v: url },
  benef:     { l: 'عدد المستفيدين (آخر سنة)', kind: 'profile', col: 'beneficiaries_count', v: int(100000000) },
  assembly:  { l: 'تاريخ آخر جمعية عمومية', kind: 'profile', col: 'last_assembly_on', v: date },
  finYear:   { l: 'آخر سنة مالية اعتُمدت قوائمها', kind: 'profile', col: 'fin_year', v: year },
  revBand:   { l: 'شريحة الإيرادات السنوية', kind: 'profile', col: 'revenue_band', v: band },
  // مؤشر الصحة v2 (0021): المدير التنفيذي (تنظيمي) والمنصات — التسجيل غير التفعيل
  execSince: { l: 'تاريخ تعيين المدير التنفيذي', kind: 'profile', col: 'exec_since', v: date },
  execType:  { l: 'طبيعة عمل المدير التنفيذي', kind: 'profile', col: 'exec_type', v: oneOf(EXEC_TYPES) },
  repIs:     { l: 'ممثل البيانات', kind: 'profile', col: 'rep_is', v: oneOf(REP_IS) },
  volSt:     { l: 'حساب الجمعية في المنصة الوطنية للعمل التطوعي', kind: 'profile', col: 'vol_status', v: oneOf(PLAT_ST) },
  volRef:    { l: 'رابط أو رقم حساب الجمعية في منصة العمل التطوعي', kind: 'profile', col: 'vol_ref', v: txt(200) },
  volLast:   { l: 'تاريخ آخر فرصة تطوعية منشورة', kind: 'profile', col: 'vol_last_on', v: date },
  ehsanSt:   { l: 'حساب الجمعية في منصة إحسان', kind: 'profile', col: 'ehsan_status', v: oneOf(PLAT_ST) },
  ehsanRef:  { l: 'رابط صفحة الجمعية في منصة إحسان', kind: 'profile', col: 'ehsan_ref', v: txt(200) },
  // النطاق الجغرافي (0025): أين تقدّم الجمعية خدماتها — المقر هو المحافظة الرسمية ولا يتغير هنا
  scope:     { l: 'نطاق الخدمة', kind: 'profile', col: 'scope_type', v: oneOf(SCOPE_TYPES) },
  scopeGovs: { l: 'محافظات نطاق الخدمة', kind: 'profile', col: 'scope_govs', v: govList, json: true },
  branches:  { l: 'الفروع والمكاتب', kind: 'profile', col: 'branches', v: txt(300) },
  // صفحة الجمعية العامة (0027): كلها اختيارية وتُنشر بعد مراجعة المجلس
  vision:    { l: 'رؤية الجمعية', kind: 'profile', col: 'vision', v: txt(300), page: true },
  nums:      { l: 'أرقام الجمعية', kind: 'profile', col: 'page_nums', v: nums, page: true },
  numsSrc:   { l: 'مصدر الأرقام وفترتها', kind: 'profile', col: 'nums_src', v: txt(160), page: true },
  awards:    { l: 'الجوائز والشهادات', kind: 'profile', col: 'awards', v: txt(800), page: true },
  guides:    { l: 'أدلة تنشرها الجمعية', kind: 'profile', col: 'guides', v: guides, page: true },
  visit:     { l: 'العنوان وساعات العمل للزوار', kind: 'profile', col: 'visit', v: txt(200), page: true },
  logo:      { l: 'شعار الجمعية', kind: 'profile', col: 'logo_key', file: { max: 5, types: ['image/png', 'image/svg+xml', 'image/jpeg', 'image/webp'] } },
  founded:   { l: 'تاريخ التأسيس', kind: 'assoc', col: 'founded_on', v: date },
  gov:       { l: 'المحافظة', kind: 'assoc', col: 'governorate_id', v: txt(40), gov: true },
  grp:       { l: 'المجال الرئيسي', kind: 'note', v: txt(80) },
  s1:        { l: 'التصنيف الفرعي الأول', kind: 'note', v: txt(160) },
  s2:        { l: 'التصنيف الفرعي الثاني', kind: 'note', v: txt(200) },
  exp:       { l: 'تاريخ انتهاء الترخيص', kind: 'assoc', col: 'license_expires_on', v: date },
  licFile:   { l: 'صورة الترخيص الساري', kind: 'doc', file: { max: 10, types: ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'] } },
  // من صفحة التحديث العامة: نصّان للمراجع لا يُكتبان في السجل
  fixNote:  { l: 'تصحيح في البيانات الرسمية', kind: 'note', v: txt(600), pubOnly: true },
  wantLink: { l: 'رابط خاص لبقية البيانات', kind: 'note', v: (x) => (x ? 'مطلوب' : null), pubOnly: true },
  // ما ضغطت الجمعية أمامه «صحيح» في صفحة الرابط: يعتمده الفريق فيصير مؤكدًا، ولا يغيّر قيمة
  okItems:   { l: 'أكدت أنه صحيح كما هو', kind: 'confirm', v: list, pubOnly: true },
  // corrections to official fields (locked in the portal; sent as «طلب تصحيح» with an optional document)
  n:         { l: 'اسم الجمعية الرسمي (تصحيح)', kind: 'assoc', col: 'name_ar', v: txt(200), fix: true },
  lic:       { l: 'رقم الترخيص (تصحيح)', kind: 'assoc', col: 'license_no', v: (x) => { x = String(x ?? '').trim(); if (!/^\d{1,20}$/.test(x)) fail(422, 'invalid', 'رقم الترخيص أرقام فقط'); return x; }, fix: true },
  fixDoc:    { l: 'مستند داعم للتصحيح', kind: 'doc', file: { max: 10, types: ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'] } },
  // personal — accepted only when settings.collect_personal = '1'
  email:     { l: 'البريد الرسمي للجمعية', kind: 'contact', col: 'email', v: email, personal: true },
  mobile:    { l: 'جوال الجمعية', kind: 'contact', col: 'mobile', v: mobile, personal: true },
  consent:   { l: 'موافقة نشر التواصل', kind: 'assoc', col: 'contact_consent', v: (x) => (x ? 1 : 0), personal: true },
  pres:      { l: 'اسم رئيس مجلس الإدارة', kind: 'contact', col: 'president_name', v: txt(120), personal: true },
  presEmail: { l: 'بريد الرئيس', kind: 'contact', col: 'president_email', v: email, personal: true },
  presMobile:{ l: 'جوال الرئيس', kind: 'contact', col: 'president_mobile', v: mobile, personal: true },
  del:       { l: 'اسم المفوض', kind: 'contact', col: 'delegate_name', v: txt(120), personal: true },
  delEmail:  { l: 'بريد المفوض', kind: 'contact', col: 'delegate_email', v: email, personal: true },
  delMobile: { l: 'جوال المفوض', kind: 'contact', col: 'delegate_mobile', v: mobile, personal: true },
  exec:      { l: 'اسم المدير التنفيذي', kind: 'contact', col: 'exec_name', v: txt(120), personal: true },
  execEmail: { l: 'بريد المدير التنفيذي', kind: 'contact', col: 'exec_email', v: email, personal: true },
  execMobile:{ l: 'جوال المدير التنفيذي', kind: 'contact', col: 'exec_mobile', v: mobile, personal: true },
  repName:   { l: 'اسم ممثل البيانات', kind: 'contact', col: 'rep_name', v: txt(120), personal: true },
  repRole:   { l: 'صفة ممثل البيانات', kind: 'contact', col: 'rep_role', v: txt(80), personal: true },
  repEmail:  { l: 'بريد ممثل البيانات', kind: 'contact', col: 'rep_email', v: email, personal: true },
  repMobile: { l: 'جوال ممثل البيانات', kind: 'contact', col: 'rep_mobile', v: mobile, personal: true },
};

// أعمدة صفحة الجمعية (0027) قد لا تكون أُضيفت بعد: الحقول تختفي من النماذج إلى أن تُفعَّل، ولا يتعطل شيء
let PAGE_COLS = false;
export async function pageCols(env) {
  if (!PAGE_COLS) PAGE_COLS = (await env.DB.prepare('PRAGMA table_info(association_profiles)').all()).results.some((c) => c.name === 'visit');
  return PAGE_COLS;
}

export async function collectPersonal(env) {
  const r = await env.DB.prepare("SELECT value FROM settings WHERE key = 'collect_personal'").first();
  return r && r.value === '1';
}

// current values of an association, in portal field keys
export async function currentValues(env, id, withPersonal) {
  const a = await env.DB.prepare(
    `SELECT a.id, a.name_ar AS n, a.license_no AS lic, g.name_ar AS gov, f1.name_ar AS grp, f2.name_ar AS s1, f3.name_ar AS s2,
            a.founded_on AS founded, a.license_expires_on AS exp, a.license_issued_on AS issued, a.contact_consent AS consent,
            p.short_name AS short, p.about, p.website AS web, p.social, p.beneficiaries AS ben, p.programs AS progs, p.logo_key AS logo,
            p.staff_count AS staff, p.volunteers_count AS vols, p.vol_hours AS volHours, p.vol_opps AS volOpps, p.vol_year AS volYear, p.phone_official AS phone, p.address, p.postal_code AS postal, p.po_box AS pobox, p.donate_url AS donate, p.exec_since AS execSince, p.exec_type AS execType, p.rep_is AS repIs, p.vol_status AS volSt, p.vol_ref AS volRef, p.vol_last_on AS volLast, p.ehsan_status AS ehsanSt, p.ehsan_ref AS ehsanRef, p.ncnp_pending AS ncnpPending, p.gov_score AS govScore, p.gov_score_year AS govScoreYear, p.beneficiaries_count AS benef, p.last_assembly_on AS assembly, p.fin_year AS finYear, p.revenue_band AS revBand, p.scope_type AS scope, p.scope_govs AS scopeGovs, p.branches
       FROM associations a JOIN governorates g ON g.id = a.governorate_id
       JOIN fields f3 ON f3.id = a.field_id JOIN fields f2 ON f2.id = f3.parent_id JOIN fields f1 ON f1.id = f2.parent_id
       LEFT JOIN association_profiles p ON p.association_id = a.id
      WHERE a.id = ?1 AND a.deleted_at IS NULL`).bind(id).first();
  if (!a) fail(404, 'not_found', 'الجمعية غير موجودة');
  a.ben = a.ben ? JSON.parse(a.ben) : [];
  a.page = await pageCols(env);
  if (a.page) { const x = (await env.DB.prepare('SELECT vision, page_nums, nums_src, awards, guides, visit FROM association_profiles WHERE association_id = ?1').bind(id).first()) || {}; for (const [k, f] of Object.entries(UFIELDS)) if (f.page) a[k] = x[f.col] ?? null; }
  try { a.scopeGovs = a.scopeGovs ? JSON.parse(a.scopeGovs) : []; } catch { a.scopeGovs = []; }
  a.consent = !!a.consent;
  a.ncnpPending = a.ncnpPending ? JSON.parse(a.ncnpPending) : [];
  if (withPersonal) {
    const c = await env.DB.prepare('SELECT * FROM association_contacts WHERE association_id = ?1').bind(id).first();
    for (const [k, f] of Object.entries(UFIELDS)) if (f.kind === 'contact') a[k] = c ? c[f.col] : null;
  }
  return a;
}

// ─── links ───
// رمز الرابط مشتق من مفتاح المنصة ووقت إنشائه، فيُعاد عرضه للفريق للتذكير دون حفظه في قاعدة البيانات.
// الروابط الأقدم من هذا رموزها عشوائية ولا يمكن عرضها من جديد (وقت إنشائها بلا أجزاء الثانية).
async function linkTokens(env, rows) {
  const k = await crypto.subtle.importKey('raw', Uint8Array.from((await sessionKey(env)).match(/../g).map((x) => parseInt(x, 16))), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return Promise.all(rows.map(async (r) => b64url(new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(`link.${r.association_id}.${r.created_at}`))))));
}
export async function createLinks(env, req, user, body) {
  // لقطات المؤشر المرسلة مع الروابط (من اللوحة) تُحفظ لتعرضها صفحة التحديث
  if (body.hs && typeof body.hs === 'object') {
    const st = Object.entries(body.hs).slice(0, 600).filter(([k, v]) => Number(k) > 0 && v && typeof v === 'object').map(([k, v]) => {
      const j = JSON.stringify(v); return j.length <= 6000 ? env.DB.prepare('INSERT INTO association_profiles (association_id, hs_snap) VALUES (?1, ?2) ON CONFLICT(association_id) DO UPDATE SET hs_snap = excluded.hs_snap').bind(Number(k), j) : null; }).filter(Boolean);
    for (let i = 0; i < st.length; i += 90) await env.DB.batch(st.slice(i, i + 90));
  }
  const ids = [...new Set((body.association_ids || []).map(Number).filter((n) => Number.isInteger(n) && n > 0))];
  if (!ids.length) fail(422, 'invalid', 'اختر جمعية واحدة على الأقل');
  if (ids.length > 600) fail(422, 'invalid', 'الحد الأقصى 600 رابط في المرة');
  const days = Math.min(Math.max(Number(body.days) || 30, 1), 90);
  const origin = new URL(req.url).origin;
  const rows = [], ins = [];
  const { results: names } = await env.DB.prepare(
    `SELECT a.id, a.name_ar AS name, a.license_no AS lic, g.name_ar AS gov FROM associations a JOIN governorates g ON g.id = a.governorate_id
      WHERE a.deleted_at IS NULL AND a.id IN (SELECT value FROM json_each(?1))`).bind(JSON.stringify(ids)).all();
  const withPin = body.pin !== false, now = new Date(), at = now.toISOString(), until = new Date(now.getTime() + days * 864e5).toISOString().slice(0, 19) + 'Z';
  const tokens = await linkTokens(env, names.map((a) => ({ association_id: a.id, created_at: at })));
  for (const [i, a] of names.entries()) {
    const token = tokens[i];
    const pin = withPin ? String(crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000) : null;
    ins.push([a.id, await sha256(token), pin ? await sha256(token + ':' + pin) : null]);
    rows.push({ association_id: a.id, name: a.name, lic: a.lic, gov: a.gov, url: `${origin}/u/${token}`, pin, expires: until });
  }
  // جملتان في عملية واحدة مهما كان العدد (حد D1 مئة متغير): لا تُلغى روابط قديمة إلا وقد أُنشئت الجديدة
  const stmts = [env.DB.prepare(`INSERT INTO update_links (association_id, token_hash, pin_hash, created_by, created_at, expires_at)
    SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]'), json_extract(value, '$[2]'), ?2, ?3, ?4 FROM json_each(?1)`).bind(JSON.stringify(ins), user.email, at, until)];
  if (body.replace !== false) // one active link per association: revoke older ones
    stmts.unshift(env.DB.prepare(`UPDATE update_links SET revoked_at = ${NOW} WHERE revoked_at IS NULL AND association_id IN (SELECT json_extract(value, '$[0]') FROM json_each(?1))`).bind(JSON.stringify(ins)));
  await env.DB.batch(stmts);
  await audit(env, req, user.email, 'create', 'update_links', null, null, { count: rows.length, days });
  return { days, links: rows };
}

/** يعيد عنوان الرابط الساري نفسه للفريق: للتذكير أو لإعادة الإرسال */
export async function showLinks(env, req, user, body) {
  const ids = [...new Set((body.ids || []).map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 600), rows = [];
  if (!ids.length) fail(422, 'invalid', 'اختر رابطًا واحدًا على الأقل');
  for (let i = 0; i < ids.length; i += 90) rows.push(...(await env.DB.prepare(
    `SELECT l.id, l.association_id, l.token_hash, l.created_at, l.expires_at, (l.pin_hash IS NOT NULL) AS has_pin, a.name_ar AS name, a.license_no AS lic, g.name_ar AS gov
       FROM update_links l JOIN associations a ON a.id = l.association_id JOIN governorates g ON g.id = a.governorate_id
      WHERE l.revoked_at IS NULL AND l.expires_at > ${NOW} AND l.id IN (${ids.slice(i, i + 90).map(() => '?').join(',')})`).bind(...ids.slice(i, i + 90)).all()).results);
  const T = await linkTokens(env, rows), origin = new URL(req.url).origin, links = [];
  for (const [i, r] of rows.entries()) if (!r.has_pin && await sha256(T[i]) === r.token_hash) links.push({ id: r.id, association_id: r.association_id, name: r.name, lic: r.lic, gov: r.gov, url: `${origin}/u/${T[i]}`, expires: r.expires_at });
  if (!links.length) fail(409, 'not_showable', 'هذا الرابط لا يمكن عرضه من جديد. أنشئ رابطًا جديدًا.');
  await audit(env, req, user.email, 'reveal', 'update_links', null, null, { count: links.length });
  return { links };
}
/** فُتحت رسالة التذكير: يراه الفريق كله فلا تُذكَّر الجمعية مرتين */
export async function remindedLink(env, req, user, id) {
  if (!await env.DB.prepare('SELECT id FROM update_links WHERE id = ?1').bind(id).first()) fail(404, 'not_found', 'الرابط غير موجود');
  await audit(env, req, user.email, 'remind', 'update_links', id);
}
/** فُتحت رسالة الرابط أو نُسخت أول مرة: يميّز ما أُرسل فعلًا مما أُنشئ فقط، ويراه الفريق كله */
export async function sentLinks(env, req, user, body) {
  const ids = [...new Set((Array.isArray(body.ids) ? body.ids : []).map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 600);
  if (!ids.length) fail(422, 'invalid', 'اختر رابطًا واحدًا على الأقل');
  await env.DB.prepare(`INSERT INTO audit_log (actor_email, action, entity, entity_id, ip) SELECT ?2, 'send', 'update_links', id, ?3 FROM update_links WHERE id IN (SELECT value FROM json_each(?1))`)
    .bind(JSON.stringify(ids), user.email, req.headers.get('CF-Connecting-IP') || '').run();
}
export async function openedLink(env, link) {
  await env.DB.prepare(`UPDATE update_links SET opens = opens + 1, last_opened_at = ${NOW} WHERE id = ?1`).bind(link.id).run();
}

export async function listLinks(env, params, latest = false) {
  const id = Number(params.get('association_id')) || null;
  const { results } = await env.DB.prepare(
    `SELECT l.id, l.association_id, a.name_ar AS name, l.created_by, l.created_at, l.expires_at, l.revoked_at, l.last_opened_at, l.opens, l.submissions, (l.pin_hash IS NOT NULL) AS has_pin,
            CASE WHEN l.revoked_at IS NOT NULL THEN 'revoked' WHEN l.expires_at < ${NOW} THEN 'expired' ELSE 'active' END AS state
       FROM update_links l JOIN associations a ON a.id = l.association_id
      ${id ? 'WHERE l.association_id = ?1' : latest ? 'WHERE l.id IN (SELECT max(id) FROM update_links GROUP BY association_id)' : ''} ORDER BY l.id DESC LIMIT ${latest && !id ? 5000 : 1000}`).bind(...(id ? [id] : [])).all();
  const { results: rem } = await env.DB.prepare("SELECT entity_id AS id, action, max(at) AS at FROM audit_log WHERE entity = 'update_links' AND action IN ('remind', 'send') GROUP BY entity_id, action").all();
  const on = (a) => new Map(rem.filter((r) => r.action === a).map((r) => [Number(r.id), r.at])), R = on('remind'), S = on('send');
  // can_show: رابط بلا رمز أُنشئ بالاشتقاق، فيمكن إرساله من جديد
  return results.map((r) => ({ ...r, reminded_at: R.get(r.id) || null, sent_at: S.get(r.id) || null, can_show: r.state === 'active' && !r.has_pin && r.created_at.includes('.') }));
}

export async function revokeLink(env, req, user, id) {
  const r = await env.DB.prepare(`UPDATE update_links SET revoked_at = ${NOW} WHERE id = ?1 AND revoked_at IS NULL`).bind(id).run();
  if (!r.meta.changes) fail(404, 'not_found', 'الرابط غير موجود أو ملغى');
  await audit(env, req, user.email, 'delete', 'update_links', id);
}

export async function resolveLink(env, req, token) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token || '')) return null;
  const ip = req.headers.get('CF-Connecting-IP') || '';
  const bad = await env.DB.prepare(
    `SELECT count(*) AS n FROM audit_log WHERE action = 'link_invalid' AND ip = ?1 AND at > strftime('%Y-%m-%dT%H:%M:%SZ','now','-15 minutes')`).bind(ip).first();
  if (bad.n >= 20) fail(429, 'rate_limited', 'محاولات كثيرة. حاول لاحقاً.');
  const l = await env.DB.prepare(
    `SELECT id, association_id, expires_at, pin_hash FROM update_links WHERE token_hash = ?1 AND revoked_at IS NULL AND expires_at > ${NOW}`
  ).bind(await sha256(token)).first();
  if (!l) {
    await env.DB.prepare("INSERT INTO audit_log (actor_email, action, entity, ip) VALUES ('anonymous','link_invalid','update_links',?1)").bind(ip).run();
    return null;
  }
  return l;
}

export async function portalPayload(env, link) {
  await env.DB.prepare(`UPDATE update_links SET opens = opens + 1, last_opened_at = ${NOW} WHERE id = ?1`).bind(link.id).run();
  const personal = await collectPersonal(env);
  const cur = await currentValues(env, link.association_id, personal);
  if (cur.logo) cur.logo = `/u-logo/${link.association_id}`;
  const { results } = await env.DB.prepare(
    "SELECT changes FROM update_requests WHERE association_id = ?1 AND status = 'pending' AND link_id IS NOT NULL").bind(link.association_id).all();
  const pending = [...new Set(results.flatMap((r) => Object.keys(JSON.parse(r.changes))))];
  const { results: govs } = await env.DB.prepare('SELECT name_ar AS n FROM governorates ORDER BY sort').all();
  // notes the association should fix: council notes (visible) + computed data-quality checks
  const [ad, ct, nt, pr, fl, ap] = await env.DB.batch([
    env.DB.prepare('SELECT * FROM v_admin_associations WHERE id = ?1').bind(link.association_id),
    env.DB.prepare('SELECT * FROM association_contacts WHERE association_id = ?1').bind(link.association_id),
    env.DB.prepare("SELECT id, field, text, created_at FROM association_notes WHERE association_id = ?1 AND status = 'open' AND visible = 1 ORDER BY id").bind(link.association_id),
    env.DB.prepare('SELECT * FROM association_profiles WHERE association_id = ?1').bind(link.association_id),
    env.DB.prepare("SELECT count(*) AS n FROM association_notes WHERE association_id = ?1 AND status = 'open' AND kind IS NOT NULL").bind(link.association_id),
    env.DB.prepare("SELECT count(*) AS n FROM update_requests WHERE association_id = ?1 AND status IN ('approved','partial')").bind(link.association_id),
  ]);
  const notes = [
    ...nt.results.map((n) => ({ f: n.field, t: n.text, src: 'council' })),
    ...dataIssues(ad.results[0] || {}, ct.results[0] || {}).filter((x) => personal || !['mobile', 'email', 'pres', 'presEmail', 'del', 'delEmail'].includes(x.f)).map((x) => ({ ...x, src: 'check' })),
  ];
  // مؤشر الصحة في الصفحة: لقطة اللوحة + حقائق غير شخصية (وجود البيانات لا قيمها)
  const p0 = pr.results[0] || {}, c0 = ct.results[0] || {};
  let snap = null; try { snap = p0.hs_snap ? JSON.parse(p0.hs_snap) : null; } catch { snap = null; }
  const hs = { snap, hx: healthFacts(p0, c0), flags: fl.results[0]?.n || 0, approved: ap.results[0]?.n || 0,
    has: { email: !!c0.email, mobile: !!c0.mobile, pres: !!c0.president_name, del: !!c0.delegate_name, exec: !!c0.exec_name, rep: !!c0.rep_name } };
  return { a: cur, pending, personal, expires: link.expires_at, govs: govs.map((g) => g.n), notes, hs };
}

// ─── PIN gate ────────────────────────────────────────────
async function sessionKey(env) {
  let r = await env.DB.prepare("SELECT value FROM settings WHERE key = 'session_key'").first();
  if (!r) {
    await env.DB.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('session_key', ?1)").bind(hex(crypto.getRandomValues(new Uint8Array(32)))).run();
    r = await env.DB.prepare("SELECT value FROM settings WHERE key = 'session_key'").first();
  }
  return r.value;
}
async function sign(env, msg) {
  const k = await crypto.subtle.importKey('raw', Uint8Array.from((await sessionKey(env)).match(/../g).map((x) => parseInt(x, 16))), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(msg)));
}
const eqs = (a, b) => { if (a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; };
const UCOOKIE = 'asir_u', UHOURS = 12;

// تعريف مختصر بالجمعية لصفحة رمز الدخول: اسمها ورقم ترخيصها ومحافظتها وشعارها فقط (حامل الرابط يعرفها أصلاً) — لا بيانات شخصية
export async function linkIntro(env, link) {
  const a = await env.DB.prepare(
    `SELECT a.name_ar AS n, a.license_no AS lic, g.name_ar AS gov, (p.logo_key IS NOT NULL) AS logo
       FROM associations a JOIN governorates g ON g.id = a.governorate_id LEFT JOIN association_profiles p ON p.association_id = a.id
      WHERE a.id = ?1`).bind(link.association_id).first();
  return a ? { ...a, id: link.association_id, expires: link.expires_at } : null;
}

export async function pinOk(env, req, link) {
  if (!link.pin_hash) return true;
  const m = (req.headers.get('Cookie') || '').match(/(?:^|;\s*)asir_u=([^;]+)/);
  if (!m) return false;
  const [id, exp, sig] = m[1].split('.');
  if (Number(id) !== link.id || !exp || Number(exp) < Date.now() / 1000 || !sig) return false;
  return eqs(await sign(env, `u.${id}.${exp}`), sig);
}

export async function verifyPin(env, req, link, token) {
  const f = await env.DB.prepare(
    `SELECT count(*) AS n FROM audit_log WHERE action = 'pin_failed' AND entity = 'update_links' AND entity_id = ?1 AND at > strftime('%Y-%m-%dT%H:%M:%SZ','now','-30 minutes')`
  ).bind(String(link.id)).first();
  if (f.n >= 5) return { ok: false, locked: true, message: 'أُوقف الدخول مؤقتاً بعد 5 محاولات خاطئة. حاول بعد 30 دقيقة أو اطلب رمزاً جديداً من المجلس.' };
  const form = await req.formData();
  const pin = String(form.get('pin') || '').replace(/\D/g, '');
  if (pin.length !== 6 || !eqs(await sha256(token + ':' + pin), link.pin_hash)) {
    await env.DB.prepare("INSERT INTO audit_log (actor_email, action, entity, entity_id, ip) VALUES ('anonymous','pin_failed','update_links',?1,?2)")
      .bind(String(link.id), req.headers.get('CF-Connecting-IP')).run();
    const left = 4 - f.n;
    return { ok: false, message: left > 0 ? `رمز الدخول غير صحيح. متبقٍ ${left} ${left > 2 ? 'محاولات' : 'محاولة'}.` : 'رمز الدخول غير صحيح.' };
  }
  const exp = Math.floor(Date.now() / 1000) + UHOURS * 3600;
  const sig = await sign(env, `u.${link.id}.${exp}`);
  return { ok: true, cookie: `${UCOOKIE}=${link.id}.${exp}.${sig}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${UHOURS * 3600}` };
}

// ─── ما تعرضه صفحة الرابط الخفيفة ───
const PERSONAL_ESS = ['email', 'mobile', 'rep', 'pres'];
const REP_KEYS = ['repIs', 'repName', 'repRole', 'repMobile', 'del', 'delMobile', 'exec', 'execMobile', 'presMobile'];
const REP_AT = { 'المفوض': ['del', 'delMobile'], 'المدير التنفيذي': ['exec', 'execMobile'], 'رئيس مجلس الإدارة': ['pres', 'presMobile'] };
const today = () => new Date().toISOString().slice(0, 10);
/** قيمة البند المسجّلة كاملة، أو null إن كان ناقصًا أو لا يصح تأكيده (ترخيص منتهٍ) */
function essValue(c, k) {
  if (k === 'cls') return c.grp ? [c.grp, c.s1, c.s2] : null;
  if (k === 'scope') return c.scope ? [c.scope, c.scope === 'govs' ? c.scopeGovs : []] : null;
  if (k === 'ben') return c.ben && c.ben.length ? c.ben : null;
  if (k === 'exp') return c.exp && c.exp >= today() ? c.exp : null;
  if (k === 'rep') { const W = REP_AT[c.repIs], v = W ? [c.repIs, c[W[0]], c[W[1]]] : [c.repRole, c.repName, c.repMobile]; return v[1] && v[2] ? v : null; }
  return c[k] || null;
}
const essSigs = async (cur, keys) => Object.fromEntries(await Promise.all(keys.map(async (k) => [k, (await sha256(JSON.stringify(essValue(cur, k)))).slice(0, 16)])));
// الرابط بلا رمز، فلا تخرج معه أسماء ولا أرقام كاملة: ما يكفي ليعرفها صاحبها
const hideName = (v) => { const w = String(v || '').trim().split(/\s+/).filter(Boolean); return !w.length ? '' : (w.length > 1 ? [w[0], w[w.length - 1]] : w).map((x) => x.slice(0, 2) + '•••').join(' '); };
const hideTel = (v) => (v ? 'ينتهي بالرقمين ' + String(v).slice(-2) : '');
const hideMail = (v) => { const [a, d] = String(v || '').split('@'); return d ? `${a.slice(0, 2)}•••@${d}` : ''; };
const arDate = (v) => (v ? new Date(v + 'T00:00:00Z').toLocaleDateString('ar-SA-u-nu-latn-ca-gregory', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
const SCOPE_AR = { hq: 'محافظة المقر فقط', region: 'منطقة عسير كاملة', national: 'على مستوى المملكة' };
const ESS_AR = { n: 'اسم الجمعية', lic: 'رقم الترخيص', exp: 'انتهاء الترخيص', gov: 'المقر', cls: 'التصنيف', scope: 'نطاق الخدمة', about: 'نبذة عن الجمعية', ben: 'من تخدمون', email: 'البريد الرسمي', mobile: 'جوال واتساب', rep: 'ممثل البيانات', pres: 'رئيس مجلس الإدارة' };

// نتيجة آخر مراجعة لردّ الجمعية: ما اعتُمد وما لم يُعتمد، بأسماء البنود
function lastReview(r) {
  if (!r || !r.reviewed_at) return null;
  const keys = Object.keys(JSON.parse(r.changes)).filter((k) => k !== 'okItems' && UFIELDS[k]), ap = new Set(r.applied ? JSON.parse(r.applied) : []), L = (f) => [...new Set(keys.filter(f).map((k) => (UFIELDS[k].kind === 'note' ? 'التصنيف' : UFIELDS[k].l.replace(/ \(.*\)$/, ''))))];
  return { at: arDate(r.reviewed_at.slice(0, 10)), ok: L((k) => ap.has(k)), no: L((k) => !ap.has(k)) };
}
export async function pageState(env, link) {
  const personal = await collectPersonal(env), c = await currentValues(env, link.association_id, personal);
  const [nt, rq, gv, fd, lt] = await env.DB.batch([
    env.DB.prepare("SELECT text FROM association_notes WHERE association_id = ?1 AND status = 'open' AND visible = 1 AND kind IS NULL AND text NOT LIKE 'مطلوب استكمال:%' ORDER BY id DESC LIMIT 5").bind(link.association_id),
    env.DB.prepare("SELECT max(created_at) AS at FROM update_requests WHERE link_id = ?1 AND status = 'pending'").bind(link.id),
    env.DB.prepare('SELECT name_ar AS n FROM governorates ORDER BY sort'),
    env.DB.prepare('SELECT f1.name_ar AS g, f2.name_ar AS c, f3.name_ar AS s FROM fields f3 JOIN fields f2 ON f2.id = f3.parent_id JOIN fields f1 ON f1.id = f2.parent_id WHERE f3.level = 3 ORDER BY f1.id, f2.id, f3.id'),
    env.DB.prepare("SELECT changes, applied, reviewed_at FROM update_requests WHERE link_id = ?1 AND status != 'pending' ORDER BY reviewed_at DESC, id DESC LIMIT 1").bind(link.id),
  ]);
  const show = { exp: arDate(c.exp), cls: [...new Set([c.grp, c.s1, c.s2])].filter(Boolean).join('، '), ben: (c.ben || []).join('، '),
    scope: c.scope === 'govs' ? (c.scopeGovs || []).join('، ') || 'محافظات محددة' : SCOPE_AR[c.scope] || '' };
  const items = ESS.filter((k) => personal || !PERSONAL_ESS.includes(k)).map((k) => {
    const v = essValue(c, k), it = { k, l: ESS_AR[k], have: !!v };
    if (k === 'exp' && !v && c.exp) it.was = arDate(c.exp);
    if (v) it.v = k === 'email' ? hideMail(v) : k === 'mobile' ? hideTel(v) : k === 'pres' ? hideName(v) : k === 'rep' ? `${v[0] || 'ممثل البيانات'}، ${hideName(v[1])}، ${hideTel(v[2])}` : show[k] || v;
    return it;
  });
  const who = personal ? Object.fromEntries(Object.entries(REP_AT).map(([r, [n, m]]) => [r, [hideName(c[n]), hideTel(c[m])]])) : {};
  return { id: link.id, name: c.n, gov: c.gov, items, who, repIs: personal ? c.repIs : null, expires: arDate(link.expires_at.slice(0, 10)), sent: rq.results[0].at ? arDate(rq.results[0].at.slice(0, 10)) : '',
    last: lastReview(lt.results[0]), notes: nt.results.map((x) => x.text), govs: gv.results.map((x) => x.n), fields: fd.results.map((x) => [x.g, x.c, x.s]), max: { about: 400 },
    // قيم منشورة أصلًا: تُعبّأ في خانات التعديل
    cur: { n: c.n, lic: c.lic, exp: c.exp, gov: c.gov, grp: c.grp, s1: c.s1, s2: c.s2, scope: c.scope, scopeGovs: c.scopeGovs, about: c.about, ben: c.ben },
    more: { logo: c.logo ? `/u-logo/${link.association_id}` : '', progs: c.progs, web: c.web, social: c.social, ...(c.page ? { nums: c.nums, numsSrc: c.numsSrc, vision: c.vision, visit: c.visit, awards: c.awards, guides: c.guides } : {}) }, page: !!c.page };
}

// ─── submission (multipart: data = JSON, submitter_name, submitter_role, note, files logo / licFile) ───
export async function submitRequest(env, req, link, launch) {
  const form = await req.formData();
  let data;
  try { data = JSON.parse(form.get('data') || '{}'); } catch { fail(400, 'bad_json', 'صيغة غير صحيحة'); }
  const personal = await collectPersonal(env);
  const cur = await currentValues(env, link.association_id, personal);
  // الصفحة الخفيفة (v=2): يصل معها ما أكدته الجمعية كما هو، والخطأ يشير إلى حقله
  const v2 = form.get('v') === '2', okay = new Set();
  // الرابط بلا رمز لا يقبل إلا إرسال صفحته: الصيغة الأقدم تكشف هل طابق الرقم المكتوب المسجّل، وبلا حد للمحاولات
  if (launch && !link.pin_hash && !v2) fail(422, 'invalid', 'أعيدوا فتح الرابط ثم أرسلوا من الصفحة');
  if (v2) {
    const open = await env.DB.prepare("SELECT count(*) AS n FROM update_requests WHERE link_id = ?1 AND status = 'pending'").bind(link.id).first();
    if (open.n >= 10) fail(429, 'pending', 'وصلتنا عدة تحديثات من هذا الرابط ولم تُراجع بعد. تواصلوا مع المجلس لأي تعديل آخر.');
    if (!txt(120)(form.get('submitter_name'))) fail(422, 'invalid', 'اكتب اسمك', { field: 'submitter_name' });
    if (!txt(80)(form.get('submitter_role'))) fail(422, 'invalid', 'اختر صفتك في الجمعية', { field: 'submitter_role' });
  }
  const same = (a, b) => JSON.stringify(Array.isArray(a) ? [...a].sort() : a) === JSON.stringify(Array.isArray(b) ? [...b].sort() : b);
  const changes = {};
  for (const [k, raw] of Object.entries(data)) {
    const f = UFIELDS[k];
    if (!f || f.file || f.pubOnly) continue;
    if (f.personal && !personal) continue;
    if (f.page && !cur.page) continue;
    let nv;
    try { nv = f.v(raw); } catch (e) { if (v2 && e.status === 422) fail(422, 'invalid', `${f.l}: ${e.message}`, { field: k }); throw e; }
    const ov = k === 'consent' ? (cur.consent ? 1 : 0) : cur[k] ?? null;
    if (!same(nv ?? null, f.json ? (ov && ov.length ? ov : null) : ov)) changes[k] = { old: ov, new: nv };
    else if (v2 && nv != null) itemsOfReq([k]).forEach((x) => okay.add(x)); // كتبت المسجّل نفسه: تأكيد له
  }
  if (v2) {
    if (changes.nums && changes.nums.new && !(changes.numsSrc ? changes.numsSrc.new : cur.numsSrc)) fail(422, 'invalid', 'اكتب مصدر الأرقام وفترتها', { field: 'numsSrc' });
    let L = []; try { L = JSON.parse(form.get('ok') || '[]'); } catch { L = []; }
    (Array.isArray(L) ? L : []).forEach((x) => okay.add(String(x)));
    const changed = new Set(itemsOfReq(Object.keys(changes)));
    if (changes.grp || changes.s1 || changes.s2) changed.add('cls');
    if (REP_KEYS.some((k) => changes[k])) changed.add('rep');
    const ok = ESS.filter((k) => okay.has(k) && !changed.has(k) && essValue(cur, k));
    if (ok.length) changes.okItems = { old: null, new: ok, sig: await essSigs(cur, ok) };
  }
  if (changes.scopeGovs) await checkGovs(env, changes.scopeGovs.new);
  // التصنيف من دليل نوى: الدرجات الثلاث يجب أن تكون بنداً قائماً بالترتيب نفسه
  if (changes.grp || changes.s1 || changes.s2) {
    const g = (changes.grp ? changes.grp.new : cur.grp) || '', a = (changes.s1 ? changes.s1.new : cur.s1) || '', b = (changes.s2 ? changes.s2.new : cur.s2) || '';
    const ok = await env.DB.prepare(`SELECT f3.id FROM fields f3 JOIN fields f2 ON f2.id = f3.parent_id JOIN fields f1 ON f1.id = f2.parent_id
      WHERE f3.level = 3 AND f1.name_ar = ?1 AND f2.name_ar = ?2 AND f3.name_ar = ?3`).bind(g, a, b).first();
    if (!ok) fail(422, 'invalid', 'اختر التصنيف الرئيسي ثم الفرعي الأول ثم الثاني من القوائم');
  }
  if (changes.gov) {
    const g = await env.DB.prepare('SELECT id FROM governorates WHERE name_ar = ?1').bind(changes.gov.new).first();
    if (!g) fail(422, 'invalid', 'محافظة غير معروفة');
  }
  const files = {};
  const prefix = `requests/${link.association_id}/${Date.now().toString(36)}-${b64url(crypto.getRandomValues(new Uint8Array(6)))}`;
  for (const [k, f] of Object.entries(UFIELDS)) {
    if (!f.file) continue;
    const file = form.get(k);
    if (!file || typeof file === 'string' || !file.size) continue;
    if (!f.file.types.includes(file.type)) fail(422, 'invalid', `نوع ملف غير مدعوم: ${f.l}`);
    if (file.size > f.file.max * 1048576) fail(413, 'payload_too_large', `${f.l}: الحد ${f.file.max} ميجابايت`);
    const ext = { 'image/png': 'png', 'image/svg+xml': 'svg', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'application/pdf': 'pdf' }[file.type];
    const key = `${prefix}/${k}.${ext}`;
    await env.FILES.put(key, file.stream(), { httpMetadata: { contentType: file.type } });
    files[k] = { key, name: String(file.name || '').slice(0, 120), type: file.type, size: file.size };
    changes[k] = { old: k === 'logo' ? cur.logo || null : null, new: key };
  }
  // تأكيد ما عُبّئ من السجل الوطني كما هو: يُرفع عن الحقول علامة «بانتظار التأكيد» مباشرة (الجمعية نفسها عبر رابطها برمز الدخول)
  let confirmed = [];
  try { confirmed = JSON.parse(form.get('confirm') || '[]'); } catch { confirmed = []; }
  const pend = cur.ncnpPending || [];
  confirmed = Array.isArray(confirmed) ? confirmed.filter((k) => pend.includes(k) && !changes[k]) : [];
  if (confirmed.length) {
    const left = pend.filter((k) => !confirmed.includes(k) && !changes[k]);
    await env.DB.prepare('UPDATE association_profiles SET ncnp_pending = ?2 WHERE association_id = ?1').bind(link.association_id, left.length ? JSON.stringify(left) : null).run();
    await audit(env, req, 'link:' + link.id, 'update', 'association_profiles', link.association_id, null, { ncnp_confirmed: confirmed });
  }
  if (!Object.keys(changes).length) { if (confirmed.length) return { id: null, fields: [], confirmed }; fail(422, 'empty', 'لا توجد تعديلات جديدة'); }
  const who = txt(120)(form.get('submitter_name')), role = txt(80)(form.get('submitter_role')), note = txt(600)(form.get('note'));
  const r = await env.DB.prepare(
    `INSERT INTO update_requests (association_id, link_id, changes, files, submitter_name, submitter_role, note) VALUES (?1,?2,?3,?4,?5,?6,?7) RETURNING id`
  ).bind(link.association_id, link.id, JSON.stringify(changes), v2 || Object.keys(files).length ? JSON.stringify(v2 ? { ...files, _v: 2 } : files) : null, who, role, note).first();
  await env.DB.prepare('UPDATE update_links SET submissions = submissions + 1 WHERE id = ?1').bind(link.id).run();
  await audit(env, req, 'link:' + link.id, 'create', 'update_requests', r.id, null, { association_id: link.association_id, fields: Object.keys(changes) });
  return v2 ? { id: r.id } : { id: r.id, fields: Object.keys(changes), confirmed };
}

// ─── صفحة التحديث العامة /update: ممثل الجمعية يعدّل المنشور مباشرة دون انتظار رابط ───
// المرسل لم يُتحقق من صفته: لا تُقبل إلا الحقول المنشورة أصلاً، ولا ملفات ولا بيانات أشخاص، ولا يُعتمد شيء قبل أن يؤكد الفريق صفته.
const PUBLIC_FIELDS = ['short', 'about', 'vision', 'web', 'social', 'ben', 'progs', 'scope', 'scopeGovs', 'branches', 'nums', 'numsSrc', 'awards', 'guides', 'visit', 'fixNote', 'wantLink'];
export async function submitPublic(env, req, lic, body) {
  if (body && body.website) return { id: null, fields: [] }; // حقل فخ للروبوتات
  const a = await env.DB.prepare('SELECT id FROM associations WHERE license_no = ?1 AND is_published = 1 AND closed_on IS NULL AND deleted_at IS NULL').bind(String(lic)).first();
  if (!a) fail(404, 'not_found', 'الجمعية غير موجودة في الدليل');
  const who = txt(120)(body.name), role = txt(80)(body.role);
  if (!who || who.length < 2) fail(422, 'invalid', 'اكتب اسمك');
  if (!role || role.length < 2) fail(422, 'invalid', 'اكتب صفتك في الجمعية');
  const by = { email: email(body.email), phone: phone(body.phone) };
  if (!by.email && !by.phone) fail(422, 'invalid', 'اكتب الجوال أو البريد للتحقق من صفتك');
  if (body.agree !== true) fail(422, 'invalid', 'أكّد أنك مخوّل بتحديث بيانات الجمعية');
  const cur = await currentValues(env, a.id, false), changes = {}, data = body.data && typeof body.data === 'object' ? body.data : {};
  for (const k of PUBLIC_FIELDS) {
    const f = UFIELDS[k];
    if (!(k in data) || (f.page && !cur.page)) continue;
    let nv;
    try { nv = f.v(data[k]) ?? null; } catch (e) { if (e.status === 422) fail(422, 'invalid', `${f.l}: ${e.message}`, { field: k }); throw e; }
    const ov = f.pubOnly ? null : cur[k] ?? null;
    if (JSON.stringify(nv) !== JSON.stringify(f.json && ov && !ov.length ? null : ov)) changes[k] = { old: ov, new: nv };
  }
  if (changes.scopeGovs) await checkGovs(env, changes.scopeGovs.new);
  if (changes.nums && changes.nums.new && !(changes.numsSrc ? changes.numsSrc.new : cur.numsSrc)) fail(422, 'invalid', 'اكتب مصدر الأرقام وفترتها', { field: 'numsSrc' });
  if (!Object.keys(changes).length) fail(422, 'empty', 'لا توجد تعديلات جديدة');
  const ip = req.headers.get('CF-Connecting-IP') || '';
  const [mine, open] = await env.DB.batch([
    env.DB.prepare("SELECT count(*) AS n FROM audit_log WHERE action = 'create' AND entity = 'update_requests' AND actor_email = 'public' AND ip = ?1 AND at > strftime('%Y-%m-%dT%H:%M:%SZ','now','-1 hour')").bind(ip),
    env.DB.prepare("SELECT count(*) AS n FROM update_requests WHERE association_id = ?1 AND link_id IS NULL AND status = 'pending'").bind(a.id),
  ]);
  if (mine.results[0].n >= 20) fail(429, 'rate_limited', 'وصلتنا طلبات كثيرة من شبكتك خلال ساعة. حاول بعد ساعة، أو راسلنا على info.ase@ccsa.org.sa');
  if (open.results[0].n >= 5) fail(429, 'pending', 'لدى المجلس طلبات تحديث لهذه الجمعية قيد المراجعة. تواصل معنا إن كان لديك تعديل عاجل.');
  const r = await env.DB.prepare('INSERT INTO update_requests (association_id, link_id, changes, files, submitter_name, submitter_role) VALUES (?1, NULL, ?2, ?3, ?4, ?5) RETURNING id')
    .bind(a.id, JSON.stringify(changes), JSON.stringify({ _by: by }), who, role).first();
  await audit(env, req, 'public', 'create', 'update_requests', r.id, null, { association_id: a.id, fields: Object.keys(changes) });
  return { id: r.id, fields: Object.keys(changes) };
}

// ─── council side ────────────────────────────────────────
export async function listRequests(env, params) {
  const st = params.get('status');
  const { results } = await env.DB.prepare(
    `SELECT r.id, r.association_id, a.name_ar AS name, a.license_no AS lic, g.name_ar AS gov, r.status, (r.link_id IS NULL) AS direct, r.changes, r.submitter_name, r.submitter_role,
            r.created_at, r.reviewed_by, r.reviewed_at
       FROM update_requests r JOIN associations a ON a.id = r.association_id JOIN governorates g ON g.id = a.governorate_id
      ${st ? 'WHERE r.status = ?1' : ''} ORDER BY CASE r.status WHEN 'pending' THEN 0 ELSE 1 END, r.id DESC LIMIT 500`).bind(...(st ? [st] : [])).all();
  return results.map((r) => ({ ...r, fields: Object.keys(JSON.parse(r.changes)).map((k) => (UFIELDS[k] || { l: k }).l), changes: undefined }));
}

// بنود الترخيص: تُطابَق مع الشهادة قبل اعتمادها
export const OFFICIAL = ['n', 'lic', 'gov', 'exp', 'grp', 's1', 's2'];
export async function getRequest(env, id, withContact = false) {
  const r = await env.DB.prepare(
    `SELECT r.*, a.name_ar AS name, a.license_no AS lic, g.name_ar AS gov, (SELECT u.name_ar FROM users u WHERE u.email = r.reviewed_by) AS reviewer FROM update_requests r
       JOIN associations a ON a.id = r.association_id JOIN governorates g ON g.id = a.governorate_id WHERE r.id = ?1`).bind(id).first();
  if (!r) fail(404, 'not_found', 'الطلب غير موجود');
  const changes = JSON.parse(r.changes);
  // أثناء المراجعة: القيمة المسجّلة الآن لا وقت الإرسال، والبند الذي وصل فيه رد أحدث يُعلَّم
  const now = r.status === 'pending' ? await currentValues(env, r.association_id, true).catch(() => null) : null, later = new Set();
  if (now) for (const x of (await env.DB.prepare("SELECT changes FROM update_requests WHERE association_id = ?1 AND status = 'pending' AND id > ?2").bind(r.association_id, id).all()).results) Object.keys(JSON.parse(x.changes)).forEach((k) => later.add(k));
  const items = Object.entries(changes).map(([k, c]) => {
    if (now && k in now && k !== 'consent' && !(UFIELDS[k] || {}).file) c = { ...c, old: now[k] ?? null };
    const f = UFIELDS[k] || { l: k };
    const isFile = !!f.file;
    const hide = (v) => (f.personal && !withContact ? maskAny(v) : v);
    return { k, l: f.l, kind: f.kind, personal: !!f.personal, file: isFile, official: OFFICIAL.includes(k) || undefined, dup: (k !== 'okItems' && later.has(k)) || undefined,
      old: isFile ? (c.old ? '/api/files/' + c.old : null) : hide(c.old),
      new: isFile ? '/api/files/' + c.new : k === 'okItems' ? c.new.map((x) => ESS_AR[x] || x) : hide(c.new) };
  });
  let by = null; try { by = (JSON.parse(r.files || '{}') || {})._by || null; } catch { by = null; }
  return { ...r, changes: undefined, files: undefined, direct: !r.link_id, by: withContact ? by : null, items, applied: r.applied ? JSON.parse(r.applied) : null };
}

export async function reviewRequest(env, req, user, id, body) {
  const r = await env.DB.prepare('SELECT * FROM update_requests WHERE id = ?1').bind(id).first();
  if (!r) fail(404, 'not_found', 'الطلب غير موجود');
  if (r.status !== 'pending') fail(409, 'already_reviewed', 'تمت مراجعة هذا الطلب مسبقاً');
  // يُحجز الطلب لمراجع واحد قبل تطبيق أي شيء؛ والحجز الذي انقطع صاحبه يسقط بعد دقيقة
  const mine = await env.DB.prepare(`UPDATE update_requests SET reviewed_by = ?2, reviewed_at = ${NOW} WHERE id = ?1 AND status = 'pending' AND (reviewed_at IS NULL OR reviewed_at < strftime('%Y-%m-%dT%H:%M:%SZ','now','-1 minute')) RETURNING id`).bind(id, user.email).first();
  if (!mine) fail(409, 'in_review', 'يراجع زميلك هذا الطلب الآن. حدّث الصفحة بعد لحظات.');
  try { return await applyReview(env, req, user, id, body, r); } catch (e) {
    await env.DB.prepare("UPDATE update_requests SET reviewed_by = NULL, reviewed_at = NULL WHERE id = ?1 AND status = 'pending'").bind(id).run();
    throw e;
  }
}
async function applyReview(env, req, user, id, body, r) {
  const changes = JSON.parse(r.changes);
  const apply = body.decision === 'reject' ? [] : [...new Set(body.apply || [])].filter((k) => k in changes);
  if (body.field_id && body.decision !== 'reject') apply.push(...['grp', 's1', 's2'].filter((k) => k in changes && !apply.includes(k))); // التصنيف يُعتمد باختيار المراجع
  const note = txt(600)(body.note);
  const direct = !r.link_id, info = Object.keys(changes).filter((k) => UFIELDS[k] && UFIELDS[k].pubOnly && k !== 'okItems');
  let v2 = false; try { v2 = JSON.parse(r.files || '{}')?._v === 2; } catch { v2 = false; }
  // ما أكدته الجمعية كما هو يُؤكد فقط إن بقيت قيمته كما رأتها
  let okItems = [];
  if (apply.includes('okItems')) { const cur = await currentValues(env, r.association_id, true), S = await essSigs(cur, changes.okItems.new); okItems = changes.okItems.new.filter((k) => essValue(cur, k) && S[k] === (changes.okItems.sig || {})[k]); }
  if (v2 && apply.some((k) => REP_KEYS.includes(k))) okItems.push('rep');
  if (direct && body.decision !== 'reject' && body.verified !== true) fail(409, 'unverified', 'تحقق أولاً من صفة المرسل في الجمعية، ثم اعتمد الطلب');

  const assocPatch = {}, profile = {}, contact = {};
  for (const k of apply) {
    const f = UFIELDS[k], v = changes[k].new;
    if (!f) continue;
    if (f.kind === 'assoc') {
      if (f.gov) {
        const g = await env.DB.prepare('SELECT id FROM governorates WHERE name_ar = ?1').bind(v).first();
        if (!g) fail(422, 'invalid', 'محافظة غير معروفة');
        assocPatch.governorate_id = g.id;
      } else if (k === 'consent') {
        await env.DB.prepare(`UPDATE associations SET contact_consent = ?2, contact_consent_at = ${NOW}, updated_at = ${NOW} WHERE id = ?1`).bind(r.association_id, v ? 1 : 0).run();
      } else assocPatch[f.col] = v;
    } else if (f.kind === 'profile') profile[f.col] = f.json ? (v == null || (Array.isArray(v) && !v.length) ? null : JSON.stringify(v)) : v;
    else if (f.kind === 'contact') contact[f.col] = v;
  }
  // classification is chosen by the reviewer (level-3 field id), not typed by the association
  if (body.field_id) assocPatch.field_id = Number(body.field_id);

  if (Object.keys(assocPatch).length) {
    const diff = await updateAssociation(env, r.association_id, assocPatch);
    if (Object.keys(diff.after).length) await audit(env, req, user.email, 'update', 'associations', r.association_id, diff.before, { ...diff.after, via_request: id });
  }
  // نطاق غير «محافظات محددة» لا يحتفظ بقائمة محافظات
  if ('scope_type' in profile && profile.scope_type !== 'govs') profile.scope_govs = null;
  if (Object.keys(profile).length) {
    const cols = Object.keys(profile);
    await env.DB.prepare(
      `INSERT INTO association_profiles (association_id, ${cols.join(', ')}) VALUES (?1, ${cols.map((_, i) => `?${i + 2}`).join(', ')})
       ON CONFLICT(association_id) DO UPDATE SET ${cols.map((c) => `${c} = excluded.${c}`).join(', ')}, updated_at = ${NOW}`
    ).bind(r.association_id, ...cols.map((c) => profile[c])).run();
    await audit(env, req, user.email, 'update', 'association_profiles', r.association_id, null, { fields: cols, via_request: id });
  }
  if (Object.keys(contact).length) {
    if (!(await collectPersonal(env))) fail(409, 'personal_disabled', 'حفظ البيانات الشخصية غير مفعّل');
    const cols = Object.keys(contact);
    await env.DB.prepare(
      `INSERT INTO association_contacts (association_id, ${cols.join(', ')}) VALUES (?1, ${cols.map((_, i) => `?${i + 2}`).join(', ')})
       ON CONFLICT(association_id) DO UPDATE SET ${cols.map((c) => `${c} = excluded.${c}`).join(', ')}, updated_at = ${NOW}`
    ).bind(r.association_id, ...cols.map((c) => contact[c])).run();
    await audit(env, req, user.email, 'update', 'association_contacts', r.association_id, null, { fields: cols, via_request: id });
  }
  // ما أرسلته الجمعية واعتمده الفريق مؤكد من مصدره، والتصنيف يؤكده المراجع
  await stamp(env, r.association_id, { confirm: [...itemsOfReq(apply), ...okItems, ...(body.field_id ? ['cls'] : [])], by: user.email, src: direct ? 'صفحة التحديث' : 'رابط التحديث' });
  const all = Object.keys(changes).length - info.length;
  const status = body.decision !== 'reject' && !all ? 'approved' : !apply.length ? 'rejected' : apply.filter((k) => !info.includes(k)).length === all ? 'approved' : 'partial';
  await env.DB.prepare(
    `UPDATE update_requests SET status = ?2, reviewed_by = ?3, reviewed_at = ${NOW}, review_note = ?4, applied = ?5 WHERE id = ?1 AND status = 'pending'`
  ).bind(id, status, user.email, note, JSON.stringify(apply)).run();
  if (status !== 'rejected' && !direct) // راجعت الجمعية بياناتها: ما عُبّئ من السجل الوطني صار مؤكداً
    await env.DB.prepare(`UPDATE association_profiles SET ncnp_pending = NULL WHERE association_id = ?1`).bind(r.association_id).run();
  if (apply.length) // corrected fields close the council notes attached to them
    await env.DB.prepare(
      `UPDATE association_notes SET status = 'resolved', resolved_by = ?2, resolved_at = ${NOW} WHERE association_id = ?1 AND status = 'open' AND field IN (${apply.map((_, i) => `?${i + 3}`).join(',')})`
    ).bind(r.association_id, user.email, ...apply).run();
  await audit(env, req, user.email, 'review', 'update_requests', id, null, { status, applied: apply, field_id: body.field_id || null, ...(direct ? { sender_verified: body.verified === true } : {}) });
  return { status, applied: apply };
}

export async function serveFile(env, key, { download = false } = {}) {
  if (!/^(requests|assoc)\/\d+\/[A-Za-z0-9_-]+\/[A-Za-z]+\.(png|svg|jpg|webp|pdf)$/.test(key)) fail(404, 'not_found', 'الملف غير موجود');
  const o = await env.FILES.get(key);
  if (!o) fail(404, 'not_found', 'الملف غير موجود');
  return new Response(o.body, { headers: {
    'Content-Type': o.httpMetadata?.contentType || 'application/octet-stream',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:",
    'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, max-age=300',
    ...(download ? { 'Content-Disposition': 'attachment' } : {}),
  } });
}

export async function logoKey(env, associationId) {
  const r = await env.DB.prepare('SELECT logo_key FROM association_profiles WHERE association_id = ?1').bind(associationId).first();
  return r && r.logo_key;
}

// ─── asset pass for link holders (private mode) ──────────
// صفحات الروابط (/u/ و/d/) تحمّل ملفات البناء والخط؛ في الوضع الخاص تُحجب عن غير الفريق،
// فيُمنح حامل الرابط الصالح كعكة موقّعة قصيرة تسمح بملفات البناء فقط (لا بيانات فيها).
const ACOOKIE = 'asir_a';
export async function assetPassCookie(env) {
  const exp = Math.floor(Date.now() / 1000) + UHOURS * 3600;
  return `${ACOOKIE}=${exp}.${await sign(env, `a.${exp}`)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${UHOURS * 3600}`;
}
export async function assetPassOk(env, req) {
  const m = (req.headers.get('Cookie') || '').match(/(?:^|;\s*)asir_a=(\d+)\.([0-9a-f]+)/);
  if (!m || Number(m[1]) < Date.now() / 1000) return false;
  return eqs(await sign(env, `a.${m[1]}`), m[2]);
}
export { sha256, newToken, b64url, sign, eqs, NOW };
