-- أوامر كانت للمدير فقط صارت صلاحيات يمنحها المدير لأي موظف (طلب علي 2026-12-08)
--   stage_back      رجوع خطوة في متابعة الاستقدام
--   set_rec_prices  تعديل أسعار الاستقدام والتأمين
--   set_policy      تعديل سعر التفويض وسياسة التعاقد والأسئلة الشائعة
--   set_named       تعديل جنسيات ومكاتب الاستقدام المعيّن بالاسم
--   cv_delete       حذف السير الذاتية
--   legacy_report   تقرير عملاء الاستقدام قبل البرنامج
--   set_rent_prices تعديل أسعار الإيجار
--   ag_admin        تعديل/إلغاء قيود الوكلاء وإضافة/تعديل مكاتبهم
--   staff_admin     إضافة الموظفين وتغيير رموزهم وإيقافهم وتوزيع الصلاحيات
--   hr_admin        صلاحية دخول قسم الرواتب لموظف + حذف موظف من الرواتب
--   hr_rates        تعديل مبالغ الحوافز ونسب التأمينات
--   reviews_admin   إدارة آراء العملاء
-- + كل موظف يغيّر كلمة مروره بنفسه، وقائمة «الموظفون» في الدخول لا تعرض حسابات الإدارة

create or replace function private.perm_keys()
 returns text language sql immutable set search_path to ''
as $function$
  select '^(v[1-9]|nm_price|nm_paid|rec_pay|rec_adj|rec_swap|visa_assist|med_swap|ag_entry|taf_edit|rent_ok|rent_workers|payroll|audit|chat_full|chat_arch|shelter|shelter_admin|shelter_view|transfer|marketing|cv_edit|notice_send|pg_customers|pg_reports|pg_insights|pg_chat|pg_guarantee|pg_leaves|stage_back|set_rec_prices|set_policy|set_named|cv_delete|legacy_report|set_rent_prices|ag_admin|staff_admin|hr_admin|hr_rates|reviews_admin)$'
$function$;

do $m$
declare f text; d text; n text;
  r jsonb := jsonb_build_array(
    jsonb_build_array('public.rec_stage(uuid,integer)',
      $a$if not private.is_manager() then raise exception 'no_perm' using hint = 'الرجوع خطوة للمدير فقط'; end if;$a$,
      $b$if not private.can_stage('stage_back') then raise exception 'no_perm' using hint = 'الرجوع خطوة لمن تمنحه الإدارة صلاحية «رجوع خطوة»'; end if;$b$),
    jsonb_build_array('public.staff_create(text,text,text)',
      $a$if not private.is_manager() then raise exception 'للمدير فقط'; end if;$a$,
      $b$if not private.can_stage('staff_admin') then raise exception 'للمدير فقط'; end if;$b$),
    jsonb_build_array('public.staff_set_password(uuid,text)',
      $a$if not private.is_manager() then raise exception 'للمدير فقط'; end if;$a$,
      $b$if not private.can_stage('staff_admin') then raise exception 'للمدير فقط'; end if;$b$),
    jsonb_build_array('public.staff_set_active(uuid,boolean)',
      $a$if not private.is_manager() then raise exception 'للمدير فقط'; end if;$a$,
      $b$if not private.can_stage('staff_admin') then raise exception 'للمدير فقط'; end if;
  if not private.is_manager() and p_id = auth.uid() then raise exception 'لا يمكن إيقاف حسابك'; end if;$b$),
    jsonb_build_array('public.stage_perms()',
      $a$if not private.is_manager() then raise exception 'manager only'; end if;$a$,
      $b$if not private.can_stage('staff_admin') then raise exception 'manager only'; end if;$b$),
    jsonb_build_array('public.set_stage_perms(uuid,text[],text[])',
      $a$if not private.is_manager() then raise exception 'manager only'; end if;$a$,
      $b$if not private.can_stage('staff_admin') then raise exception 'manager only'; end if;$b$),
    jsonb_build_array('public.set_stage_perms(uuid,text[],text[])',
      $a$if o.is_manager then raise exception 'المدير يملك كل الصلاحيات'; end if;$a$,
      $b$if o.is_manager then raise exception 'المدير يملك كل الصلاحيات'; end if;
  if not private.is_manager() then
    if p_id = auth.uid() then raise exception 'تعديل صلاحياتك للمدير فقط'; end if;
    -- صلاحية «إدارة الموظفين» نفسها يمنحها أو يسحبها المدير فقط
    p_perms := array_remove(coalesce(p_perms, '{}'), 'staff_admin') || case when 'staff_admin' = any(o.perms) then array['staff_admin'] else '{}'::text[] end;
  end if;$b$),
    jsonb_build_array('public.hr_set_access(uuid,boolean)',
      $a$if not private.is_manager() then raise exception 'للمدير فقط'; end if;$a$,
      $b$if not private.can_stage('hr_admin') then raise exception 'للمدير فقط'; end if;$b$),
    jsonb_build_array('public.hr_delete_employee(uuid)',
      $a$if not private.is_manager() then raise exception 'حذف الموظف للمدير فقط'; end if;$a$,
      $b$if not private.can_stage('hr_admin') then raise exception 'حذف الموظف للمدير فقط'; end if;$b$),
    jsonb_build_array('public.rec_legacy_report()',
      $a$array['v1','v2','v3','v4','v5','v6','v7','v8','v9','rec_pay','rec_adj']::text[]$a$,
      $b$array['v1','v2','v3','v4','v5','v6','v7','v8','v9','rec_pay','rec_adj','legacy_report']::text[]$b$),
    jsonb_build_array('public.reviews_admin()',
      $a$private.can_stage('marketing'))$a$,
      $b$private.can_stage('marketing') or private.can_stage('reviews_admin'))$b$),
    jsonb_build_array('public.review_hide(uuid,boolean)',
      $a$private.can_stage('marketing'))$a$,
      $b$private.can_stage('marketing') or private.can_stage('reviews_admin'))$b$)
  );
  x jsonb;
begin
  for x in select * from jsonb_array_elements(r) loop
    f := x->>0;
    d := pg_get_functiondef(f::regprocedure);
    if position(x->>1 in d) = 0 then raise exception 'pattern not found in %: %', f, left(x->>1, 60); end if;
    n := replace(d, x->>1, x->>2);
    execute n;
  end loop;
end $m$;

create or replace function public.hr_access()
 returns jsonb language sql stable security definer set search_path to ''
as $function$
  select case when (select private.can_payroll()) then
    jsonb_build_object('ok', true, 'mgr', (select private.is_manager()),
      'adm', (select private.can_stage('hr_admin')), 'rates', (select private.can_stage('hr_rates')),
      'staff', case when (select private.can_stage('hr_admin')) then (select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'on', s.payroll or s.is_manager, 'mgr', s.is_manager) order by s.name) from public.staff s) end)
  else jsonb_build_object('ok', false) end $function$;

-- قائمة «الموظفون» في صفحة الدخول: بدون حسابات الإدارة (المدير ومطوّر النظام)
create or replace function public.staff_logins()
 returns table(name text, username text) language sql stable security definer set search_path to ''
as $function$
  select s.name, s.username from public.staff s where s.active and not s.is_manager order by s.created_at, s.name
$function$;

-- كل موظف يغيّر كلمة مروره بنفسه
create or replace function public.staff_change_my_password(p_old text, p_new text)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare s public.staff; u auth.users; mn int;
begin
  select * into s from public.staff where id = auth.uid();
  if s.id is null or not s.active then raise exception 'سجّل دخولك أولًا'; end if;
  select * into u from auth.users where id = s.id;
  if u.encrypted_password is null or u.encrypted_password <> extensions.crypt(coalesce(p_old, ''), u.encrypted_password) then
    raise exception 'كلمة المرور الحالية غير صحيحة';
  end if;
  mn := case when s.is_manager and s.username = 'manager' then 4 else 6 end;
  if length(coalesce(p_new, '')) < mn then raise exception 'كلمة المرور الجديدة % أرقام أو أحرف على الأقل', mn; end if;
  if length(p_new) > 64 then raise exception 'كلمة المرور طويلة جدًا'; end if;
  if p_new = p_old then raise exception 'اختر كلمة مرور مختلفة عن الحالية'; end if;
  update auth.users set encrypted_password = extensions.crypt(p_new, extensions.gen_salt('bf')), updated_at = now() where id = s.id;
  perform private.audit('تعديل', 'الموظفون والصلاحيات', 'تغيير كلمة المرور · ' || s.name, '—', 'بواسطة صاحب الحساب');
  return jsonb_build_object('ok', true);
end $function$;
revoke all on function public.staff_change_my_password(text, text) from public, anon;
grant execute on function public.staff_change_my_password(text, text) to authenticated;

-- السياسات
drop policy if exists sset_mgr_write on public.site_settings;
create policy sset_mgr_write on public.site_settings for update to authenticated
  using ((select private.is_manager())
    or (key = 'rec_prices' and (select private.can_stage('set_rec_prices')))
    or (key in ('tafweed', 'policy', 'faq') and (select private.can_stage('set_policy')))
    or (key = 'named_cfg' and ((select private.can_stage('set_named')) or (select private.can_stage('ag_admin'))))
    or (key = 'rent_prices' and (select private.can_stage('set_rent_prices')))
    or (key = 'payroll_cfg' and (select private.can_stage('hr_rates'))))
  with check ((select private.is_manager())
    or (key = 'rec_prices' and (select private.can_stage('set_rec_prices')))
    or (key in ('tafweed', 'policy', 'faq') and (select private.can_stage('set_policy')))
    or (key = 'named_cfg' and ((select private.can_stage('set_named')) or (select private.can_stage('ag_admin'))))
    or (key = 'rent_prices' and (select private.can_stage('set_rent_prices')))
    or (key = 'payroll_cfg' and (select private.can_stage('hr_rates'))));

drop policy if exists sset_mgr_insert on public.site_settings;
create policy sset_mgr_insert on public.site_settings for insert to authenticated
  with check ((select private.is_manager())
    or (key = 'rec_prices' and (select private.can_stage('set_rec_prices')))
    or (key in ('tafweed', 'policy', 'faq') and (select private.can_stage('set_policy')))
    or (key = 'named_cfg' and ((select private.can_stage('set_named')) or (select private.can_stage('ag_admin'))))
    or (key = 'rent_prices' and (select private.can_stage('set_rent_prices')))
    or (key = 'payroll_cfg' and (select private.can_stage('hr_rates'))));

drop policy if exists ag_mgr_insert on public.agents;
create policy ag_mgr_insert on public.agents for insert to authenticated with check ((select private.can_stage('ag_admin')));
drop policy if exists ag_mgr_update on public.agents;
create policy ag_mgr_update on public.agents for update to authenticated using ((select private.can_stage('ag_admin'))) with check ((select private.can_stage('ag_admin')));
drop policy if exists ae_mgr_update on public.agent_entries;
create policy ae_mgr_update on public.agent_entries for update to authenticated using ((select private.can_stage('ag_admin'))) with check ((select private.can_stage('ag_admin')));
drop policy if exists aeh_mgr_select on public.agent_entries_history;
create policy aeh_mgr_select on public.agent_entries_history for select to authenticated using ((select private.can_stage('ag_admin')));

drop policy if exists cvs_del on public.cvs;
create policy cvs_del on public.cvs for delete to authenticated using ((select private.can_stage('cv_delete')));
drop policy if exists cvs_files_del on storage.objects;
create policy cvs_files_del on storage.objects for delete to authenticated using (bucket_id = 'cvs' and (select private.can_stage('cv_delete')));

-- منح «hr_admin» أو «hr_rates» يفتح قسم الرواتب لصاحبها
create or replace function private.can_payroll()
 returns boolean language sql stable security definer set search_path to ''
as $function$ select coalesce((select s.is_manager or s.payroll or s.perms && array['hr_admin','hr_rates']::text[] from public.staff s where s.id = auth.uid()), false) $function$;
