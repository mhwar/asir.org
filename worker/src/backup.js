// نسخة احتياطية يومية من قاعدة البيانات إلى R2 (المهمة اليومية)، واستعادة قسم واحد من اللوحة، وسلة للملفات المحذوفة.
// ملف مضغوط واحد: { v, at, tables: { الجدول: { cols, rows } } }. الاستعادة الكاملة: tools/restore_backup.py ثم docs/RECOVERY.md
import { fail } from './http.js';
import { audit } from './db.js';
import { readRaw, writeState } from './state.js';

const DIR = 'backup/db/', BIN = 'backup/files/', DAY = 864e5;
const KEEP_DAYS = 14, KEEP_WEEKS = 8; // يومية لأسبوعين، ثم واحدة لكل أسبوع حتى 8 أسابيع
const NAME = /^\d{4}-\d\d-\d\dT\d{9}Z-(auto|manual|before)$/;
// سجل التدقيق كبير ويُستعاد من خاصية Time Travel. مفاتيح الدخول والتنبيه والخط لا تخرج من القاعدة
const SKIP = /^(sqlite_|_cf_|d1_migrations$|audit_log$|site_assets$)/;
const SECRET = "key NOT IN ('session_key','preview_code_hash','preview_salt','brand_drop_hash') AND key NOT LIKE 'push_%'";
const FILE = /(?:public\/(?:board|docs)|docs)\/[a-z0-9]+-[a-f0-9]{12}\.(?:pdf|png|jpg|webp|docx|xlsx|pptx)/g;

export const SECTIONS = { asirContent: 'الأخبار والقصص وشريط الإعلان', asirDecX: 'القرارات', asirPlan: 'الخطة', asirSubc: 'اللجان الفرعية', asirPartners: 'الشراكات', asirBoard2: 'أعضاء المجلس', asirTerms: 'الدورات',
  asirDocs: 'الوثائق', asirImpact: 'أثر المجلس', asirPolicies: 'السياسات', asirFieldPol: 'سياسة البيانات', asirGaps: 'معلومات ناقصة', asirLists: 'القوائم' };

export async function backup(env, kind = 'auto') {
  const names = (await env.DB.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all()).results.map((r) => r.name).filter((n) => !SKIP.test(n));
  const at = new Date().toISOString(), tables = {}; let rows = 0;
  for (const t of names) {
    const L = [];
    for (let off = 0; ; off += 1000) {
      const { results } = await env.DB.prepare(`SELECT * FROM "${t}" ${t === 'settings' ? 'WHERE ' + SECRET : ''} ORDER BY rowid LIMIT 1000 OFFSET ${off}`).all();
      L.push(...results); if (results.length < 1000) break;
    }
    const cols = L.length ? Object.keys(L[0]) : [];
    tables[t] = { cols, rows: L.map((r) => cols.map((c) => r[c])) }; rows += L.length;
  }
  const gz = await new Response(new Blob([JSON.stringify({ v: 1, at, tables })]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
  const name = `${at.slice(0, 23).replace(/[:.]/g, '')}Z-${kind}`;
  await env.FILES.put(DIR + name + '.json.gz', gz, { httpMetadata: { contentType: 'application/gzip' }, customMetadata: { rows: String(rows), associations: String(tables.associations ? tables.associations.rows.length : 0) } });
  // لا يُعدّ ناجحاً حتى يُقرأ من جديد ويُطابق
  const back = await load(env, name);
  if (Object.values(back.tables).reduce((s, x) => s + x.rows.length, 0) !== rows) throw new Error('backup verify failed: ' + name);
  return { name, rows, size: gz.byteLength };
}

async function files(env, prefix) {
  const out = []; let cursor;
  do { const l = await env.FILES.list({ prefix, cursor, include: ['customMetadata'] }); out.push(...l.objects); cursor = l.truncated ? l.cursor : null; } while (cursor);
  return out;
}
export async function prune(env, now = Date.now()) {
  const L = (await files(env, DIR)).map((o) => ({ k: o.key, day: o.key.slice(DIR.length, DIR.length + 10) })).sort((a, b) => (a.k < b.k ? 1 : -1));
  const seen = new Set(), del = [];
  for (const o of L) { // الأحدث أولاً: كل نسخ آخر يومين، ثم آخر نسخة في كل يوم، ثم آخر نسخة في كل أسبوع
    const t = Date.parse(o.day), age = (now - t) / DAY;
    if (age <= 2) continue;
    const slot = age <= KEEP_DAYS ? o.day : 'w' + Math.floor(t / (7 * DAY));
    if (age <= KEEP_WEEKS * 7 && !seen.has(slot)) seen.add(slot); else del.push(o.k);
  }
  for (const o of await files(env, BIN)) if (now - o.uploaded.getTime() > KEEP_WEEKS * 7 * DAY) del.push(o.key);
  if (del.length) await env.FILES.delete(del.slice(0, 1000));
  return del.length;
}

export async function daily(env) {
  const r = await backup(env); await prune(env); return r;
}

export async function list(env) {
  const L = (await files(env, DIR)).sort((a, b) => (a.key < b.key ? 1 : -1));
  return L.map((o) => { const name = o.key.slice(DIR.length, -8), m = o.customMetadata || {}; return { name, at: `${name.slice(0, 13)}:${name.slice(13, 15)}:${name.slice(15, 17)}Z`, kind: name.split('-').pop(), size: o.size, rows: Number(m.rows) || 0, associations: Number(m.associations) || 0 }; });
}
async function object(env, name) {
  if (!NAME.test(name)) fail(404, 'not_found', 'النسخة غير موجودة');
  const o = await env.FILES.get(DIR + name + '.json.gz'); if (!o) fail(404, 'not_found', 'النسخة غير موجودة');
  return o;
}
async function load(env, name) {
  return JSON.parse(await new Response((await object(env, name)).body.pipeThrough(new DecompressionStream('gzip'))).text());
}
const states = (b) => { const t = b.tables.app_state || { cols: [], rows: [] }; return t.rows.map((r) => Object.fromEntries(t.cols.map((c, i) => [c, r[i]]))); };

export async function download(env, req, user, name) {
  const o = await object(env, name);
  await audit(env, req, user.email, 'export', 'backup', name, null, { personal: true });
  return new Response(o.body, { headers: { 'Content-Type': 'application/gzip', 'Content-Disposition': `attachment; filename="asir-${name}.json.gz"`, 'Cache-Control': 'no-store' } });
}
/** أقسام النسخة التي تختلف عن الموجود الآن */
export async function sections(env, name) {
  const b = await load(env, name), out = [];
  for (const s of states(b)) if (SECTIONS[s.key]) { const cur = await readRaw(env, s.key); out.push({ key: s.key, t: SECTIONS[s.key], at: s.updated_at, by: s.updated_by, same: !!cur && cur.value === s.value }); }
  return out;
}
/** استعادة قسم: يُحفظ الوضع الحالي في نسخة أولاً، ثم يُكتب بالمسار نفسه الذي تكتب به اللوحة، فيُسجَّل ويمكن الرجوع عنه */
export async function restoreSection(env, req, user, name, key) {
  if (!SECTIONS[key]) fail(422, 'invalid', 'قسم غير معروف');
  const s = states(await load(env, name)).find((x) => x.key === key);
  if (!s) fail(404, 'not_found', 'هذا القسم غير موجود في النسخة');
  const before = await backup(env, 'before'), cur = await readRaw(env, key);
  const r = await writeState(env, user, key, { value: s.value, version: cur ? cur.version : 0 });
  let missing = 0;
  for (const k of new Set(s.value.match(FILE) || [])) {
    if (await env.FILES.head(k)) continue;
    const o = await env.FILES.get(BIN + k);
    if (o) await env.FILES.put(k, o.body, { httpMetadata: o.httpMetadata, customMetadata: o.customMetadata }); else missing++;
  }
  await audit(env, req, user.email, 'restore', 'app_state', key, null, { from: name, before: before.name, missing });
  return { version: r.version, unchanged: !!r.unchanged, before: before.name, missing };
}
/** قبل حذف ملف نهائياً: نسخة تبقى 8 أسابيع ليعود مع استعادة قسمه */
export async function toBin(env, key) {
  const o = await env.FILES.get(key);
  if (o) await env.FILES.put(BIN + key, o.body, { httpMetadata: o.httpMetadata, customMetadata: o.customMetadata });
}
