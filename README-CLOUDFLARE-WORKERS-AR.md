# XIRO — تجهيز المتجر والنشر

## محتويات المشروع
- متجر عربي / إنجليزي متجاوب مع الموبايل.
- كتالوج المنتجات والتصنيفات والبحث وصفحة تفاصيل المنتج.
- خيارات اللون والمقاس والمخزون.
- حسابات العملاء وتسجيل الدخول.
- سلة مشتريات وطلب دفع عند الاستلام (COD).
- لوحة إدارة على `/admin` لإضافة المنتجات، إنشاء مقاسات متعددة، تعديل مخزون كل خيار، إظهار/إخفاء المنتجات، وتعقب حالات الطلبات.
- Supabase للمصادقة وقاعدة البيانات، وCloudflare Workers للاستضافة.

## 1) إعداد قاعدة بيانات Supabase
من Supabase افتح SQL Editor وشغّل الملفات بالترتيب:
1. `supabase/migrations/0001_initial_schema.sql`
2. `supabase/migrations/0002_secure_checkout.sql`
3. `supabase/migrations/0003_admin_bootstrap.sql`

بعد إنشاء حسابك من المتجر، افتح Authentication ثم Users وانسخ UUID الخاص بحسابك. في SQL Editor نفّذ:

```sql
update public.profiles
set role = 'admin'
where id = 'ضع-UUID-حسابك-هنا';
```

الترقية دي لازم تتم من SQL Editor بصلاحية قاعدة البيانات، ومش من واجهة المتجر.

## 2) إعداد متغيرات البناء
المشروع يحتوي `.env.production` بقيم Supabase العامة (Project URL وPublishable key). دي مفاتيح واجهة عامة وليست Service Role Key. لا تضف أبدًا `service_role` أو `secret key` إلى ملفات الواجهة أو GitHub.

لو غيّرت مشروع Supabase، حدّث:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

## 3) النشر على Cloudflare Workers
إعدادات المشروع موجودة في `wrangler.jsonc`:
- Build command: `npm install && npm run build`
- Deploy command: `npx wrangler deploy`
- Worker name: `xiro-store`

من Cloudflare افتح Workers & Pages، اربط مستودع GitHub، واستخدم إعدادات البناء أعلاه. أو شغّل محليًا:

```bash
npm install
npm run build
npx wrangler login
npx wrangler deploy
```

## 4) اختبار قبل استقبال طلبات حقيقية
1. أضف منتجًا تجريبيًا من `/admin` مع صورة عامة ورابطها.
2. أضف مخزونًا لكل مقاس/لون.
3. أنشئ حساب عميل منفصلًا.
4. جرّب إضافة منتج للسلة ثم نفّذ طلب COD تجريبيًا.
5. راجع الطلب من لوحة الإدارة وغيّر حالته.
6. اختبر المقاسات التي مخزونها صفر، وتأكد أنها غير قابلة للشراء.

## ملاحظات
- وسيلة الدفع المفعّلة حاليًا هي الدفع عند الاستلام فقط؛ لا يوجد دفع بطاقات في هذه النسخة.
- رسوم الشحن الافتراضية 60 جنيهًا، ويمكن تعديلها في `store_settings` تحت المفتاح `shipping` بقيمة مثل `{"fee":75}`.
- لا تعتبر المتجر جاهزًا لاستقبال أموال أو طلبات حقيقية قبل تنفيذ migrations واختبار اتصال Supabase وسيناريو الطلب كاملًا.
- لوحة الإدارة محمية بدور `admin` في جدول `profiles` وبسياسات RLS. لا تشارك بيانات دخول المسؤول.
