#!/usr/bin/env python3
"""Build the site.

  python3 build.py            -> dist/asir-council-site.html  (standalone file, data embedded)
  python3 build.py --deploy   -> dist/site/index.html         (for the Worker: data blocks left empty,
                                                               the Worker injects live data from D1)

Standalone build uses data/internal.json when present (real council file — never committed),
otherwise data/internal.redacted.json (same records, personal fields removed).
"""
import base64, json, os, sys
DEPLOY = '--deploy' in sys.argv
ROOT = os.path.dirname(os.path.abspath(__file__))
P = lambda *a: os.path.join(ROOT, *a)
src = open(P('src', 'site.src.html'), encoding='utf8').read()
assets = {'hero': 'hero.webp', 'ksa': 'ksa.webp', 'wave': 'wave.webp', 'box': 'box.webp', 'logo_white': 'logo_white.png',
          'logo_dark': 'logo_dark.png', 'lg_ibtisama': 'lg_ibtisama.webp',
          **{f'bp{i}': f'bp{i}.webp' for i in range(1, 8)},
          **{f'b_{k}': f'b_{k}.jpg' for k in ['chair', 'vice', 'm1', 'm2', 'm3', 'm4', 'm5']}}
mime = {'jpg': 'image/jpeg', 'png': 'image/png', 'webp': 'image/webp'}
import hashlib, re, shutil
_hash = lambda b: hashlib.sha256(b).hexdigest()[:10]
ASSET_DIR = P('dist', 'site', 'assets')
if DEPLOY:  # ملفات ثابتة ببصمة المحتوى: تُحفظ في جهاز الزائر سنة، ويتغير اسمها تلقائياً مع أي تحديث
    shutil.rmtree(ASSET_DIR, ignore_errors=True); os.makedirs(os.path.join(ASSET_DIR, 'img'))
for k, f in assets.items():
    raw = open(P('src', 'assets', f), 'rb').read()
    if DEPLOY:
        name = f'{k}.{_hash(raw)}.{f.rsplit(".", 1)[1]}'
        open(os.path.join(ASSET_DIR, 'img', name), 'wb').write(raw)
        src = src.replace('{{' + k + '}}', f'/assets/img/{name}')
    else:
        src = src.replace('{{' + k + '}}', f'data:{mime[f.rsplit(".", 1)[1]]};base64,{base64.b64encode(raw).decode()}')
real = P('data', 'internal.json')
internal_path = real if os.path.exists(real) else P('data', 'internal.redacted.json')
if DEPLOY:
    src = src.replace('{{internal}}', '[]').replace('{{public}}', '[]')
else:
    src = src.replace('{{internal}}', json.dumps(json.load(open(internal_path, encoding='utf8'))['internal'], ensure_ascii=False, separators=(',', ':')))
    src = src.replace('{{public}}', open(P('data', 'public.json'), encoding='utf8').read())
# الخطوط تُستضاف داخل الموقع (/fonts) بلا طلبات لجهات خارجية.
# خط الهوية Avenir Arabic يُفعَّل تلقائياً متى وُضع ملفاه في src/fonts، وIBM Plex Sans Arabic احتياطي.
AR = 'U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC'
LA = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
FD = P('src', 'fonts'); ff = []; pre = []
AV = [('AvenirArabic-Medium.woff2', '400 500'), ('AvenirArabic-Heavy.woff2', '600 900')]
# الملفان مرخّصان ولا يُرفعان للمستودع العام: يكفي وجود src/fonts/AVENIR.on (الـ Worker يخدمهما من D1/site_assets)
HAS_AV = os.path.exists(os.path.join(FD, 'AVENIR.on')) or all(os.path.exists(os.path.join(FD, f)) for f, _ in AV)
if HAS_AV:
    for f, w in AV: ff.append(f'@font-face{{font-family:"Avenir Arabic";font-weight:{w};font-display:swap;src:url("/fonts/{f}") format("woff2")}}')
    for f, _ in AV: pre.append(f'<link rel="preload" href="/fonts/{f}" as="font" type="font/woff2" crossorigin>')
for w in (400, 500, 600, 700):
    for sub, rng in (('arabic', AR), ('latin', LA)):
        ff.append(f'@font-face{{font-family:"IBM Plex Sans Arabic";font-weight:{w};font-display:swap;src:url("/fonts/ibm-plex-sans-arabic-{sub}-{w}-normal.woff2") format("woff2");unicode-range:{rng}}}')
if not HAS_AV:  # النص (400) والعناوين (700، عنوان الرئيسية هو أكبر عنصر يظهر أولاً)
    for w in (400, 700): pre.append(f'<link rel="preload" href="/fonts/ibm-plex-sans-arabic-arabic-{w}-normal.woff2" as="font" type="font/woff2" crossorigin>')
src = src.replace('/*{{fonts}}*/', ''.join(ff) if DEPLOY else '', 1)
src = src.replace('<!--{{fontpreload}}-->', ''.join(pre) if DEPLOY else '', 1)
# النمط الداكن للوحة التحكم يُولَّد من CSS الموقع نفسه (tools/darkgen.py)
sys.path.insert(0, P('tools')); import darkgen
_a = src.index('<style>') + 7; _b = src.index('</style>')
src = src.replace('/*{{darkadmin}}*/', darkgen.gen(src[_a:_b]), 1)
_sup = json.load(open(P('data', 'suplogos.json'), encoding='utf8'))
if DEPLOY:  # شعارات الجهات المشرفة ملفات مستقلة تُحمَّل عند ظهورها بدل 445 ك.ب داخل الكود
    import urllib.parse
    for k, u in list(_sup.items()):
        head, data = u.split(',', 1); ext = 'svg' if 'svg' in head else head.split('/')[1].split(';')[0]
        raw = base64.b64decode(data) if ';base64' in head else urllib.parse.unquote(data).encode()
        name = f'sup.{_hash(raw)}.{ext}'; open(os.path.join(ASSET_DIR, 'img', name), 'wb').write(raw)
        _sup[k] = f'/assets/img/{name}'
src = src.replace('{{suplogos}}', json.dumps(_sup, ensure_ascii=False))
src = src.replace('{{geo}}', open(P('data', 'geo.json'), encoding='utf8').read())
if DEPLOY:
    # 1) الأنماط ← /assets/app.<بصمة>.css
    a = src.index('<style>'); b = src.index('</style>', a)
    css = src[a + 7:b].encode()
    cname = f'app.{_hash(css)}.css'; open(os.path.join(ASSET_DIR, cname), 'wb').write(css)
    src = src[:a] + f'<link rel="stylesheet" href="/assets/{cname}">' + src[b + 8:]
    # 2) الكود الرئيسي ← /assets/app.<بصمة>.js ؛ تبقى متغيرات البيانات التي يحقنها الخادم في سطر داخلي قبله
    m = src.index('const RAW=/*@RAW*/'); a = src.rindex('<script>', 0, m); b = src.index('</script>', m)
    body = src[a + 8:b]
    DECL = re.compile(r'^const (assoc|RAW|SESSION|PORTAL)=/\*@[A-Z]+\*/.*?/\*@END\*/;$', re.M)
    decls = DECL.findall(body); keep = [x.group(0) for x in DECL.finditer(body)]
    assert sorted(decls) == ['PORTAL', 'RAW', 'SESSION', 'assoc'], decls
    body = DECL.sub('', body)
    # حزمتان: app (الفريق والبوابة: كل الكود) و pub (الزائر: بلا ما بين /*@adm*/ و /*@/adm*/، انظر tools/split.cjs)
    assert body.count('/*@adm*/') == body.count('/*@/adm*/'), 'علامات adm غير متوازنة'
    pub = re.sub(r'/\*@adm\*/.*?/\*@/adm\*/', '', body, flags=re.S)
    pub = re.sub(r'/\*@pubonly (.*?) @/pubonly\*/', r'\1', pub, flags=re.S)  # بدائل صغيرة لحزمة الزائر فقط
    def mini(js):  # ضغط آمن (مسافات وصياغة فقط، الأسماء كما هي) متى توفر esbuild
        exe = P('node_modules', '.bin', 'esbuild')
        if not os.path.exists(exe): return js
        import subprocess
        r = subprocess.run([exe, '--minify-whitespace', '--minify-syntax', '--target=es2020', '--charset=utf8', '--log-level=error'], input=js.encode(), capture_output=True)
        if r.returncode: raise SystemExit('esbuild: ' + r.stderr.decode()[:2000])
        return r.stdout.decode()
    names = {}
    for tag, js in (('app', body), ('pub', pub)):
        # سفاري قبل 16.4 يرفض الملف كله عند أول lookbehind فتظهر صفحة بيضاء، وesbuild لا يحوّله
        assert '(?<=' not in js and '(?<!' not in js, 'تعبير lookbehind يعطّل الموقع على آيفون قديم'
        out_js = mini(js).encode(); names[tag] = f'{tag}.{_hash(out_js)}.js'
        open(os.path.join(ASSET_DIR, names[tag]), 'wb').write(out_js)
        print(f'  {names[tag]}  {len(out_js)//1024} KB')
    src = src[:a] + '<script>' + '\n'.join(keep) + f'</script>\n<script src="/assets/{names["app"]}" data-pub="/assets/{names["pub"]}"></script>' + src[b + 9:]
    # 3) أنماط الزائر: تُحذف القواعد التي تذكر أصنافاً لا تظهر في كود الزائر ولا في HTML الصفحة (tools/cssfilter.py)
    import cssfilter
    pcss, st = cssfilter.filter_css(css.decode(), mini(pub), src)
    pcss = pcss.encode(); pname = f'pub.{_hash(pcss)}.css'; open(os.path.join(ASSET_DIR, pname), 'wb').write(pcss)
    src = src.replace(f'<link rel="stylesheet" href="/assets/{cname}">', f'<link rel="stylesheet" href="/assets/{cname}" data-pub="/assets/{pname}">', 1)
    print(f'  {cname}  {len(css)//1024} KB · {pname}  {len(pcss)//1024} KB (حُذفت {st[1]} قاعدة من {st[0]})')
out = P('dist', 'site', 'index.html') if DEPLOY else P('dist', 'asir-council-site.html')
os.makedirs(os.path.dirname(out), exist_ok=True)
open(out, 'w', encoding='utf8').write(src)
if DEPLOY:  # صور الأخبار تُخدم ملفات ثابتة من /news/
    import shutil
    for d in ('news', 'art', 'plogo', 'alogo', 'brand-kit', 'pwa', 'fonts'):  # ملفات ثابتة: صور الأخبار وشعارات مستخرجة من تقرير الدورة الأولى
        shutil.copytree(P('src', d), P('dist', 'site', d), dirs_exist_ok=True)
    # ترويسات ما يُقدَّم مباشرة دون العامل (run_worker_first في wrangler.toml). مطابقة لـ SECURITY_HEADERS في http.js
    sec = '\n'.join('  ' + h for h in ('X-Content-Type-Options: nosniff', 'X-Frame-Options: SAMEORIGIN', "Content-Security-Policy: frame-ancestors 'self'", 'Referrer-Policy: strict-origin-when-cross-origin', 'Strict-Transport-Security: max-age=31536000; includeSubDomains'))
    year, day = 'public, max-age=31536000, immutable', 'public, max-age=86400'
    open(P('dist', 'site', '_headers'), 'w', encoding='utf8').write('\n'.join(f'{u}\n{sec}\n  Cache-Control: {c}' for u, c in (('/assets/*', year), ('/fonts/ibm-*', year), ('/plogo/*', day), ('/alogo/*', day), ('/art/*', day), ('/pwa/*', day), ('/news/*.webp', day))) + '\n')
print(('خط الهوية Avenir Arabic مفعّل · ' if HAS_AV else 'خط الهوية غير موجود بعد (src/fonts) · IBM Plex احتياطي · ') + f'{len(src)//1024} KB  ->  {out}  (data: {"injected at runtime from D1" if DEPLOY else os.path.basename(internal_path)})')
