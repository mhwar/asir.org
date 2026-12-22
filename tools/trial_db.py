#!/usr/bin/env python3
"""قاعدة نسخة التجربة في ملف واحد: الترحيلات، ثم بيانات المستودع، ثم رابط دخول أول.

  python3 tools/trial_db.py [أيام]   -> trial.sql داخل seed/ (خارج المستودع) + مسار الرابط على الشاشة

الترحيل 0026 يعدّل دليل التصنيف بعد وجود البيانات، فتُدرج البيانات قبله. جدول d1_migrations يُملأ
ليعرف wrangler أن الترحيلات طُبّقت. الرابط لا يُخزَّن، بل بصمته فقط كما في worker/src/keys.js.
للقاعدة الجديدة الفارغة وحدها: التشغيل على قاعدة فيها جداول يتوقف عند أول CREATE TABLE.
"""
import datetime, glob, hashlib, os, secrets, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
days = int(sys.argv[1]) if len(sys.argv) > 1 else 30
subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'seed_d1.py')], check=True, stdout=subprocess.DEVNULL)
read = lambda p: open(p, encoding='utf8').read().rstrip() + '\n'
migs = sorted(glob.glob(os.path.join(ROOT, 'migrations', '*.sql')))
seeds = sorted(glob.glob(os.path.join(ROOT, 'seed', '0*.sql')))
after = [m for m in migs if os.path.basename(m) >= '0026']
parts = [read(p) for p in [m for m in migs if m not in after] + seeds + after]
parts.append('CREATE TABLE IF NOT EXISTS d1_migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL);\n')
parts += [f"INSERT INTO d1_migrations (name) VALUES ('{os.path.basename(m)}');\n" for m in migs]
t, mail = secrets.token_urlsafe(24), 'trial-admin@example.invalid'
exp = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=days)).strftime('%Y-%m-%dT%H:%M:%SZ')
parts.append(f"INSERT INTO users (email, name_ar, role_key) VALUES ('{mail}', 'مدير التجربة', 'admin');\n"
             f"INSERT INTO login_links (user_id, token_hash, label, created_by, expires_at) SELECT id, '{hashlib.sha256(t.encode()).hexdigest()}', 'رابط التجربة الأول', 'trial-setup', '{exp}' FROM users WHERE email = '{mail}';\n")
with open(os.path.join(ROOT, 'seed', 'trial.sql'), 'w', encoding='utf8') as f:
    f.write('\n'.join(parts))
print(f'/k/{t}')
