#!/usr/bin/env python3
"""استعادة كاملة من نسخة احتياطية نُزّلت من اللوحة (الإعدادات › عام › النسخ الاحتياطية).

  python3 tools/restore_backup.py asir-....json.gz restore.sql

يكتب ملف SQL يفرغ كل جدول موجود في النسخة ثم يملؤه. لا يمس سجل التدقيق ولا مفاتيح الدخول.
التطبيق على قاعدة فيها كل الترحيلات، انظر docs/RECOVERY.md
"""
import gzip, json, sys
q = lambda v: 'NULL' if v is None else str(v) if isinstance(v, (int, float)) else "'" + v.replace("'", "''") + "'"
SECRET = "key NOT IN ('session_key','preview_code_hash','preview_salt','brand_drop_hash') AND key NOT LIKE 'push_%'"

def sql(b):
    out = ['PRAGMA defer_foreign_keys = true;']
    for t in b['tables']: out.append(f'DELETE FROM "{t}"' + (f' WHERE {SECRET};' if t == 'settings' else ';'))
    for t, d in b['tables'].items():
        cols = ', '.join(f'"{c}"' for c in d['cols'])
        for r in d['rows']: out.append(f'INSERT INTO "{t}" ({cols}) VALUES ({", ".join(map(q, r))});')
    return '\n'.join(out) + '\n'

if __name__ == '__main__':
    if len(sys.argv) != 3: sys.exit(__doc__)
    b = json.load(gzip.open(sys.argv[1], 'rt', encoding='utf8'))
    open(sys.argv[2], 'w', encoding='utf8').write(sql(b))
    print(f"{b['at']}: {len(b['tables'])} جدولًا، {sum(len(d['rows']) for d in b['tables'].values())} صفًا -> {sys.argv[2]}")
