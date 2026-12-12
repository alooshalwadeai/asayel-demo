-- كلمة مرور العميل: أرقام وأحرف إنجليزية (صغيرة أو كبيرة) ورموز، 6 خانات على الأقل (حتى 64)، بدون مسافات
create or replace function private.cust_pw_ok(p text)
returns boolean language sql immutable set search_path to ''
as $$ select coalesce(p, '') ~ '^[!-~]{6,64}$' $$;

-- رسائل الخطأ في التسجيل واستعادة كلمة المرور
do $$
declare f text; d text;
begin
  foreach f in array array['public.cust_register(text,text,text,text,text,jsonb)', 'public.cust_recover(text,text,text,text)'] loop
    d := pg_get_functiondef(f::regprocedure);
    d := replace(d, 'كلمة المرور الجديدة 8 أرقام، ولا يتكرر نفس الرقم أكثر من 4 مرات',
                    'كلمة المرور الجديدة 6 خانات على الأقل: أرقام وأحرف إنجليزية ورموز، بدون مسافات');
    d := replace(d, 'كلمة المرور 8 أرقام، ولا يتكرر نفس الرقم أكثر من 4 مرات',
                    'كلمة المرور 6 خانات على الأقل: أرقام وأحرف إنجليزية ورموز، بدون مسافات');
    execute d;
  end loop;
end $$;
