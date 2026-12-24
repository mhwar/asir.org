// نسختان من كود واحد وعلى قاعدة واحدة: «الإطلاق» (الجاهز فقط) و«المختبر» (المنصة السابقة بكل ما بُني).
// EDITION=launch في wrangler.toml: الصفحات الرئيسية هي الإطلاق، والمنصة السابقة كاملة على /lab للفريق فقط.
// أي قيمة أخرى أو غيابه: الموقع كله هو المختبر كما كان، وهذا هو طريق الرجوع.
// الإغلاق للزائر والواجهة؛ أما واجهات الفريق البرمجية فتبقى مفتوحة بصلاحياتها لأن /lab يحتاجها.
// نقل ميزة من المختبر إلى الإطلاق = تغيير حالتها هنا إلى 'live' بعد اجتياز اختبارها؛ لا نسخ للكود ولا فروع منفصلة.
//
// الحالة: 'live' تظهر في الإطلاق · 'lab' تبقى في المختبر فقط.
// mods: وحدات لوحة التحكم · pages: مسارات الموقع العام · kinds: أنواع الرسائل العامة التي تخص الميزة
export const FEATURES = {
  directory:   { st: 'live', t: 'دليل الجمعيات وملفاتها', mods: ['directory', 'assoc', 'overview', 'updates', 'quality', 'alerts'], pages: ['directory', 'association'] },
  news:        { st: 'live', t: 'أخبار المجلس وفعالياته', mods: ['content'], pages: ['news', 'read'] },
  stories:     { st: 'live', t: 'قصص الأثر', pages: ['stories'] },
  library:     { st: 'live', t: 'المكتبة المعرفية', pages: ['library', 'knowledge'] },
  contact:     { st: 'live', t: 'التواصل وطلبات التأسيس', mods: ['inbox'], pages: ['contact', 'found', 'partner', 'update'] },
  council:     { st: 'live', t: 'المجلس وحوكمته', mods: ['board', 'docs', 'gaps'], pages: ['about', 'governance', 'board', 'brand'] },
  admin:       { st: 'live', t: 'الحسابات والإعدادات', mods: ['users', 'roles', 'settings', 'policy', 'audit'] },
  portal:      { st: 'lab', t: 'بوابة الجمعيات (دخول تجريبي)', pages: ['portal'] },
  consult:     { st: 'lab', t: 'الاستشارات', mods: ['chub', 'consults', 'calendar', 'consultants', 'capps', 'cset'], pages: ['consult'], kinds: ['consult'] },
  pro:         { st: 'lab', t: 'تطوّع بخبرتك', mods: ['pro', 'need', 'eng'], pages: ['pro', 'expert'], kinds: ['expert', 'need'] },
  communities: { st: 'lab', t: 'المجتمعات المهنية والفعاليات', mods: ['communities', 'comm', 'mops', 'ev', 'mset'], pages: ['communities'], kinds: ['join', 'evreg'] },
  projects:    { st: 'lab', t: 'المشاريع', mods: ['projects', 'proj'] },
  campaigns:   { st: 'lab', t: 'الحملات', mods: ['campaigns', 'camp'] },
  partners:    { st: 'live', t: 'شراكات المجلس', mods: ['partners'] },
  decisions:   { st: 'live', t: 'قرارات المجلس', mods: ['decisions'] },
  records:     { st: 'lab', t: 'صفحتا الشراكة والقرار التفصيليتان (مرتبطتان بالمشاريع والحملات)', mods: ['pt', 'dec'] },
  diag:        { st: 'lab', t: 'التشخيص المؤسسي', mods: ['diag'] },
  trouble:     { st: 'lab', t: 'الجمعيات المتعثرة', mods: ['trouble', 'trcase'] },
  insight:     { st: 'lab', t: 'التحليلات والتقارير', mods: ['analytics', 'bysup', 'bygov', 'reports'] },
  plan:        { st: 'live', t: 'خطة المجلس واللجان الفرعية', mods: ['plan', 'subc'] },
  compliance:  { st: 'lab', t: 'الجودة والامتثال', mods: ['compliance'] },
  build:       { st: 'lab', t: 'أدوات البناء', mods: ['apps', 'uikit', 'launch'] },
};

export const isLaunch = (env) => env.EDITION === 'launch';
export const LAB_PATH = '/lab';
/** البيئة نفسها (القاعدة والتخزين) بنسخة المختبر */
export const labEnv = (env) => (isLaunch(env) ? Object.create(env, { EDITION: { value: 'lab', enumerable: true } }) : env);
const off = Object.values(FEATURES).filter((f) => f.st !== 'live');
const flat = (k) => new Set(off.flatMap((f) => f[k] || []));
const OFF = { mods: flat('mods'), pages: flat('pages'), kinds: flat('kinds'), keep: flat('keepState') };
const NONE = new Set();

export const offMods = (env) => (isLaunch(env) ? OFF.mods : NONE);
export const pageOff = (env, route) => isLaunch(env) && OFF.pages.has(String(route || '').split('/')[0]);
export const kindOff = (env, kind) => isLaunch(env) && OFF.kinds.has(kind);
export const stateOff = (env, key, module) => isLaunch(env) && OFF.mods.has(module) && !OFF.keep.has(key);

/** ما يحتاجه المتصفح ليطابق الخادم؛ null في المختبر */
export const clientEdition = (env, keys = []) => (isLaunch(env) ? { ed: 'launch', lab: LAB_PATH, keys, mods: [...OFF.mods], pages: [...OFF.pages], kinds: [...OFF.kinds] } : null);
