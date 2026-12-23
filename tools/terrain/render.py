"""صور تضاريس عسير للصفحة الرئيسية، من بيانات ارتفاع مفتوحة: Terrain Tiles على AWS (صيغة terrarium).

    pip install numpy pillow
    python3 tools/terrain/render.py [hero] [phone] [relief] [model]   # بلا وسائط: الكل

المخرجات في src/art:
  sarawat.webp، sarawat-m.webp   منظر السروات من السودة (42.37 شرقًا، 18.25 شمالًا) للشاشة وللجوال
  asir.webp، asir-d.webp         تضاريس المنطقة فاتحة وداكنة، على إسقاط tools/geo_project.py، x 100-940 وy 50-1040
  model.webp، model-m.webp       مجسم المنطقة في أول الصفحة. ومعه تُكتب في data/geo.json ارتفاعات شبكة النقاط (dots.h)
                                 وزاوية النظر وحدود المحافظات عليها (view)، ومنها يحسب المتصفح موضع كل جمعية فوق المجسم.
                                 شغّله بعد tools/map_grid.cjs إن تغيّرت الشبكة.
مربعات الارتفاع تُنزَّل مرة وتُحفظ في TERRAIN_CACHE (الافتراضي مجلد مؤقت) ولا تُرفع إلى المستودع.
"""
import json, math, os, re, sys, tempfile, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'src' / 'art'
GEOF = ROOT / 'data' / 'geo.json'
GEO = json.loads(GEOF.read_text(encoding='utf8'))
CACHE = Path(os.environ.get('TERRAIN_CACHE') or Path(tempfile.gettempdir()) / 'asir-terrain')
URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/%d/%d/%d.png'


def tile(a):
    f = CACHE / ('%d_%d_%d.png' % a)
    if not f.exists():
        for k in range(4):
            try:
                f.write_bytes(urllib.request.urlopen(URL % a, timeout=30).read())
                break
            except OSError:
                if k == 3:
                    raise
    p = np.asarray(Image.open(f).convert('RGB')).astype(np.float32)
    return p[..., 0] * 256 + p[..., 1] + p[..., 2] / 256 - 32768


def load(lo0, la0, lo1, la1, z):
    tx = lambda lon: int((lon + 180) / 360 * 2 ** z)
    def ty(lat):
        r = math.radians(lat)
        return int((1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * 2 ** z)
    x0, x1, y0, y1 = tx(lo0), tx(lo1), ty(la1), ty(la0)
    CACHE.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(16) as e:
        r = list(e.map(tile, [(z, x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]))
    n = x1 - x0 + 1
    return np.maximum(np.vstack([np.hstack(r[i * n:(i + 1) * n]) for i in range(y1 - y0 + 1)]), 0), x0, y0, z


def sample(g, lon, lat):
    a, x0, y0, z = g
    x = ((lon + 180) / 360 * 2 ** z - x0) * 256 - .5
    r = np.radians(lat)
    y = ((1 - np.log(np.tan(r) + 1 / np.cos(r)) / np.pi) / 2 * 2 ** z - y0) * 256 - .5
    h, w = a.shape
    x, y = np.clip(x, 0, w - 1.01), np.clip(y, 0, h - 1.01)
    i, j = x.astype(int), y.astype(int)
    u, v = x - i, y - j
    return (a[j, i] * (1 - u) + a[j, i + 1] * u) * (1 - v) + (a[j + 1, i] * (1 - u) + a[j + 1, i + 1] * u) * v


def smooth(g, n):
    a = g[0]
    for _ in range(n):
        a = (a + np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 5
    return (a, *g[1:])


def ramp(t, stops):
    xs = [s[0] for s in stops]
    return np.stack([np.interp(t, xs, [int(s[1][i:i + 2], 16) for s in stops]) for i in (0, 2, 4)], -1)


def scene(name, az, fov, W, H, hor, ex, q, lon=42.37, lat=18.25, alt=3200, near=1200, far=190000, N=3400):
    """منظر من نقطة على ارتفاع alt باتجاه az؛ hor موضع الأفق من أعلى الصورة، وex تضخيم الارتفاع."""
    fine, wide = smooth(load(41.6, 17.6, 43.6, 19.6, 11), 2), load(40.75, 17.0, 44.85, 21.2, 10)
    def ground(lo, la):
        inside = (lo > 41.62) & (lo < 43.58) & (la > 17.62) & (la < 19.58)
        return np.where(inside, sample(fine, lo, la), sample(wide, lo, la))
    klon, klat = 111320 * math.cos(math.radians(lat)), 110574
    f = W / 2 / math.tan(math.radians(fov / 2))
    c = np.arange(W) - W / 2 + .5
    turn = np.arctan(c / f)
    D = near * (far / near) ** (np.arange(N) / (N - 1))
    dx, dy = (fn(math.radians(az) + turn)[None] * D[:, None] for fn in (np.sin, np.cos))
    # انحناء الأرض مع انكسار الهواء، ثم أول سفح يحجب ما وراءه في كل عمود
    h = ground(lon + dx / klon, lat + dy / klat) - D[:, None] ** 2 / (2 * 6371000 * 1.15)
    top = np.maximum.accumulate((h - alt) * ex / (D[:, None] * np.cos(turn)[None]) * f, 0)
    rows = hor * H - np.arange(H) - .5
    idx = np.stack([np.searchsorted(top[:, i], rows) for i in range(W)], 1)
    sky, k, col = idx >= N, np.minimum(idx, N - 1), np.arange(W)
    d, hh = D[k], h[k, col]
    lo, la, e = lon + dx[k, col] / klon, lat + dy[k, col] / klat, .0022
    gx = (ground(lo + e, la) - ground(lo - e, la)) / (2 * e * 105600)
    gy = (ground(lo, la + e) - ground(lo, la - e)) / (2 * e * 110574)
    lit = np.clip((gx * -.75 + gy * .45 + .18) / np.sqrt(1 + gx ** 2 + gy ** 2), -.4, 1)
    # البعد يفتح اللون، والأودية البعيدة أكثر ضبابًا
    t = 1 - np.exp(-d / 46000)
    mist = np.clip((1750 - hh) / 1500, 0, 1) ** 1.1 * np.clip((d - 7000) / 26000, 0, 1) * .62
    img = ramp(np.clip(t + (1 - t) * mist, 0, 1), [(0, '0B0953'), (.14, '100E78'), (.34, '1B27B4'), (.56, '2F5BEA'), (.76, '6FA9FF'), (.92, 'B9DEFF'), (1, 'DDF1FF')])
    img += (lit * np.exp(-d / 38000) * 46)[..., None] * np.array([.5, .75, 1.3])
    g = np.clip(np.arange(H) / H / hor, 0, 1)[:, None] * np.ones((1, W))
    g = np.clip(g + (.10 * np.linspace(1, 0, W)[None] ** 1.3 - .05) * g, 0, 1)
    img = np.where(sky[..., None], ramp(g, [(0, '0C0A5C'), (.42, '110F80'), (.62, '1722A6'), (.77, '2145D8'), (.88, '4A86FA'), (.955, '93C6FF'), (1, 'CBE7FF')]), img)
    img += np.random.default_rng(3).normal(0, 1.1, (H, W, 1))
    save(img, (W // 2, H // 2), name, q)


def region(X, Y, W, H):
    """قناع المنطقة بضعف الدقة على إسقاط الخريطة."""
    mask = Image.new('L', (W * 2, H * 2))
    for ring in GEO['outline'].split('M')[1:]:
        ImageDraw.Draw(mask).polygon([((float(x) - X) * 2, (float(y) - Y) * 2) for x, y in re.findall(r'(-?[\d.]+),(-?[\d.]+)', ring)], fill=255)
    return mask


def model(az=18, el=35, dist=620000, ex=5, W=1900, pad=24, N=4200, fine=1.5, night=(12, 10, 92)):
    """مجسم المنطقة من الجنوب الغربي؛ az اتجاه النظر، وel زاوية الارتفاع، وex تضخيم الارتفاع."""
    size, W, pad = W, int(W * fine), int(pad * fine)   # أدق ثم تُصغَّر، فتنعم الحواف
    wide = smooth(load(40.75, 17.0, 44.85, 21.2, 10), 5)
    broad = smooth(wide, 40)
    mask = np.asarray(region(0, 0, 1000, 1100).filter(ImageFilter.GaussianBlur(1.5))).astype(float) / 255
    KX, KY, lon0, lat0 = 111320 * math.cos(math.radians(18.9)), 110574, 42.55, 18.95
    a, g = math.radians(az), dist * math.cos(math.radians(el))
    sa, ca, alt = math.sin(a), math.cos(a), dist * math.sin(math.radians(el))
    clon, clat = lon0 - g * sa / KX, lat0 - g * ca / KY
    def inside(lo, la):
        x, y = (246.48 * lo - 10048.5) * 2, (5517.3 - 260.83 * la) * 2
        return mask[np.clip(y.astype(int), 0, 2199), np.clip(x.astype(int), 0, 1999)] * ((x > 0) & (x < 1999) & (y > 0) & (y < 2199))
    P = np.array([(float(x), float(y)) for x, y in re.findall(r'(-?[\d.]+),(-?[\d.]+)', GEO['outline'])])
    lo, la = (P[:, 0] + 10048.5) / 246.48, (5517.3 - P[:, 1]) / 260.83
    dx, dy = (lo - clon) * KX, (la - clat) * KY
    F, R = dx * sa + dy * ca, dx * ca - dy * sa
    u, v = R / F, (alt - sample(wide, lo, la) * ex) / F
    k = (W - 2 * pad) / (u.max() - u.min())
    ox, oy, H = pad - u.min() * k, pad - v.min() * k, int(((alt / F).max() - v.min()) * k + 3 * pad)
    # كل عمود شعاع أرضي: أول ارتفاع يحجب ما وراءه
    f = np.linspace(F.min() - 6000, F.max() + 6000, N)[:, None]
    cu = (np.arange(W) + .5 - ox)[None] / k * f
    lo, la = clon + (f * sa + cu * ca) / KX, clat + (f * ca - cu * sa) / KY
    m = inside(lo, la)
    h = np.where(m > .5, sample(wide, lo, la), -1e5)
    y = (alt - h * ex) / f * k + oy
    top, rows = np.minimum.accumulate(y, 0), np.arange(H) + .5
    idx = np.stack([np.searchsorted(-top[:, i], -rows) for i in range(W)], 1)
    sky, j, col = idx >= N, np.minimum(idx, N - 1), np.arange(W)
    lo, la, hh, far, below = lo[j, col], la[j, col], np.maximum(h[j, col], 0), np.broadcast_to(f, (N, W))[j, col], rows[:, None] - y[j, col]
    wall = (below > 4 * fine) & ~sky & ((j == 0) | (m[np.maximum(j - 1, 0), col] < .5))
    def shade(z, q, e=.004):
        gx = (sample(z, lo + e, la) - sample(z, lo - e, la)) / (2 * e * 105600) * q
        gy = (sample(z, lo, la + e) - sample(z, lo, la - e)) / (2 * e * 110574) * q
        return np.clip((gx * .55 - gy * .25 + .6) / np.sqrt(1 + gx ** 2 + gy ** 2), 0, 1.2)
    t = shade(wide, 5) * .6 + shade(broad, 16) * .4 - .55
    img = ramp(np.clip(hh / 2900, 0, 1), [(0, '12107E'), (.3, '17209E'), (.62, '1D3BC6'), (.85, '2F66EE'), (1, '7DB8FF')])
    img = img * np.clip(1 + t * 1.9, .2, 2.1)[..., None] + np.clip(t - .15, 0, 1)[..., None] * 100
    img *= (1.04 - .5 * (far - far.min()) / (far.max() - far.min()))[..., None]
    deep = np.clip(below / 130 / fine, 0, 1)[..., None]
    img = np.where(wall[..., None], np.array([28, 48, 180]) * (1 - deep) + np.array(night) * deep, img)
    img = np.where(sky[..., None], np.array(night, float), img)
    # حدود المحافظات على التضاريس نفسها: حيث يتغير رقم المحافظة بين بكسل وجاره، وحافة المنطقة أوضح
    ids = Image.new('L', (4000, 4400))
    num = lambda s: [(float(x), float(y)) for x, y in re.findall(r'(-?[\d.]+),(-?[\d.]+)', s)]
    for i, gv in enumerate(GEO['govs']):
        for ring in gv['d'].split('M')[1:]:
            ImageDraw.Draw(ids).polygon([(x * 4, y * 4) for x, y in num(ring)], fill=i + 1)
    ids = np.asarray(ids)
    gid = ids[np.clip(((5517.3 - 260.83 * la) * 4).astype(int), 0, 4399), np.clip(((246.48 * lo - 10048.5) * 4).astype(int), 0, 3999)].astype(int)
    gid = np.where(sky | wall, -1, gid)
    def lines(px):
        a, b = np.zeros((H, W), bool), np.zeros((H, W), bool)
        for ax in (0, 1):
            n = np.roll(gid, 1, ax)
            a |= (gid != n) & (gid > 0) & (n > 0)
            b |= (gid != n) & ((gid < 0) | (n < 0))
        grow = lambda m, k: np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(k)).filter(ImageFilter.GaussianBlur(.8))) / 255.
        top_only = np.where(sky | wall, .0, 1.)
        w = np.maximum(grow(a, px) * .62, grow(b, px) * .8 * top_only)[..., None]
        return img * (1 - w) + np.array([176, 220, 255.]) * w
    save(lines(3), (size, int(H / fine)), 'model', 80)
    save(lines(5), (size // 2, int(H / fine) // 2), 'model-m', 78)
    # ارتفاع كل خانة في شبكة النقاط بمئات الأمتار: حرف واحد يبدأ من "0"
    D = GEO['dots']
    D['h'] = [''.join('.' if c == '.' else chr(48 + int(round(float(sample(wide, np.array((D['x'] + i * D['s'] + (n % 2) * D['s'] / 2 + 10048.5) / 246.48), np.array((5517.3 - D['y'] - n * D['s'] * math.sqrt(3) / 2) / 260.83))) / 100))) for i, c in enumerate(r)) for n, r in enumerate(D['r'])]
    GEO['view'] = dict(w=size, h=int(H / fine), x=round(clon, 5), y=round(clat, 5), kx=round(KX), ky=KY, sin=round(sa, 6), cos=round(ca, 6), alt=round(alt), ex=ex, k=round(k / fine, 2), ox=round(ox / fine, 2), oy=round(oy / fine, 2))
    # حدود كل محافظة على الصورة، مبسّطة، للمس والمؤشر فقط
    def flat(ring):
        q = np.array(num(ring))
        lo, la = (q[:, 0] + 10048.5) / 246.48, (5517.3 - q[:, 1]) / 260.83
        dx, dy = (lo - clon) * KX, (la - clat) * KY
        F = dx * sa + dy * ca
        z = np.stack([(dx * ca - dy * sa) / F * k + ox, (alt - sample(wide, lo, la) * ex) / F * k + oy], 1) / fine
        out = [z[0]]
        for v in z[1:]:
            if np.hypot(*(v - out[-1])) > 9:
                out.append(v)
        return 'M' + 'L'.join('%d,%d' % tuple(v) for v in out) + 'Z'
    GEO['view']['g'] = [''.join(flat(r) for r in gv['d'].split('M')[1:]) for gv in GEO['govs']]
    GEOF.write_text(json.dumps(GEO, ensure_ascii=False, separators=(',', ':')), encoding='utf8')


def relief(q=2.0, X=100, Y=50, W=840, H=990):
    wide = load(40.75, 17.0, 44.85, 21.2, 10)
    w, h = int(W * q * 1.5), int(H * q * 1.5)
    lon = (X + (np.arange(w) + .5) / w * W + 10048.5) / 246.48
    LO, LA = np.meshgrid(lon, (5517.3 - (Y + (np.arange(h) + .5) / h * H)) / 260.83)
    z, broad = sample(smooth(wide, 2), LO, LA), sample(smooth(wide, 26), LO, LA)
    px, a, l = (lon[1] - lon[0]) * 105600, np.radians(135), np.radians(42)
    def shade(z, ex):
        gy, gx = np.gradient(z * ex, px)
        return (np.sin(l) + np.cos(l) * (-gx * np.cos(a) + gy * np.sin(a))) / np.sqrt(1 + gx ** 2 + gy ** 2)
    # خارج المنطقة لون واحد: لا يظهر في الخريطة، ويصغّر الملف إلى النصف
    mask = region(X, Y, W, H)
    out = np.asarray(mask.filter(ImageFilter.MaxFilter(17)).resize((w, h))) < 128
    f = shade(z, 3.2) * .62 + shade(broad, 7) * .38 - .67
    for name, stops, dark, light, ink in (
            ('asir', [(0, 'E6F0FF'), (.2, 'D3E4FF'), (.45, 'B8D2FF'), (.7, '9DC0FF'), (1, '7FAAFF')], 1.15, 1.3, (34, 52, 170)),
            ('asir-d', [(0, '16147A'), (.3, '1D1C96'), (.6, '2A33BE'), (1, '4A6BF0')], 1.2, .5, (8, 6, 60))):
        im, s = ramp(np.clip(z / 3000, 0, 1), stops), np.clip(-f, 0, 1)[..., None] * dark
        im = im * (1 - s) + np.array(ink) * s
        im = im + np.clip(f, 0, 1)[..., None] * light * (255 - im)
        im[out] = [int(stops[0][1][i:i + 2], 16) for i in (0, 2, 4)]
        save(im, (int(W * q), int(H * q)), name, 76)


def save(img, size, name, q):
    OUT.mkdir(exist_ok=True)
    Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).resize(size, Image.LANCZOS).save(OUT / (name + '.webp'), quality=q, method=6)
    print(name, (OUT / (name + '.webp')).stat().st_size // 1024, 'KB')


JOBS = {'hero': lambda: scene('sarawat', 331, 60, 4400, 2300, .66, 1.6, 82),
        'phone': lambda: scene('sarawat-m', 322, 30, 1800, 2700, .74, 1.5, 80),
        'relief': relief, 'model': model}
if __name__ == '__main__':
    for j in sys.argv[1:] or JOBS:
        JOBS[j]()
