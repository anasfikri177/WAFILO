# WAFILO

منصة مغربية للولاء والمكافآت الرقمية، مبنية لتخدم المقاهي والمطاعم والحلاقة والتجميل والمتاجر والخدمات.

## التقنية
- Next.js 15 App Router + React 19 + TypeScript
- واجهات عربية RTL ومتجاوبة
- Supabase Auth + PostgreSQL + Row Level Security
- بنية متعددة الأنشطة التجارية (multi-tenant)

## التشغيل المحلي
```bash
npm install
cp .env.example .env.local
npm run dev
```

ثم افتح http://localhost:3000.

## إعداد Supabase
1. أنشئ مشروع Supabase مخصصاً لـ WAFILO (لا تستخدم مشروعاً تابعاً لتطبيق آخر).
2. انسخ Project URL وPublishable key إلى `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
3. نفّذ ملفات SQL بالترتيب من مجلد `supabase/migrations` داخل SQL Editor.
4. في إعدادات Auth، اضبط Site URL على رابط التطبيق، وأضف `/auth/callback` إلى Redirect URLs.
5. فعّل تأكيد البريد الإلكتروني قبل إطلاق التسجيل للعامة.

> لا تضع Secret key أو Service Role key في متغير يبدأ بـ `NEXT_PUBLIC_` أو في ملفات Git. لا يحتاج التطبيق حالياً إلى Service Role key.

## المسارات
- `/` الصفحة التعريفية.
- `/auth` إنشاء الحساب وتسجيل الدخول.
- `/dashboard` لوحة التاجر (تجريبية حالياً؛ محمية بجلسة Supabase عند إعداد المشروع).

## حالة التنفيذ
- الواجهة التعريفية ولوحة عرض تجريبية جاهزتان.
- واجهة التسجيل والدخول وربط جلسة Supabase وتهيئة النشاط التجاري عبر RPC موجودة في الكود.
- مخطط قاعدة البيانات وسياسات RLS وعلاقات منع خلط بيانات الأنشطة موجودة كملفات migrations.
- لوحة التاجر لا تزال تعرض بيانات توضيحية؛ CRUD للعملاء والبرامج والطوابع، QR الفعلي، الاشتراكات، والفوترة لم تُفعّل بعد.
- لم يتم ربط المشروع بعد بمشروع Supabase مخصص أو نشره على Vercel، لذلك لا يمكن اعتبار التسجيل وقاعدة البيانات جاهزين للإنتاج حتى تطبيق migrations وإضافة مفاتيح المشروع واختبار التدفق.

## الفحوصات
```bash
npm run lint
npm run build
```
