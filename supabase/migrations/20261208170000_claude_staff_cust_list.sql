-- سجل العملاء للإدارة: قائمة حسابات العملاء الحقيقية (cust_accounts) مع عدد طلبات الاستقدام وآخر مرحلة.
-- للموظفين والمدير فقط (private.is_staff). لا ترجع كلمة المرور أو بيانات الجلسات.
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
      'last_ref', o.ref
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

revoke all on function public.staff_cust_list() from public, anon;
grant execute on function public.staff_cust_list() to authenticated;
