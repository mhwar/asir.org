// رسائل التواصل وطلبات تأسيس الجمعيات: إرسال عام بحد للمعدل، وصندوق وارد لفريق المجلس.
import { fail } from './http.js';
import { audit } from './db.js';

const KINDS = ['general', 'consult', 'founding', 'partner', 'suggest', 'join', 'evreg'];
// أنواع تُخزَّن في details._k دون تعديل قيد الجدول (طلبات الخصوصية من صفحة سياسة الخصوصية)
const SUBKINDS = ['privacy', 'expert', 'need', 'update', 'assoc'];  // تُخزَّن بنوع general مع details._k (قيد CHECK في الجدول)
const outKind = (m, d) => (d && SUBKINDS.includes(d._k) ? d._k : m.kind);
const STATUSES = ['new', 'progress', 'done', 'archived'];
const clip = (v, n) => (v == null ? null : String(v).trim().slice(0, n) || null);

/** تفاصيل النماذج: نصوص وأرقام وقوائم نصوص فقط. الأطول من الحد يُرفض برسالة ولا يُقصّ، فالقصّ يُفسد JSON ويعطّل الصندوق كله */
function cleanDetails(d) {
  const one = (v, n) => { const s = String(v).trim(); if (s.length > n) fail(422, 'too_long', `أحد الحقول أطول من ${n} حرف. اختصره ثم أرسل من جديد`); return s; };
  const out = {};
  for (const [k, v] of Object.entries(d).slice(0, 30)) {
    if (k.length > 30 || v == null) continue;
    if (typeof v === 'number' || typeof v === 'boolean') out[k] = v;
    else if (Array.isArray(v)) out[k] = v.slice(0, 30).filter((x) => ['string', 'number'].includes(typeof x)).map((x) => one(x, 200));
    else if (typeof v === 'string') out[k] = one(v, 3000);
  }
  return out;
}
/** رسالة واحدة تالفة لا تُسقط القائمة: ما قُصّ قبل الإصلاح يُغلق نصه ويُقرأ، وما لا يُقرأ يُعرض بلا تفاصيل */
function readDetails(s) {
  if (!s) return null;
  for (const end of ['', '"}', '"]}', '}', ']}']) { try { const d = JSON.parse(s + end); return d && typeof d === 'object' && !Array.isArray(d) ? d : null; } catch { /* التالي */ } }
  return null;
}

async function ipHash(req) {
  const ip = req.headers.get('CF-Connecting-IP') || '0';
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('msg:' + ip));
  return [...new Uint8Array(d)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function submitMessage(env, req, body) {
  if (body && body.website) return { ok: true }; // حقل فخ للروبوتات
  const sub = SUBKINDS.includes(body.kind) ? body.kind : null;
  const kind = KINDS.includes(body.kind) ? body.kind : 'general';
  const name = clip(body.name, 120), message = clip(body.message, 3000);
  const email = clip(body.email, 160), phone = clip(body.phone, 30);
  if (!name || name.length < 2) fail(422, 'invalid', 'اكتب الاسم');
  if (!message || message.length < 5) fail(422, 'invalid', 'اكتب نص الرسالة');
  if (!email && !phone) fail(422, 'invalid', 'اكتب البريد أو رقم الجوال للتواصل معك');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) fail(422, 'invalid', 'صيغة البريد غير صحيحة');
  if (phone && !/^[0-9+\s-]{9,16}$/.test(phone)) fail(422, 'invalid', 'صيغة الجوال غير صحيحة');
  let details = null;
  if (kind === 'founding' && body.details && Number(body.details.founders) < 0) fail(422, 'invalid', 'عدد المؤسسين لا يكون أقل من صفر');
  if (body.details && typeof body.details === 'object') { const d = cleanDetails(body.details); details = JSON.stringify(sub ? { ...d, _k: sub } : d); }
  else if (sub) details = JSON.stringify({ _k: sub });
  const ih = await ipHash(req);
  const recent = await env.DB.prepare("SELECT COUNT(*) n FROM contact_messages WHERE ip_hash = ?1 AND created_at > strftime('%Y-%m-%dT%H:%M:%SZ','now','-1 hour')").bind(ih).first();
  if (recent.n >= 20) fail(429, 'rate_limited', 'وصلتنا رسائل كثيرة من شبكتك خلال ساعة. حاول بعد ساعة، أو راسلنا على info.ase@ccsa.org.sa');
  const r = await env.DB.prepare(
    'INSERT INTO contact_messages (kind, name, org, email, phone, governorate, details, message, ip_hash) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9) RETURNING id'
  ).bind(kind, name, clip(body.org, 160), email, phone, clip(body.governorate, 40), details, message, ih).first();
  return { ok: true, id: r.id };
}

export async function listCommunityRequests(env) {
  const { results } = await env.DB.prepare(
    "SELECT id, kind, name, org, email, phone, governorate, details, message, status, note, created_at, updated_at FROM contact_messages WHERE kind IN ('join','evreg') ORDER BY (status = 'new') DESC, id DESC LIMIT 1000"
  ).all();
  return results.map((m) => ({ ...m, details: readDetails(m.details) }));
}

export async function listMessages(env, only) {
  const { results } = await env.DB.prepare(
    'SELECT id, kind, name, org, email, phone, governorate, details, message, status, assigned_to, note, created_at, updated_at FROM contact_messages ORDER BY (status IN (\'new\', \'progress\')) DESC, id DESC LIMIT 2000'
  ).all();
  const out = results.map((m) => { const d = readDetails(m.details); return { ...m, kind: outKind(m, d), details: d }; });
  return only ? out.filter((m) => only.includes(m.kind)) : out;
}

/** حق الحذف: يُمحى ما يدل على المرسل ويبقى قيد فارغ. all: كل ما أرسله من الجوال أو البريد نفسه، رسائل وطلبات تحديث */
const GONE = 'بيانات محذوفة';
export async function eraseMessage(env, req, user, id, all) {
  const m = await env.DB.prepare('SELECT id, email, phone FROM contact_messages WHERE id = ?1').bind(id).first();
  if (!m) fail(404, 'not_found', 'الرسالة غير موجودة');
  const digits = (p) => String(p || '').replace(/\D/g, '').slice(-9), ph = digits(m.phone), em = String(m.email || '').toLowerCase();
  const same = (e, p) => (em && String(e || '').toLowerCase() === em) || (ph.length === 9 && digits(p) === ph);
  let ids = [m.id], reqs = [];
  if (all && (em || ph.length === 9)) {
    ids = (await env.DB.prepare('SELECT id, email, phone FROM contact_messages WHERE email IS NOT NULL OR phone IS NOT NULL').all()).results.filter((x) => same(x.email, x.phone)).map((x) => x.id);
    reqs = (await env.DB.prepare("SELECT id, files FROM update_requests WHERE files LIKE '%\"_by\"%'").all()).results.filter((x) => { try { const b = JSON.parse(x.files)._by || {}; return same(b.email, b.phone); } catch { return false; } }).map((x) => x.id);
  }
  const I = JSON.stringify(ids), Q = JSON.stringify(reqs), now = "strftime('%Y-%m-%dT%H:%M:%SZ','now')";
  await env.DB.batch([
    env.DB.prepare(`UPDATE contact_messages SET name = ?2, org = NULL, email = NULL, phone = NULL, governorate = NULL, note = NULL, ip_hash = NULL, message = 'حُذفت بيانات المرسل ونص رسالته بناءً على طلبه.',
      details = CASE WHEN json_valid(details) THEN json_object('_k', json_extract(details, '$._k'), '_gone', 1) ELSE json_object('_gone', 1) END, status = 'archived', updated_at = ${now} WHERE id IN (SELECT value FROM json_each(?1))`).bind(I, GONE),
    env.DB.prepare(`UPDATE update_requests SET submitter_name = ?2, submitter_role = NULL, note = NULL, files = CASE WHEN json_valid(files) THEN json_remove(files, '$._by') END WHERE id IN (SELECT value FROM json_each(?1))`).bind(Q, GONE),
    env.DB.prepare(`UPDATE audit_log SET before_json = NULL, after_json = NULL WHERE entity = 'contact_messages' AND entity_id IN (SELECT CAST(value AS TEXT) FROM json_each(?1))`).bind(I),
  ]);
  await audit(env, req, user.email, 'erase', 'contact_messages', id, null, { messages: ids.length, requests: reqs.length });
  return { ok: true, messages: ids, requests: reqs };
}

export async function updateMessage(env, req, user, id, body) {
  const sets = [], binds = [];
  if (body.status != null) { if (!STATUSES.includes(body.status)) fail(422, 'invalid', 'حالة غير معروفة'); sets.push('status = ?'); binds.push(body.status); }
  if (body.note !== undefined) { sets.push('note = ?'); binds.push(clip(body.note, 1000)); }
  if (body.assigned_to !== undefined) { sets.push('assigned_to = ?'); binds.push(clip(body.assigned_to, 160)); }
  // نص الرد وتاريخه وصاحبه يُحفظ مع الرسالة ليعرف الزميل ما قيل
  if (body.reply != null) { sets.push("details = json_set(CASE WHEN json_valid(details) THEN details ELSE '{}' END, '$._re', json(?))"); binds.push(JSON.stringify({ t: String(body.reply).slice(0, 4000), at: new Date().toISOString(), by: user.name || '' })); }
  if (!sets.length) fail(422, 'invalid', 'لا توجد تغييرات');
  sets.push("updated_at = strftime('%Y-%m-%dT%H:%M:%SZ','now')");
  const r = await env.DB.prepare(`UPDATE contact_messages SET ${sets.join(', ')} WHERE id = ?`).bind(...binds, id).run();
  if (!r.meta.changes) fail(404, 'not_found', 'الرسالة غير موجودة');
  await audit(env, req, user.email, 'update', 'contact_messages', id, null, body.reply != null ? { ...body, reply: undefined, note: 'حُفظ نص الرد' } : body);
  return { ok: true };
}
