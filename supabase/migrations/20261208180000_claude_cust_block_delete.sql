-- حظر وحذف حسابات العملاء من «سجل العملاء» (طلب علي).
-- الحذف «ناعم»: الحساب يبقى في القاعدة مع تاريخ الحذف، ويمكن استرجاعه. لا يُحذف أي طلب استقدام.
-- المحظور أو المحذوف: لا يدخل، ولا يستعيد كلمة المرور، ولا يسجّل من جديد بنفس الجوال أو الهوية، وتُلغى جلساته المفتوحة.

alter table public.cust_accounts
  add column if not exists blocked_at timestamptz,
  add column if not exists blocked_reason text,
  add column if not exists blocked_by text,
  add column if not exists deleted_at timestamptz,
  add column if not exists deleted_by text;

-- إجراء الإدارة: block · unblock · delete · restore
create or replace function public.staff_cust_set(p_ph text, p_action text, p_reason text default null)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare a public.cust_accounts; who text; r text := nullif(left(trim(coalesce(p_reason, '')), 200), '');
begin
  if not private.can_stage('cust_admin') then raise exception 'حظر وحذف العملاء للمدير أو لمن يمنحه الصلاحية'; end if;
  select s.name into who from public.staff s where s.id = auth.uid();
  select * into a from public.cust_accounts where ph = p_ph for update;
  if a.ph is null then raise exception 'الحساب غير موجود'; end if;

  if p_action = 'block' then
    if a.blocked_at is not null then raise exception 'الحساب محظور من قبل'; end if;
    update public.cust_accounts set blocked_at = now(), blocked_reason = r, blocked_by = who, updated_at = now() where ph = a.ph;
    delete from private.cust_sessions where ph = a.ph;
    perform private.audit('حظر', 'سجل العملاء', 'العميل ' || a.name || ' · ' || a.ph || coalesce(' · السبب: ' || r, ''), 'فعّال', 'محظور');
  elsif p_action = 'unblock' then
    if a.blocked_at is null then raise exception 'الحساب غير محظور'; end if;
    update public.cust_accounts set blocked_at = null, blocked_reason = null, blocked_by = null, updated_at = now() where ph = a.ph;
    perform private.audit('رفع الحظر', 'سجل العملاء', 'العميل ' || a.name || ' · ' || a.ph, 'محظور', 'فعّال');
  elsif p_action = 'delete' then
    if a.deleted_at is not null then raise exception 'الحساب محذوف من قبل'; end if;
    update public.cust_accounts set deleted_at = now(), deleted_by = who, updated_at = now() where ph = a.ph;
    delete from private.cust_sessions where ph = a.ph;
    perform private.audit('حذف', 'سجل العملاء', 'العميل ' || a.name || ' · ' || a.ph || coalesce(' · السبب: ' || r, ''), 'موجود', 'محذوف');
  elsif p_action = 'restore' then
    if a.deleted_at is null then raise exception 'الحساب غير محذوف'; end if;
    update public.cust_accounts set deleted_at = null, deleted_by = null, updated_at = now() where ph = a.ph;
    perform private.audit('استرجاع', 'سجل العملاء', 'العميل ' || a.name || ' · ' || a.ph, 'محذوف', 'موجود');
  else
    raise exception 'إجراء غير معروف';
  end if;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.staff_cust_set(text, text, text) from public, anon;
grant execute on function public.staff_cust_set(text, text, text) to authenticated;

-- هل يملك الموظف صلاحية الحظر والحذف؟
create or replace function public.staff_cust_can()
returns boolean
language sql
stable
security definer
set search_path to ''
as $$ select private.can_stage('cust_admin') $$;
revoke all on function public.staff_cust_can() from public, anon;
grant execute on function public.staff_cust_can() to authenticated;

-- القائمة: تضيف حالة الحظر والحذف (نفس الشكل: مصفوفة)
create or replace function public.staff_cust_list()
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
begin
  if not private.is_staff() then raise exception 'للموظفين فقط'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'name', a.name,
      'ph', a.ph,
      'nid', a.nid,
      'dob', a.dob,
      'at', (a.created_at at time zone 'Asia/Riyadh')::date,
      'legacy', coalesce(a.profile->>'legacy', '') in ('true', '1'),
      'wa', coalesce(a.profile->>'wa', '') in ('true', '1'),
      'naf', coalesce(a.profile->>'naf', '') in ('true', '1'),
      'locked', a.locked_until is not null and a.locked_until > now(),
      'orders', coalesce(o.n, 0),
      'last_stage', o.stage_name,
      'last_ref', o.ref,
      'blocked', a.blocked_at is not null,
      'blocked_at', (a.blocked_at at time zone 'Asia/Riyadh')::date,
      'blocked_reason', a.blocked_reason,
      'blocked_by', a.blocked_by,
      'deleted', a.deleted_at is not null,
      'deleted_at', (a.deleted_at at time zone 'Asia/Riyadh')::date,
      'deleted_by', a.deleted_by
    ) order by a.created_at desc, a.name)
    from public.cust_accounts a
    left join lateral (
      select count(*) over () as n, r.ref, private.stage_name(r.stage) as stage_name
      from public.rec_orders r
      where r.cust_phone = a.ph and r.status <> 'cancelled'
      order by r.created_at desc
      limit 1
    ) o on true
  ), '[]'::jsonb);
end $$;

-- الدخول: المحذوف والمحظور لا يدخلان (بعد التحقق من كلمة المرور حتى لا تُكشف حالة الحساب لأي أحد)
create or replace function public.cust_login(p_ph text, p_pw text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare a public.cust_accounts;
begin
  select * into a from public.cust_accounts where ph = p_ph for update;
  if a.ph is null then return jsonb_build_object('error', 'not_found'); end if;
  if a.locked_until is not null and a.locked_until > now() then raise exception 'محاولات كثيرة · حاول بعد ربع ساعة أو استعد كلمة المرور'; end if;
  if a.pw_hash <> extensions.crypt(coalesce(p_pw, ''), a.pw_hash) then
    update public.cust_accounts set fails = fails + 1, locked_until = case when fails + 1 >= 5 then now() + interval '15 minutes' end where ph = a.ph;
    return jsonb_build_object('error', 'bad_password');
  end if;
  if a.deleted_at is not null then raise exception 'هذا الحساب محذوف · تواصل مع المكتب'; end if;
  if a.blocked_at is not null then raise exception 'هذا الحساب موقوف · تواصل مع المكتب'; end if;
  update public.cust_accounts set fails = 0, locked_until = null where ph = a.ph;
  return jsonb_build_object('token', private.cust_new_session(a.ph), 'account', private.cust_view(a));
end $$;

-- استعادة كلمة المرور: ممنوعة للمحذوف والمحظور
create or replace function public.cust_recover(p_ph text, p_nid text, p_dob text, p_pw text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare a public.cust_accounts;
begin
  if not private.cust_pw_ok(p_pw) then raise exception 'كلمة المرور الجديدة 8 أرقام، ولا يتكرر نفس الرقم أكثر من 4 مرات'; end if;
  select * into a from public.cust_accounts where ph = p_ph for update;
  if a.ph is null then raise exception 'هذا الجوال غير مسجّل · سجّل حسابًا جديدًا'; end if;
  if a.deleted_at is not null or a.blocked_at is not null then raise exception 'لا يمكن استعادة كلمة المرور لهذا الحساب · تواصل مع المكتب'; end if;
  if a.locked_until is not null and a.locked_until > now() then raise exception 'محاولات كثيرة · حاول بعد ربع ساعة أو تواصل مع المكتب'; end if;
  if a.nid <> coalesce(p_nid, '') or (a.dob is null and a.profile->>'dob_h' is null)
     or coalesce(p_dob, '') not in (coalesce(a.dob, '-'), coalesce(a.profile->>'dob_h', '-')) then
    update public.cust_accounts set fails = fails + 1, locked_until = case when fails + 1 >= 5 then now() + interval '15 minutes' end where ph = a.ph;
    raise exception '%', case when a.nid like '2%' then 'البيانات غير مطابقة لبيانات الحساب · تأكد من رقم الإقامة وتاريخ انتهائها كما سجّلتها'
                              else 'البيانات غير مطابقة لبيانات الحساب · تأكد من رقم الهوية وتاريخ الميلاد كما سجّلتها' end;
  end if;
  update public.cust_accounts set pw_hash = extensions.crypt(p_pw, extensions.gen_salt('bf')), fails = 0, locked_until = null, updated_at = now() where ph = a.ph;
  delete from private.cust_sessions where ph = a.ph;
  return jsonb_build_object('ok', true);
end $$;

-- التسجيل: رسالة واضحة إذا كان الجوال أو الهوية على حساب محذوف أو محظور
create or replace function public.cust_register(p_name text, p_nid text, p_ph text, p_dob text, p_pw text, p_profile jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare n text := left(trim(coalesce(p_name, '')), 80); a public.cust_accounts;
begin
  if array_length(regexp_split_to_array(n, '\s+'), 1) < 3 then raise exception 'اكتب الاسم الكامل (ثلاثي على الأقل)'; end if;
  if coalesce(p_nid, '') !~ '^[12][0-9]{9}$' then raise exception 'رقم الهوية أو الإقامة 10 أرقام ويبدأ بـ 1 أو 2'; end if;
  if coalesce(p_ph, '') !~ '^05[0-9]{8}$' then raise exception 'رقم الجوال لازم يبدأ بـ 05 ويتكون من 10 أرقام'; end if;
  if not private.cust_pw_ok(p_pw) then raise exception 'كلمة المرور 8 أرقام، ولا يتكرر نفس الرقم أكثر من 4 مرات'; end if;
  if p_dob is not null and p_dob !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then raise exception 'اختر تاريخ الميلاد'; end if;
  if (select count(*) from public.cust_accounts where created_at > now() - interval '1 hour') > 200 then raise exception 'حاول لاحقًا'; end if;
  if exists (select 1 from public.cust_accounts where (ph = p_ph or nid = p_nid) and (deleted_at is not null or blocked_at is not null)) then
    raise exception 'لا يمكن التسجيل بهذه البيانات · تواصل مع المكتب'; end if;
  if exists (select 1 from public.cust_accounts where ph = p_ph) then raise exception 'هذا الجوال مسجّل · سجّل دخولك'; end if;
  if exists (select 1 from public.cust_accounts where nid = p_nid) then raise exception 'رقم الهوية مسجّل بحساب آخر · راجع المكتب'; end if;
  insert into public.cust_accounts(ph, nid, name, dob, pw_hash, profile)
  values (p_ph, p_nid, n, p_dob, extensions.crypt(p_pw, extensions.gen_salt('bf')), coalesce(p_profile, '{}'::jsonb) - 'pw')
  returning * into a;
  return jsonb_build_object('token', private.cust_new_session(a.ph), 'account', private.cust_view(a));
end $$;
