// اسم واحد لدالتين: الأخيرة تحل محل الأولى بصمت. الزائر لا يحمّل كود اللوحة فلا يظهر الخلل إلا لمن دخل بحساب الفريق
// التشغيل: node tests/dupnames.test.cjs (بلا خادم)
const fs = require('fs'), path = require('path'), s = fs.readFileSync(path.join(__dirname, '../src/site.src.html'), 'utf8');
const seen = {}, L = s.split('\n');
L.forEach((l, i) => { for (const m of l.matchAll(/(?:^|[;}/])\s*(?:async )?function ([\w$]+)\(/g)) { const pre = l.slice(0, m.index + 1); let d = 0; for (const c of pre) d += c === '{' ? 1 : c === '}' ? -1 : 0; if (/^[ \t]/.test(l) || d > 0) continue; (seen[m[1]] = seen[m[1]] || []).push(i + 1); } });
const dup = Object.entries(seen).filter(([, v]) => v.length > 1);
console.log(Object.keys(seen).length > 300 && !dup.length ? 'ok   كل دالة عامة لها اسم وحيد (' + Object.keys(seen).length + ')' : 'FAIL أسماء مكررة: ' + dup.map(([k, v]) => k + ' ' + v.join('،')).join(' | '));
if (dup.length) process.exitCode = 1;
