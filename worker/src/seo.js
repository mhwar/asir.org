// محركات البحث والمشاركة (تشمل /pro منذ 0.62): robots.txt وخريطة الموقع وروابط نظيفة لكل صفحة عامة،
// ووسوم العنوان والوصف وcanonical وOpen Graph وبيانات JSON-LD تُحقن في الصفحة.
// في الوضع الخاص (private) يبقى كل شيء خارج الفهرسة.

import { pageOff, isLaunch } from './edition.js';
import { READ_SEED } from './readseed.js';

const NAME = 'مجلس الجمعيات الأهلية بمنطقة عسير';
const DESC = 'دليل الجمعيات الأهلية في منطقة عسير، والفعاليات والبرامج، والاستشارات، والشراكات، والحوكمة.';
const DESC_LAUNCH = 'دليل الجمعيات الأهلية في منطقة عسير على خريطة واحدة، وأخبار المجلس وفعالياته، والمكتبة المعرفية، والمساعدة في تأسيس الجمعيات.';

// المسار النظيف ← مسار الواجهة (hash) والعنوان والوصف
export const PAGES = {
  '/': { r: '', t: NAME, d: DESC },
  '/about': { r: 'about', t: 'عن المجلس والحوكمة', d: 'رؤية مجلس الجمعيات الأهلية بمنطقة عسير ورسالته، ومجلس الإدارة، والأنظمة واللجان والتقارير.' },
  '/governance': { r: 'governance', t: 'الحوكمة والتقارير', d: 'أنظمة مجلس الجمعيات الأهلية بمنطقة عسير ولوائحه ولجانه وتقاريره، للاطلاع والتحميل.' },
  '/partners': { r: 'partners', t: 'شركاء المجلس', d: 'الجهات التي وقّع معها المجلس اتفاقيات ومذكرات تفاهم أو تعاون معها في برامج للجمعيات.' },
  '/directory': { r: 'directory', t: 'دليل الجمعيات الأهلية في عسير', d: 'ابحث في الجمعيات الأهلية المرخّصة في منطقة عسير حسب المحافظة والمجال، مع رقم الترخيص وبيانات التواصل المنشورة.' },
  '/news': { r: 'news', t: 'أخبار المجلس وفعالياته', d: 'أخبار المجلس وفعالياته واتفاقياته وشراكاته.' },
  '/stories': { r: 'stories', t: 'قصص أثر من جمعيات عسير', d: 'قصص أثر من الجمعيات الأهلية في منطقة عسير.' },
  '/consult': { r: 'consult', t: 'الاستشارات', d: 'احجز استشارة من مستشاري المجلس للجمعيات الأهلية في منطقة عسير.' },
  '/pro': { r: 'pro', t: 'تطوّع بخبرتك', d: 'خبراء ومختصون يقدّمون خبرتهم تطوعاً لبناء قدرات الجمعيات الأهلية في منطقة عسير: استشارات، ومهام تخصصية، ومرافقة.' },
  '/communities': { r: 'communities', t: 'المجتمعات المهنية والتخصصية', d: 'مجتمعات مهنية تجمع العاملين في الجمعيات الأهلية حسب التخصص.' },
  '/brand': { r: 'brand', t: 'الهوية البصرية والشعار', d: 'شعار المجلس وألوان الهوية وقواعد الاستخدام، للتنزيل.' },
  '/privacy': { r: 'privacy', t: 'سياسة الخصوصية وحماية البيانات', d: 'كيف يجمع المجلس البيانات الشخصية ويحميها، وحقوق أصحاب البيانات.' },
  '/library': { r: 'library', t: 'المكتبة المعرفية: الأنظمة واللوائح والأدلة', d: 'الأنظمة واللوائح والقواعد والأدلة التي تحتاجها الجمعيات الأهلية، مصنّفة حسب الموضوع ومربوطة بمصادرها الرسمية.' },
  '/update': { r: 'update', t: 'تحديث بيانات جمعية', d: 'حدّث بيانات جمعيتك المنشورة في دليل جمعيات عسير من صفحة واحدة، بلا حساب ولا كلمة مرور، وتُراجع قبل نشرها.' },
  '/found': { r: 'found', t: 'المساعدة في تأسيس جمعية', d: 'أخبر المجلس عن فكرة جمعيتك في ثلاث خطوات قصيرة، ويرشدك الفريق إلى متطلبات التأسيس في منطقة عسير.' },
  '/partner': { r: 'partner', t: 'شراكة أو دعم', d: 'للجهات المانحة والشركات والجهات الحكومية: اعرض شراكتك أو دعمك لجمعيات منطقة عسير.' },
  '/contact': { r: 'contact', t: 'تواصل مع المجلس', d: 'بيانات التواصل مع مجلس الجمعيات الأهلية بمنطقة عسير، ونموذج الرسائل.' },
  '/accessibility': { r: 'accessibility', t: 'بيان إمكانية الوصول', d: 'التزام المجلس بإتاحة الموقع للجميع، وأدوات الإتاحة، وطريقة الإبلاغ عن مشكلة.' },
};
const ASSOC = /^\/association\/([\w-]{1,40})\/?$/;
const UPD = /^\/update\/[\w-]{1,40}\/?$/;   // نموذج جمعية بعينها: عنوانه المعتمد /update
// تبويبات داخل صفحة: /news/event و/governance/disclosure، ومرجع المكتبة /library/<id>. عنوانها المعتمد صفحتها
const TAB = /^\/(?:(news)\/(?:event|agree|news)|(governance)\/(?:docs|committees|disclosure)|(library)\/[\w-]{1,80})\/?$/;
const READ = /^\/read\/([\w-]{1,80})\/?$/;
const isPublic = (env) => env.SITE_MODE === 'public';
const origin = (env, url) => (env.SITE_URL || url.origin).replace(/\/$/, '');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

/** هل المسار صفحة عامة يخدمها الموقع؟ يعيد { page, lic } أو null */
export function matchPage(pathname, env) {
  let p = pathname === '/index.html' ? '/' : pathname.replace(/\/$/, '') || '/';
  const tab = pathname.match(TAB);
  if (tab) p = `/${tab[1] || tab[2] || tab[3]}`;
  if (PAGES[p] && env && pageOff(env, PAGES[p].r)) return null;
  if (PAGES[p]) return { page: PAGES[p], path: p };
  if (UPD.test(pathname) && !(env && pageOff(env, 'update'))) return { page: PAGES['/update'], path: '/update' };
  const m = pathname.match(ASSOC);
  if (m) return { page: null, path: `/association/${m[1]}`, lic: decodeURIComponent(m[1]) };
  const rd = pathname.match(READ);
  if (rd && !(env && pageOff(env, 'read'))) return { page: null, path: `/read/${rd[1]}`, read: rd[1] };
  return null;
}

/** المنشور من الأخبار والفعاليات والقصص كما يراه الزائر: ما حفظه الفريق أولًا، ثم المحتوى المرجعي الذي لم يُحذف ولم يُخفَ.
    raw قيمة asirContent العامة (بعد contentPublic) فلا تدخلها مسودة، والمخفي يأتي ضمن del. */
export function readItems(raw) {
  let o = null;
  try { o = JSON.parse(raw || 'null'); } catch { o = null; }
  const out = new Map(), gone = new Set([...((o && o.del) || []), ...((o && o.v >= 2 && o.seed) || [])]);
  for (const x of (o && o.items) || []) {
    if (!x || x.st !== 'pub' || !x.id) continue;
    const s = READ_SEED[x.id], v2 = o.v >= 2;
    out.set(String(x.id), s && s.rev > (x.rev || 0) && !x.ed ? s : { type: x.type, t: String(x.t || ''), lead: String(x.lead || String(x.body || '').split('\n')[0] || (!v2 && s && s.lead) || '').slice(0, 300),
      img: (x.imgs || [])[0] || (!v2 && s && s.img) || '', when: x.when || '', place: x.place || '' });
  }
  const seeded = !(o && Array.isArray(o.items) && (o.items.length || o.v >= 2));   // قبل أول حفظ يظهر المرجعي كله، وبعده يُضاف منه الجديد (x-) فقط
  for (const [k, s] of Object.entries(READ_SEED)) if (!out.has(k) && !gone.has(k) && (seeded || k.startsWith('x-'))) out.set(k, s);
  return out;
}

export function robots(env, url) {
  const body = isPublic(env)
    ? `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /auth/\nDisallow: /k/\nDisallow: /u/\nDisallow: /files/\n\nSitemap: ${origin(env, url)}/sitemap.xml\n`
    : 'User-agent: *\nDisallow: /\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}

export function sitemap(env, url, pub, reads = new Map()) {
  if (!isPublic(env)) return new Response('Not found', { status: 404, headers: { 'X-Robots-Tag': 'noindex' } });
  const o = origin(env, url);
  const u = (loc, pri) => `<url><loc>${esc(o + loc)}</loc><priority>${pri}</priority></url>`;
  const rows = [
    ...Object.keys(PAGES).filter((p) => !pageOff(env, PAGES[p].r)).map((p) => u(p, p === '/' ? '1.0' : p === '/directory' ? '0.9' : '0.6')),
    ...pub.filter((a) => a.lic).map((a) => u(`/association/${encodeURIComponent(a.lic)}`, '0.5')),
    ...[...reads.keys()].filter((id) => READ.test(`/read/${id}`)).map((id) => u(`/read/${id}`, '0.5')),
  ];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${rows.join('')}</urlset>`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}

/** وسوم الصفحة: { title, head } — head يُحقن مكان <!--@SEO--> */
export function head(env, url, match, pub, item = null) {
  const o = origin(env, url);
  let t = NAME, d = isLaunch(env) ? DESC_LAUNCH : DESC, path = (match && match.path) || '/', type = 'website';
  const org = { '@type': 'NGO', '@id': `${o}/#org`, name: NAME, url: `${o}/`, logo: `${o}/brand-kit/asir-council-logo.png`,
    email: 'info.ase@ccsa.org.sa', areaServed: { '@type': 'AdministrativeArea', name: 'منطقة عسير' } };
  const graph = [org, { '@type': 'WebSite', '@id': `${o}/#site`, name: NAME, url: `${o}/`, inLanguage: 'ar', publisher: { '@id': `${o}/#org` } }];
  if (match && match.page && match.path !== '/') { t = `${match.page.t} — ${NAME}`; d = match.page.d; }
  if (match && match.lic) {
    const a = pub.find((x) => String(x.lic) === match.lic);
    if (a) {
      t = `${a.n} — ${a.gov || 'عسير'} | ${NAME}`;
      d = (a.ab || `${a.n}، جمعية أهلية مرخّصة برقم ${a.lic} في ${a.gov || 'منطقة عسير'}${a.s1 ? `، في مجال ${a.s1}` : ''}.`).slice(0, 300);
      type = 'profile';
      const n = { '@type': 'NGO', name: a.n, url: `${o}${path}`, identifier: String(a.lic), areaServed: a.gov || 'منطقة عسير' };
      if (a.y) n.foundingDate = String(a.y);
      if (a.web) n.sameAs = [a.web];
      if (a.lg) n.logo = `${o}${a.lg}`;
      if (a.ab) n.description = a.ab.slice(0, 500);
      graph.push(n);
    } else { t = `جمعية غير موجودة — ${NAME}`; }
  }
  let img = `${o}/pwa/og.png`, own = false;
  if (match && match.read) {
    if (item) {
      t = `${item.t} — ${NAME}`; d = item.lead || item.t; type = 'article';
      if (/^\/(?!\/)/.test(item.img)) { img = o + item.img; own = true; } else if (/^https:\/\//.test(item.img)) { img = item.img; own = true; }
      const day = /^\d{4}-\d\d-\d\d/.test(item.when) ? item.when.slice(0, 10) : null, by = { '@id': `${o}/#org` };
      graph.push(item.type === 'event' && day
        ? { '@type': 'Event', name: item.t, description: d, startDate: day, image: img, url: o + path, organizer: by, location: { '@type': 'Place', name: item.place || 'منطقة عسير', address: item.place || 'منطقة عسير' } }
        : { '@type': item.type === 'story' ? 'Article' : 'NewsArticle', headline: item.t.slice(0, 110), description: d, image: img, url: o + path, inLanguage: 'ar', author: by, publisher: by, ...(day ? { datePublished: day } : {}) });
    } else t = `المحتوى غير متاح — ${NAME}`;
  }
  const none = match && match.none, gone = none || (match && ((match.lic && type !== 'profile') || (match.read && !item)));
  if (none) t = `الصفحة غير موجودة — ${NAME}`;
  const robotsMeta = isPublic(env) && !gone ? 'index,follow' : 'noindex,nofollow';
  const h = [
    gone ? '' : `<link rel="canonical" href="${esc(o + path)}">`,
    `<meta name="robots" content="${robotsMeta}">`,
    `<meta property="og:site_name" content="${esc(NAME)}">`,
    `<meta property="og:url" content="${esc(o + path)}">`,
    `<meta property="og:image" content="${esc(img)}">${own ? '' : '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'}<meta property="og:image:alt" content="${esc(own ? item.t : NAME)}">`,
    `<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(t)}"><meta name="twitter:description" content="${esc(d)}"><meta name="twitter:image" content="${esc(img)}">`,
    ld({ '@context': 'https://schema.org', '@graph': graph }),
  ].join('');
  return { title: t, desc: d, type, head: h };
}

/** يطبّق الوسوم على HTML الصفحة */
export function apply(html, s) {
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(s.title)}</title>`);
  html = html.replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(s.desc)}$2`);
  html = html.replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(s.title)}$2`);
  html = html.replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(s.desc)}$2`);
  html = html.replace(/(<meta property="og:type" content=")[^"]*(")/, `$1${s.type}$2`);
  return html.replace('<!--@SEO-->', s.head);
}
