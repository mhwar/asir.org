// شبكة نقاط خريطة الرئيسية: خلايا سداسية فوق حدود المحافظات ومركز كتلة كل محافظة، تُكتب في geo.json باسم dots
// التشغيل عند تغيّر الحدود فقط: node tools/map_grid.cjs (يحتاج playwright). توزيع النقاط نفسه يُحسب في المتصفح من عدد الجمعيات الحالي (lhSlots)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const F = path.join(__dirname, '../data/geo.json'), geo = JSON.parse(fs.readFileSync(F, 'utf8'));
const A = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/public.json'), 'utf8')), L = Array.isArray(A) ? A : A.assoc || Object.values(A).find(Array.isArray);
const N = geo.govs.map((g) => L.filter((a) => a.gov == g.ar).length);
// موضع اسم المحافظة الذي تُفضَّل الكتلة قربه، لما لا يصلح له موضع الاسم الأصلي
const O = { 'أحد رفيدة': [-8, -2], 'سراة عبيدة': [16, -24], 'الحرجة': [6, 10], 'ظهران الجنوب': [8, 2], 'المجاردة': [0, -2], 'بارق': [-6, 2], 'محايل عسير': [4, 0], 'رجال ألمع': [3, -14], 'الفرشة': [0, -4] };
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const dots = await p.evaluate(({ govs, N }) => {
    const S = 10.4, H = S * Math.sqrt(3) / 2, X = 126, Y = 66, sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); document.body.append(sv);
    const pa = govs.map((g) => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', g.d); sv.append(e); return e; });
    const inn = (g, x, y) => pa[g].isPointInFill(new DOMPoint(x, y)), any = (x, y) => pa.findIndex((e, g) => inn(g, x, y)), ring = (x, y, r, f) => [0, 1, 2, 3, 4, 5].every((k) => f(x + r * Math.cos(k * Math.PI / 3), y + r * Math.sin(k * Math.PI / 3)));
    const G = [], R = [];
    for (let r = 0; r < 960 / H; r++) { let s = ''; for (let c = 0; c < 800 / S; c++) { const x = X + c * S + (r % 2 ? S / 2 : 0), y = Y + r * H; let g = any(x, y); if (g > -1 && !ring(x, y, 7, (a, b) => any(a, b) > -1)) g = -1;
      const deep = g > -1 && ring(x, y, 5, (a, b) => inn(g, a, b)), ch = g < 0 ? '.' : String.fromCharCode((deep ? 65 : 97) + g); s += ch; if (g > -1) G.push([x, y, g, deep]); } R.push(s); }
    // مركز كل كتلة: أصغر دائرة تتسع لعدد جمعيات المحافظة، قريبة من موضع اسمها، والأكثر عددًا أولًا
    const used = G.map(() => 0), C = [];
    govs.map((g, i) => i).sort((a, b) => N[b] - N[a]).forEach((gi) => { let best;
      G.forEach((c, ci) => { if (c[2] != gi) return; const Q = []; G.forEach((q, i) => { if (used[i]) return; const d = Math.hypot(q[0] - c[0], q[1] - c[1]); if (d < 110) Q.push([i, d, q[2] == gi ? (q[3] ? 0 : 5) : 16]); });
        if (Q.length < N[gi]) return; Q.sort((a, b) => a[1] + a[2] - b[1] - b[2]); const T = Q.slice(0, N[gi]), pen = Math.max(...T.map((t) => t[1])) + 1.1 * T.filter((t) => t[2] == 16).length + .12 * Math.hypot(c[0] - govs[gi].x, c[1] - govs[gi].y); if (!best || pen < best.pen) best = { pen, T, ci }; });
      C[gi] = [+G[best.ci][0].toFixed(1), +G[best.ci][1].toFixed(1)]; best.T.forEach((t) => G.forEach((q, i) => { if (Math.hypot(q[0] - G[t[0]][0], q[1] - G[t[0]][1]) < S * 1.8) used[i] = 1; })); });
    return { s: S, x: X, y: Y, r: R, c: C };
  }, { N, govs: geo.govs.map((g) => ({ d: g.d, x: g.lx + (O[g.ar] || [0, 0])[0], y: g.ly + (O[g.ar] || [0, 0])[1] })) });
  await b.close(); geo.dots = dots; fs.writeFileSync(F, JSON.stringify(geo)); console.log(dots.r.length + ' صفًا، ' + N.reduce((a, c) => a + c, 0) + ' جمعية');
})();
