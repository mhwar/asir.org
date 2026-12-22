-- 0027_assoc_page — ما تعرضه صفحة الجمعية العامة: الرؤية، والأرقام بمصدرها، والجوائز، والأدلة، والعنوان المنشور
-- إضافة فقط: لا تُمس أي بيانات قائمة، وكلها اختيارية ولا يظهر منها للزائر إلا ما عُبّئ. (تُشغَّل أيضاً من اللوحة: /api/admin/migrate/0027)
ALTER TABLE association_profiles ADD COLUMN vision    TEXT;   -- رؤية الجمعية
ALTER TABLE association_profiles ADD COLUMN page_nums TEXT;   -- رقم في كل سطر: «16,200 مشوار نقل خيري»
ALTER TABLE association_profiles ADD COLUMN nums_src  TEXT;   -- مصدر الأرقام وفترتها، ولا تُعرض الأرقام بدونه
ALTER TABLE association_profiles ADD COLUMN awards    TEXT;   -- جائزة أو شهادة في كل سطر
ALTER TABLE association_profiles ADD COLUMN guides    TEXT;   -- دليل في كل سطر: العنوان ثم الرابط
ALTER TABLE association_profiles ADD COLUMN visit     TEXT;   -- العنوان وساعات العمل كما تُنشر للزوار
