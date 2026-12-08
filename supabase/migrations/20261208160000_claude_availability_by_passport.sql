-- السير الذاتية «المتاحة»: تُعتبر العاملة محجوزة إذا كان رقم جوازها على طلب استقدام قائم، حتى لو اختلف الاسم
-- (مثال: سيرة باسم «Halima Shemsi Hussein» وجوازها على طلب مستورد باسم «HALIMA»)
create or replace function public.asayel_availability()
 returns jsonb language sql stable security definer set search_path to ''
as $function$
select jsonb_build_object('recruitment',(select coalesce(jsonb_agg(to_jsonb(b)),'[]') from (
  select o.worker, o.nat from asayel_booking.occupied() o
  union
  select c.n, c.co from public.cvs c
  where nullif(upper(regexp_replace(coalesce(c.pp,''),'\s','','g')),'') is not null
    and exists (select 1 from public.rec_orders x left join asayel_booking.holds h on h.id = x.id::text
      where x.status <> 'cancelled'
        and (x.status = 'paid' or h.linked_at is not null or coalesce(h.expires, x.created_at + interval '72 hours') > now())
        and upper(regexp_replace(coalesce(x.worker_passport,''),'\s','','g')) = upper(regexp_replace(c.pp,'\s','','g')))
) b),
'rent',(select coalesce(jsonb_agg(to_jsonb(b) order by b.start_date),'[]') from
(select w.id,w.name,w.nat,r.start_date,r.end_date,r.dur,r.hours from public.rent_bookings r join public.rent_workers w on w.id=r.worker_id where r.status in ('approved','active','new') and r.end_date >=(now() at time zone 'Asia/Riyadh')::date) b))
$function$;
