# نسخة تجربة الإطلاق

نسخة مستقلة يفتحها الفريق برابط شخصي قبل اعتماد الدمج. لها Worker وقاعدة وتخزين خاصة بها، فلا يصل ما يُجرَّب فيها إلى الموقع القائم.

| | الموقع القائم | نسخة التجربة |
|---|---|---|
| الإعداد | `wrangler.toml` | `wrangler.trial.toml` |
| Worker | `asir-org` | `asir-launch-trial` |
| القاعدة | `asir-council` | `asir-launch-trial` |
| النسخة | المختبر | `EDITION=launch` |
| الوصول | كما هو | `private`: برابط دخول شخصي فقط |

## الإنشاء (مرة واحدة)

```bash
npx wrangler d1 create asir-launch-trial          # ضع المعرّف في wrangler.trial.toml
npx wrangler r2 bucket create asir-launch-trial
python3 tools/trial_db.py 30                      # ملف القاعدة كاملاً، ويطبع مسار رابط الدخول مرة واحدة
npx wrangler d1 execute asir-launch-trial --remote -y -c wrangler.trial.toml --file=seed/trial.sql
npx wrangler deploy -c wrangler.trial.toml
```

بيانات البداية من ملفات المستودع فقط: الاسم والتصنيف والمحافظة وتواريخ التراخيص، بلا بيانات تواصل. وبقية الفريق تُنشأ روابطهم من اللوحة: الإعدادات › المستخدمون.

## التحديث

```bash
npx wrangler deploy -c wrangler.trial.toml
```

## الإزالة

حذف الـ Worker والقاعدة والتخزين التي تحمل الاسم `asir-launch-trial`، ولا أثر لذلك على الموقع القائم.
