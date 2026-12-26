// Shared team state per dashboard module, stored as versioned JSON documents.
import { fail } from './http.js';
import { can } from './auth.js';
import { canReveal, maskMail, maskTel, maskName } from './privacy.js';
import { isLaunch, stateOff } from './edition.js';

// key -> { module: permission module, public: shown on the public site }
// ما يظهر للزائر من asirPro: لا بريد ولا جوال ولا تفاصيل احتياجات
function proPublic(v) {
  const set = v.set || {}, hour = Number(set.hour) || 0;
  const experts = (v.experts || []).filter((e) => e.st === 'active');
  const done = (v.engs || []).filter((g) => g.st === 'done');
  const hrs = (g) => (g.hrs || []).reduce((t, x) => t + (Number(x.h) || 0), 0);
  const hours = done.reduce((t, g) => t + hrs(g), 0) + (v.engs || []).filter((g) => g.st !== 'done' && g.st !== 'stopped').reduce((t, g) => t + hrs(g), 0);
  return {
    v: v.v || 1,
    set: { hour, open: set.open !== false },
    stats: { experts: experts.length, engs: done.length, active: (v.engs || []).filter((g) => ['plan', 'work', 'review'].includes(g.st)).length,
      assocs: new Set(done.map((g) => g.aid || g.an)).size, hours, value: Math.round(hours * hour) },
    experts: experts.filter((e) => e.pub).map((e) => ({ id: e.id, n: e.n, ttl: e.ttl, areas: e.areas || [], fmts: e.fmts || [], gov: e.gov || '' })),
    showcase: done.filter((g) => g.pubOk).slice(0, 24).map((g) => ({ id: g.id, fmt: g.fmt, area: g.area, title: g.title, an: g.an, gov: g.gov, out: g.out, story: g.story || '', hours: hrs(g), at: (g.deliv && g.deliv.at) || g.upd })),
  };
}

// ما يظهر للزائر من المحتوى: المنشور فقط. معرّفات المسودات تُضاف إلى المحذوف كي لا تعيدها نسخة الكود المرجعية منشورةً،
// وشريط الإعلان لا يُرسل إلا وهو مفعّل.
function contentPublic(v) {
  const items = v.items || [], hidden = items.filter((x) => x && x.st !== 'pub').map((x) => x.id);
  const { items: _i, del, bar, ...rest } = v;
  return { ...rest, items: items.filter((x) => x && x.st === 'pub'), del: [...new Set([...(del || []), ...hidden])], ...(bar && bar.on && bar.text ? { bar } : {}) };
}

// ما يظهر للزائر من الشراكات: اسم الجهة الظاهرة ونوعها وشعارها. المخفية تصل محذوفة كي لا تعيدها نسخة الكود المرجعية
function partnersPublic(v) {
  const F = ['id', 'n', 'ty', 'sec', 'st', 'term', 'show', 'lg', 'wh', 'dt'];
  return (Array.isArray(v) ? v : []).map((x) => (x.show && !x.del ? Object.fromEntries(F.filter((k) => x[k] !== undefined).map((k) => [k, x[k]])) : { id: x.id, del: 1 }));
}

// من يطّلع على الشراكات ولا يحررها ولا يُسمح له بإظهار بيانات الأشخاص: ممثل الشريك محجوب
const partnersMasked = (v) => (Array.isArray(v) ? v : []).map((x) => (x.cont ? { ...x, cont: { ...x.cont, n: maskName(x.cont.n), mobile: maskTel(x.cont.mobile), email: maskMail(x.cont.email) } } : x));

/** في الإطلاق: وحدات باب «المجلس» تتبع صلاحيته في جدول الأدوار */
export const viaBoard = (env, user, access) => isLaunch(env) && can(user, 'board', access);

export const STATE_KEYS = {
  asirGaps:      { module: 'gaps' },
  asirSegNotes:  { module: 'bysup' },
  asirDec:       { module: 'decisions' },
  asirDecX:      { module: 'decisions', brd: true },    // القرارات. brd: في الإطلاق تُقرأ وتُكتب بصلاحية باب «المجلس»
  asirProjects:  { module: 'projects' },               // المشاريع (مراحل، شركاء، ميزانية، مستفيدون)
  asirComms:     { module: 'communities', public: true }, // تعريف المجتمعات وأرقامها — بلا أسماء
  asirCommMem:   { module: 'communities' },            // أعضاء المجتمعات والترشيحات — للفريق فقط
  asirEvents:    { module: 'mops', public: true },     // الفعاليات والبرامج — بلا بيانات المسجلين
  asirCamps:     { module: 'campaigns' },              // الحملات (أرقام الجمعيات فقط، بلا بيانات شخصية)
  asirAPart:     { module: 'partners' },
  asirPartners:  { module: 'partners', public: true, brd: true, pub: partnersPublic }, // للزائر: الجهات الظاهرة بلا ممثليها ولا التزاماتها ولا ملاحظات الفريق
  asirBoard2:    { module: 'board', public: true },
  asirFieldPol:  { module: 'board', public: true },    // سياسة الحقول (الظهور/التعديل/الإلزام)
  asirPolicies:  { module: 'board', public: true, pub: (v) => ({ ...v, list: (v.list || []).filter((p) => p.pub) }) }, // السياسات: العامة فقط
  asirTerms:     { module: 'board', public: true },    // دورات مجلس الإدارة
  asirDocs:      { module: 'board', public: true, pub: (v) => ({ ...v, list: (v.list || []).filter((d) => d.vis === 'public') }) }, // الوثائق: العامة فقط بلا دخول
  asirImpact:    { module: 'board', public: true },
  asirLaunchOff: { module: 'launch' },
  asirRoadmap:   { module: 'launch' },                 // خطة البناء واختبارات القبول والمقترحات
  asirContent:   { module: 'content', public: true, pub: contentPublic, max: 900 * 1024 }, // الأخبار والفعاليات والتجارب: المنشور فقط للزائر
  asirCtypes:    { module: 'cset', public: true },     // مجالات الاستشارة (تظهر في صفحة الحجز)
  asirPro:       { module: 'pro', public: true, pub: proPublic }, // التطوع الاحترافي: للزائر أرقام مجمّعة وخبراء وافقوا على الظهور ومخرجات وافقت الجمعية على نشرها فقط
  asirTrouble:   { module: 'trouble' },                // الجمعيات المتعثرة — للفريق فقط
  asirRpSnaps:   { module: 'reports' },                // لقطات المؤشرات الدورية (أرقام مجمّعة فقط)
  // 0.96: الخطة التشغيلية — كاملة (مع التكاليف) لمن له وحدة plan (مدير النظام، ومجلس الإدارة عبر صلاحية القراءة العامة)؛
  // بقية الفريق المسجّل يرى المبادرات والمؤشرات بلا تكاليف (team). لا تظهر للزائر.
  asirPlan:      { module: 'plan', team: planNoCost },
  asirSubc:      { module: 'plan', team: (v) => v },
  asirSijam:     { module: 'directory', ro: true, team: (v) => v }, // منجزات سجام لجمعيات عسير (منشورة علناً في سجام) — للفريق، لا تظهر للزائر
  asirLists:     { module: 'directory', team: (v) => v }, // قوائم متابعة الجمعيات (أرقام الجمعيات فقط) — للفريق   // اللجان الفرعية: أسماء الأعضاء وأدوارهم والاجتماعات — للفريق فقط
};
function planNoCost(v) {
  const I = ((v.plan && v.plan.I) || []).map((i) => { const { cost, spent, ...r } = i; return r; });
  return { ...v, noCost: true, plan: v.plan ? { ...v.plan, I } : v.plan };
}
const MAX_BYTES = 256 * 1024;                          // بالحروف؛ الحرف العربي بايتان
// حد جسم الطلب بالبايت: ضعف الحروف للعربية مع هامش لترميز JSON داخل JSON
export const bodyLimit = (key) => Math.round(((STATE_KEYS[key] && STATE_KEYS[key].max) || MAX_BYTES) * 2.3);

/** وحدات البيانات المغلقة في هذه النسخة: لا يحاول المتصفح حفظها */
export const offKeys = (env) => Object.keys(STATE_KEYS).filter((k) => stateOff(env, k, STATE_KEYS[k].module));

export async function readState(env, user) {
  const { results } = await env.DB.prepare('SELECT key, value, version, updated_by, updated_at FROM app_state').all();
  const out = {}; let see = null;
  for (const r of results) {
    const spec = STATE_KEYS[r.key];
    if (!spec || stateOff(env, r.key, spec.module)) continue;
    // صاحب الصلاحية يرى القيمة كاملة؛ غيره (زائر أو مستخدم بلا صلاحية على الوحدة) يرى الجزء العام فقط إن كانت الوحدة عامة
    const full = user && (can(user, spec.module) || (spec.brd && viaBoard(env, user, 'read')));
    // عضو فريق مسجّل بلا صلاحية الوحدة: نسخة الفريق. في الإطلاق يلزمه باب «المجلس» كما في جدول الصلاحيات
    const team = !full && user && spec.team && (!isLaunch(env) || spec.module !== 'plan' || can(user, 'board')) && spec.team;
    if (!full && !spec.public && !team) continue;
    let value = r.value;
    const proj = team ? spec.team : !full ? spec.pub : null;
    if (proj) { try { value = JSON.stringify(proj(JSON.parse(r.value))); } catch { continue; } }  // تعذّر الإسقاط: لا يُرسل شيء
    if (full && r.key === 'asirPartners' && !can(user, spec.module, 'write') && !viaBoard(env, user, 'write') && !(see ??= await canReveal(env, user))) { try { value = JSON.stringify(partnersMasked(JSON.parse(value))); } catch { continue; } }
    out[r.key] = { value, version: r.version, by: full ? r.updated_by : undefined, at: r.updated_at };
  }
  return out;
}

/** القيمة المخزّنة كما هي (للاستعادة من نسخة احتياطية) */
export const readRaw = (env, key) => env.DB.prepare('SELECT value, version FROM app_state WHERE key = ?1').bind(key).first();

export async function writeState(env, user, key, body) {
  const spec = STATE_KEYS[key];
  if (!spec || stateOff(env, key, spec.module)) fail(404, 'unknown_key', 'وحدة غير معروفة');
  if (!can(user, spec.module, 'write') && !(spec.brd && viaBoard(env, user, 'write'))) fail(403, 'forbidden', 'لا تملك صلاحية لهذا الإجراء');
  if (spec.ro) fail(405, 'read_only', 'هذا القسم يُحدَّث من مساره الخاص');
  const value = body && body.value;
  if (typeof value !== 'string') fail(422, 'invalid', 'القيمة يجب أن تكون نص JSON');
  if (value.length > (spec.max || MAX_BYTES)) fail(413, 'payload_too_large', 'حجم البيانات أكبر من المسموح');
  try { JSON.parse(value); } catch { fail(422, 'invalid', 'صيغة JSON غير صحيحة'); }
  const expected = Number(body.version) || 0;

  const cur = await env.DB.prepare('SELECT value, version FROM app_state WHERE key = ?1').bind(key).first();
  if (cur && cur.value === value) return { version: cur.version, before: null, unchanged: true };
  if ((cur ? cur.version : 0) !== expected)
    fail(409, 'conflict', 'عدّل عضو آخر هذا القسم بعد آخر تحميل', { current: { version: cur ? cur.version : 0 } });

  // conditional write: succeeds only if nobody saved in between
  const r = cur
    ? await env.DB.prepare(
        `UPDATE app_state SET value = ?2, version = version + 1, updated_by = ?3, updated_at = strftime('%Y-%m-%dT%H:%M:%SZ','now')
          WHERE key = ?1 AND version = ?4`).bind(key, value, user.email, expected).run()
    : await env.DB.prepare(
        `INSERT INTO app_state (key, value, version, updated_by) VALUES (?1, ?2, 1, ?3) ON CONFLICT(key) DO NOTHING`
      ).bind(key, value, user.email).run();
  if (!r.meta.changes) fail(409, 'conflict', 'عدّل عضو آخر هذا القسم بعد آخر تحميل', { current: { version: expected + 1 } });
  return { version: expected + 1, before: cur ? cur.value : null };
}
