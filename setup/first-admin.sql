-- إنشاء حساب المدير الأول في القاعدة الجديدة
-- قبل تشغيل هذا الملف: من لوحة Supabase افتح Authentication ثم Users ثم Add user ثم Create new user
--   البريد: admin@staff.asayel.app   (كلمة «admin» هي اسم الدخول، ويمكنك تغييرها هنا وفي البريد معًا)
--   كلمة المرور: تختارها أنت (6 خانات أو أكثر)، وفعّل Auto Confirm User
-- بعدها شغّل هذا الملف في SQL Editor، وادخل الموقع بالضغط على الشعار ثم اسم الدخول وكلمة المرور.

insert into public.staff (id, name, username, is_manager, payroll, active)
select id, 'المدير', split_part(email, '@', 1), true, true, true
from auth.users
where email = 'admin@staff.asayel.app'
on conflict do nothing;

select case when exists (select 1 from public.staff where username = 'admin' and is_manager)
  then 'تم إنشاء حساب المدير' else 'لم يُنشأ: تأكد من إضافة المستخدم في Authentication بالبريد نفسه' end as النتيجة;
