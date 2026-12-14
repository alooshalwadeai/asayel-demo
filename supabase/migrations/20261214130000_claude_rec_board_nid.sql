-- البحث برقم هوية الكفيل في «الحجز والسداد» و«متابعة الاستقدام» (طلب علي 14/12/2026):
-- rec_board يعيد مع كل طلب cust_nid (هوية الكفيل من حساب العميل بجواله الأساسي أو المرتبط).
create or replace function public.rec_board() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_staff() then raise exception 'للموظفين فقط'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(o) || jsonb_build_object('expires', h.expires, 'help_at', h.help_at, 'linked_at', h.linked_at, 'hold', h.id is not null,
      'cust_nid', (select c.nid from public.cust_accounts c where c.ph = o.cust_phone or o.cust_phone = any(c.linked_phones) order by (c.ph = o.cust_phone) desc limit 1)) order by o.created_at desc), '[]')
    from public.rec_orders o left join asayel_booking.holds h on h.id = o.id::text
    where o.status <> 'cancelled' or o.updated_at > now() - interval '60 days');
end $$;
