-- البحث برقم هوية العميل في «داخل الضمان» و«خارج الضمان» (طلب المالك 14/12/2026): staff_guarantee يعيد nid مع كل طلب، مثل rec_board.
create or replace function public.staff_guarantee() returns jsonb
language plpgsql stable security definer set search_path to '' as $function$
declare d date := (now() at time zone 'Asia/Riyadh')::date;
begin
  if not private.can_stage('pg_guarantee') then raise exception 'ليس لديك صلاحية «فترة الضمان»'; end if;
  return jsonb_build_object(
    'today', d, 'days', 90,
    'agents', (select coalesce(jsonb_agg(jsonb_build_object('name', a.name, 'country', a.country) order by a.name), '[]') from public.agents a where a.active),
    'rows', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', o.id, 'ref', o.ref, 'cust', coalesce(o.cust_name, ''), 'phone', coalesce(o.cust_phone, ''),
        'nid', coalesce((select c.nid from public.cust_accounts c where c.ph = o.cust_phone or o.cust_phone = any(c.linked_phones) order by (c.ph = o.cust_phone) desc limit 1), ''),
        'worker', coalesce(o.worker_name, ''), 'passport', coalesce(o.worker_passport, ''), 'nat', coalesce(o.nat, ''),
        'agent', coalesce(nullif(btrim(o.agent_name), ''), ''), 'musaned', o.musaned_no,
        'arrival', o.arrival_date, 'end', o.arrival_date + 90, 'left', o.arrival_date + 90 - d, 'inside', d <= o.arrival_date + 90,
        'delivered', o.stage >= 9, 'delivered_at', case when o.stage >= 9 then (o.stage_at at time zone 'Asia/Riyadh')::date end,
        'stage', private.stage_name(o.stage)) order by o.arrival_date, o.ref), '[]')
      from public.rec_orders o where o.status = 'paid' and o.stage >= 7 and o.arrival_date is not null));
end $function$;
revoke all on function public.staff_guarantee() from public, anon;
grant execute on function public.staff_guarantee() to authenticated;
