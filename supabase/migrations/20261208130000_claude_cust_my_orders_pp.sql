-- «السير الذاتية» للعميل: يعرض سيرة عاملته فقط (جواز العاملة للمطابقة مع السيرة، لا يُعرض للعميل)
create or replace function public.cust_my_orders(p_token text)
 returns jsonb language plpgsql stable security definer set search_path to ''
as $f$
declare s private.cust_sessions; nm text;
begin
  select * into s from private.cust_sessions where token_hash = extensions.digest(coalesce(p_token, ''), 'sha256') and expires_at > now();
  if s.ph is null then return jsonb_build_object('error', 'session'); end if;
  select name into nm from public.cust_accounts where ph = s.ph;
  return jsonb_build_object('name', nm, 'orders', coalesce((
    select jsonb_agg(jsonb_build_object(
      'ref', o.ref, 'worker', o.worker_name, 'nat', o.nat, 'stage', o.stage, 'stage_name', private.stage_name(o.stage),
      'status', o.status, 'visa', o.visa, 'musaned_no', o.musaned_no, 'ins_name', o.ins_name, 'pp', o.worker_passport, 'religion', o.religion,
      'contract_at', (o.contract_at at time zone 'Asia/Riyadh')::date, 'stamp_date', o.stamp_date,
      'flight_date', o.flight_date, 'flight_city', o.flight_city, 'arrival_date', o.arrival_date,
      'receipt_method', o.receipt_method, 'stage_at', (o.stage_at at time zone 'Asia/Riyadh')::date)
      order by o.created_at desc)
    from public.rec_orders o where o.cust_phone = s.ph and o.status <> 'cancelled'), '[]'::jsonb));
end $f$;
revoke all on function public.cust_my_orders(text) from public;
grant execute on function public.cust_my_orders(text) to anon, authenticated;
