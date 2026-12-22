// يولّد worker/src/readseed.js: عناوين الأخبار والقصص المرجعية وملخصاتها وصورها، ليعرفها الخادم عند مشاركة رابطها.
// التشغيل بعد أي تعديل على المحتوى المرجعي في src/site.src.html (وtests/readlinks يكتشف نسيانه):
//   node tools/readseed.cjs http://127.0.0.1:8787
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const pick = () => ctRead(null).items.filter((x) => x.st == 'pub').reduce((o, x) => {
  o[x.id] = { type: x.type, t: x.t, lead: String(x.lead || String(x.body || '').split('\n')[0]).slice(0, 300), img: (x.imgs || [])[0] || '', when: x.when || '', place: x.place || '', rev: x.rev || 0 }; return o; }, {});
module.exports = { pick };
if (require.main === module) (async () => {
  const b = await chromium.launch(), p = await b.newPage(); await p.goto(process.argv[2] || 'http://127.0.0.1:8787'); await p.waitForFunction(() => typeof CT != 'undefined');
  const S = await p.evaluate(pick); await b.close();
  fs.writeFileSync(path.join(__dirname, '../worker/src/readseed.js'), '// ملف مولّد: node tools/readseed.cjs. لا يُعدَّل يدويًا\nexport const READ_SEED = {\n' + Object.entries(S).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join('\n') + '\n};\n');
  console.log(Object.keys(S).length + ' عنصرًا');
})();
