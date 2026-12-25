#!/usr/bin/env python3
"""قاعدة اختبار من الترحيلات والبيانات المنشورة: python3 tools/test_db.py out.sqlite
البيانات الأولية وُضعت في المنصة قبل ترحيل دليل نوى (0026)، فتُدخل هنا قبله."""
import glob, os, sqlite3, subprocess, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
subprocess.run([sys.executable, R + '/tools/seed_d1.py'], check=True)
c = sqlite3.connect(sys.argv[1]); M = sorted(glob.glob(R + '/migrations/*.sql'))
L = [m for m in M if os.path.basename(m) < '0026'] + sorted(glob.glob(R + '/seed/*.sql')) + [m for m in M if os.path.basename(m) >= '0026']
for f in L:
    try: c.executescript(open(f, encoding='utf8').read())
    except sqlite3.Error as e: sys.exit(f'{os.path.basename(f)}: {e}')
# مدير وهمي يدخل به خادم الاختبار المحلي (DEV_AUTH_EMAIL)
c.execute("INSERT INTO users (email, name_ar, role_key) VALUES ('team@example.test', 'عضو تجربة', 'admin')")
c.commit(); print('associations', c.execute('SELECT count(*) FROM associations').fetchone()[0])
