// بيانات الأشخاص (الجوالات والبريد والأسماء) لا تغادر الخادم إلا لدور مسموح له بإظهارها؛ غيره يستلمها محجوبة بالشكل نفسه الذي تعرضه اللوحة.
const HID = '•';
export const maskMail = (v) => { if (!v) return v; const [u, d] = String(v).split('@'); return `${u.slice(0, 2)}•••@${d || ''}`; };
export const maskTel = (v) => (v ? String(v).replace(/\d(?=\d{2})/g, HID) : v);
export const maskName = (v) => (v ? `${String(v).trim().split(/\s+/)[0]} •••` : v);
export const maskAny = (v) => { const s = String(v ?? ''); return !s ? v : /@/.test(s) ? maskMail(s) : /^\+?[\d\s-]+$/.test(s) ? maskTel(s) : maskName(s); };
export const isMasked = (v) => typeof v === 'string' && v.includes(HID);

export async function canReveal(env, user) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  const r = await env.DB.prepare("SELECT value FROM settings WHERE key = 'reveal_roles'").first().catch(() => null);
  return String((r && r.value) || 'admin').split(',').includes(user.role);
}

/** صفوف السجل كما تصل الصفحة: الأعمدة 15 إلى 20 للتواصل، والعمود 29 فيه اسم ممثل البيانات */
export function maskRaw(raw) {
  const F = { 15: maskMail, 16: maskTel, 17: maskName, 18: maskMail, 19: maskName, 20: maskMail };
  return raw.map((r) => { const o = [...r]; for (const [i, f] of Object.entries(F)) o[i] = f(o[i]); if (o[29] && o[29].rep) o[29] = { ...o[29], rep: [maskName(o[29].rep[0]), ...o[29].rep.slice(1)] }; return o; });
}

/** ملف الجمعية الكامل: التواصل والقيادة ومجلس الإدارة */
export function maskContacts(c) {
  const o = {};
  for (const [k, v] of Object.entries(c)) o[k] = typeof v !== 'string' || k === 'repRole' ? v : /Email$|^email$/.test(k) ? maskMail(v) : /Mobile$|^mobile$/.test(k) ? maskTel(v) : maskName(v);
  o.board = (c.board || []).map((m) => ({ ...m, name: maskName(m.name), email: maskMail(m.email), mobile: maskTel(m.mobile) }));
  return o;
}

/** ما عُرض محجوبًا لا يُحفظ مكان القيمة الأصلية */
export function dropMasked(contacts) {
  const o = {};
  for (const [k, v] of Object.entries(contacts || {})) if (!(k === 'board' ? Array.isArray(v) && v.some((m) => Object.values(m || {}).some(isMasked)) : isMasked(v))) o[k] = v;
  return o;
}
