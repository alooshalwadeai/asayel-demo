-- ربط جوال إضافي بحساب العميل (طلب علي): عميل له عقود على أكثر من جوال يرى كل عاملاته في «طلبي».
-- الربط يدوي من «سجل العملاء» بصلاحية cust_admin، والنظام يقترح فقط (نفس الاسم الكامل تمامًا) ولا يربط بنفسه.

alter table public.cust_accounts
  add column if not exists linked_phones text[] not null default '{}';

-- link · unlink
create or replace function public.staff_cust_link(p_ph text, p_extra text, p_action text default 'link')
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare a public.cust_accounts; x text := regexp_replace(translate(coalesce(p_extra, ''), '٠١٢٣٤٥٦٧٨٩', '0123456789'), '\D', '', 'g');
begin
  if not private.can_stage('cust_admin') then raise exception 'ربط الجوالات للمدير أو لمن يمنحه الصلاحية'; end if;
  if x ~ '^5\d{8}$' then x := '0' || x; elsif x ~ '^9665\d{8}$' then x := '0' || substr(x, 4); end if;
  if x !~ '^05\d{8}$' then raise exception 'رقم الجوال غير صحيح · يبدأ بـ 05 ومكوّن من 10 أرقام'; end if;
  select * into a from public.cust_accounts where ph = p_ph for update;
  if a.ph is null then raise exception 'الحساب غير موجود'; end if;

  if p_action = 'link' then
    if x = a.ph then raise exception 'هذا هو جوال الحساب نفسه'; end if;
    if x = any(a.linked_phones) then raise exception 'هذا الجوال مربوط من قبل'; end if;
    if exists (select 1 from public.cust_accounts c where c.ph = x) then raise exception 'هذا الجوال له حساب عميل مستقل'; end if;
    if exists (select 1 from public.cust_accounts c where x = any(c.linked_phones)) then raise exception 'هذا الجوال مربوط بحساب عميل آخر'; end if;
    if not exists (select 1 from public.rec_orders o where o.cust_phone = x and o.status <> 'cancelled') then raise exception 'لا توجد طلبات استقدام على هذا الجوال'; end if;
    update public.cust_accounts set linked_phones = array_append(linked_phones, x), updated_at = now() where ph = a.ph;
    perform private.audit('ربط جوال', 'سجل العملاء', 'العميل ' || a.name || ' · ' || a.ph || ' · الجوال المربوط ' || x, null, x);
  elsif p_action = 'unlink' then
    if not x = any(a.linked_phones) then raise exception 'هذا الجوال غير مربوط بالحساب'; end if;
    update public.cust_accounts set linked_phones = array_remove(linked_phones, x), updated_at = now() where ph = a.ph;
    perform private.audit('فك ربط جوال', 'سجل العملاء', 'العميل ' || a.name || ' · ' || a.ph || ' · الجوال ' || x, x, null);
  else
    raise exception 'إجراء غير معروف';
  end if;
  return jsonb_build_object('ok', true, 'ph', x);
end $$;
revoke all on function public.staff_cust_link(text, text, text) from public, anon;
grant execute on function public.staff_cust_link(text, text, text) to authenticated;

-- القائمة: الطلبات تُحسب من كل جوالات العميل + الجوالات المربوطة + اقتراحات الربط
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
      'name', a.name, 'ph', a.ph, 'nid', a.nid, 'dob', a.dob,
      'at', (a.created_at at time zone 'Asia/Riyadh')::date,
      'legacy', coalesce(a.profile->>'legacy', '') in ('true', '1'),
      'wa', coalesce(a.profile->>'wa', '') in ('true', '1'),
      'naf', coalesce(a.profile->>'naf', '') in ('true', '1'),
      'locked', a.locked_until is not null and a.locked_until > now(),
      'orders', coalesce(o.n, 0), 'last_stage', o.stage_name, 'last_ref', o.ref,
      'blocked', a.blocked_at is not null,
      'blocked_at', (a.blocked_at at time zone 'Asia/Riyadh')::date,
      'blocked_reason', a.blocked_reason, 'blocked_by', a.blocked_by,
      'deleted', a.deleted_at is not null,
      'deleted_at', (a.deleted_at at time zone 'Asia/Riyadh')::date,
      'deleted_by', a.deleted_by,
      'linked', to_jsonb(a.linked_phones),
      'suggest', coalesce(sg.list, '[]'::jsonb)
    ) order by a.created_at desc, a.name)
    from public.cust_accounts a
    left join lateral (
      select count(*) over () as n, r.ref, private.stage_name(r.stage) as stage_name
      from public.rec_orders r
      where (r.cust_phone = a.ph or r.cust_phone = any(a.linked_phones)) and r.status <> 'cancelled'
      order by r.created_at desc
      limit 1
    ) o on true
    left join lateral (
      select jsonb_agg(jsonb_build_object('ph', q.cust_phone, 'refs', q.refs, 'workers', q.workers) order by q.cust_phone) as list
      from (
        select r.cust_phone, array_agg(r.ref order by r.ref) as refs, array_agg(r.worker_name order by r.ref) as workers
        from public.rec_orders r
        where r.status <> 'cancelled'
          and regexp_replace(trim(r.cust_name), '\s+', ' ', 'g') = regexp_replace(trim(a.name), '\s+', ' ', 'g')
          and r.cust_phone <> a.ph
          and not r.cust_phone = any(a.linked_phones)
          and not exists (select 1 from public.cust_accounts c where c.ph = r.cust_phone or r.cust_phone = any(c.linked_phones))
        group by r.cust_phone
      ) q
    ) sg on true
  ), '[]'::jsonb);
end $$;

-- «طلبي»: طلبات جوال الحساب + الجوالات المربوطة، ومع كل طلب جواله
create or replace function public.cust_my_orders(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
declare s private.cust_sessions; a public.cust_accounts;
begin
  select * into s from private.cust_sessions where token_hash = extensions.digest(coalesce(p_token, ''), 'sha256') and expires_at > now();
  if s.ph is null then return jsonb_build_object('error', 'session'); end if;
  select * into a from public.cust_accounts where ph = s.ph;
  return jsonb_build_object('name', a.name, 'orders', coalesce((
    select jsonb_agg(jsonb_build_object(
      'ref', o.ref, 'worker', o.worker_name, 'nat', o.nat, 'stage', o.stage, 'stage_name', private.stage_name(o.stage),
      'status', o.status, 'visa', o.visa, 'musaned_no', o.musaned_no, 'ins_name', o.ins_name, 'pp', o.worker_passport, 'religion', o.religion,
      'contract_at', (o.contract_at at time zone 'Asia/Riyadh')::date, 'stamp_date', o.stamp_date,
      'flight_date', o.flight_date, 'flight_city', o.flight_city, 'arrival_date', o.arrival_date,
      'receipt_method', o.receipt_method, 'stage_at', (o.stage_at at time zone 'Asia/Riyadh')::date,
      'phone', o.cust_phone)
      order by o.created_at desc)
    from public.rec_orders o
    where (o.cust_phone = s.ph or o.cust_phone = any(coalesce(a.linked_phones, '{}'))) and o.status <> 'cancelled'), '[]'::jsonb));
end $$;
