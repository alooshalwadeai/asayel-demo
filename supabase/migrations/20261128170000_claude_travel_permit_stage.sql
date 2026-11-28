-- «تصريح السفر» بدل «الباركود» (طلب علي 28/11/2026): نفس المرحلة رقم 5 وصلاحيتها v5، الاسم فقط يتغيّر في كل مكان
-- لا توجد طلبات استقدام حاليًا، فلا تتأثر أي بيانات
do $$
declare f record; d text;
begin
  for f in select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname in ('public','private') and p.proname in ('vstep','stage_name','rec_ticket') and p.prosrc like '%الباركود%'
  loop
    d := replace(pg_get_functiondef(f.oid), 'الباركود', 'تصريح السفر');
    execute d;
  end loop;
end $$;
