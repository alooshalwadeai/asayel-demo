-- الحسابات: تصنيفات «نقل كفالة» و«عهدة» و«نثريات» + الفاتورة والرقم الضريبي لكل سند (طلب علي 15/12/2026) · التجريبي أولًا
--  * العهدة أمانة: لا تدخل في الإيرادات ولا في الربح
--  * inv: {sup المورد, vat_no الرقم الضريبي, no رقم الفاتورة, vat مبلغ الضريبة بالريال, path الملف}
--  * نفس رقم الفاتورة لنفس الرقم الضريبي لا تُسجَّل مرتين

alter table public.acc_entries add column if not exists inv jsonb;
create unique index if not exists acc_entries_inv_uq on public.acc_entries ((inv->>'vat_no'), (inv->>'no')) where inv->>'vat_no' <> '' and inv->>'no' <> '';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('accinv', 'accinv', false, 5242880, array['image/jpeg','image/png','image/webp','application/pdf']) on conflict (id) do nothing;

create or replace function private.acc_inv_used(p_path text) returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.acc_entries where inv->>'path' = p_path)
$$;
drop policy if exists accinv_read on storage.objects;
create policy accinv_read on storage.objects for select to authenticated using (bucket_id = 'accinv' and (select private.can_acc()));
drop policy if exists accinv_write on storage.objects;
create policy accinv_write on storage.objects for insert to authenticated with check (bucket_id = 'accinv' and (select private.can_acc()) and name ~ '^[0-9a-f-]{36}\.(jpg|png|webp|pdf)$');
-- حذف الملف بعد حذف السند أو استبدال فاتورته فقط
drop policy if exists accinv_del on storage.objects;
create policy accinv_del on storage.objects for delete to authenticated using (bucket_id = 'accinv' and (select private.can_acc()) and not private.acc_inv_used(name));

create or replace function private.acc_inv_clean(p jsonb, p_sar numeric, p_self uuid) returns jsonb
language plpgsql stable security definer set search_path to '' as $function$
declare s text := left(trim(coalesce(p->>'sup', '')), 100); t text := regexp_replace(coalesce(p->>'vat_no', ''), '\s', '', 'g');
  n text := left(trim(coalesce(p->>'no', '')), 60); f text := coalesce(p->>'path', ''); vt text := trim(coalesce(p->>'vat', '')); v numeric := 0;
begin
  if p is null or jsonb_typeof(p) <> 'object' then return null; end if;
  if vt <> '' then
    if vt !~ '^\d+(\.\d+)?$' then raise exception 'مبلغ الضريبة أرقام فقط'; end if;
    v := round(vt::numeric, 2);
  end if;
  if s = '' and t = '' and n = '' and f = '' and v = 0 then return null; end if;
  if t <> '' and t !~ '^3\d{13}3$' then raise exception 'الرقم الضريبي 15 رقمًا، يبدأ بالرقم 3 وينتهي به'; end if;
  if v > 0 and t = '' then raise exception 'اكتب الرقم الضريبي للمورد لتُحسب الضريبة'; end if;
  if v > round(p_sar * 15 / 115, 2) + 0.05 then raise exception 'مبلغ الضريبة أكبر من 15%% من الفاتورة'; end if;
  if f <> '' and not exists (select 1 from storage.objects o where o.bucket_id = 'accinv' and o.name = f) then raise exception 'ملف الفاتورة لم يُرفع · أرفقه مرة ثانية'; end if;
  if t <> '' and n <> '' and exists (select 1 from public.acc_entries a where a.inv->>'vat_no' = t and a.inv->>'no' = n and a.id is distinct from p_self) then
    raise exception 'هذه الفاتورة مسجّلة من قبل (رقم %)', n;
  end if;
  return jsonb_build_object('sup', s, 'vat_no', t, 'no', n, 'vat', v, 'path', f);
end $function$;

drop function if exists public.staff_acc_add(text, date, numeric, text, text, uuid, text);
create or replace function public.staff_acc_add(p_kind text, p_at date, p_amount numeric, p_cat text, p_note text, p_order uuid default null, p_cur text default 'SAR', p_inv jsonb default null)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare o public.rec_orders; who text; nid uuid; d date := coalesce(p_at, (now() at time zone 'Asia/Riyadh')::date);
  c text := upper(coalesce(nullif(trim(p_cur), ''), 'SAR')); r numeric; sar numeric; iv jsonb;
begin
  if not private.can_acc() then raise exception 'ليس لديك صلاحية «الحسابات»'; end if;
  if p_kind not in ('in', 'out', 'coll') then raise exception 'نوع السند غير معروف'; end if;
  if c not in ('SAR', 'USD') then raise exception 'العملة ريال أو دولار'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'اكتب المبلغ'; end if;
  if d > (now() at time zone 'Asia/Riyadh')::date + 1 then raise exception 'لا يمكن تسجيل سند بتاريخ قادم'; end if;
  r := case when c = 'USD' then private.acc_usd() else 1 end;
  sar := round(p_amount * r, 2);
  if p_kind <> 'coll' then iv := private.acc_inv_clean(p_inv, sar, null); end if;
  select s.name into who from public.staff s where s.id = auth.uid();
  if p_kind = 'coll' then
    if c <> 'SAR' then raise exception 'التحصيل من العميل بالريال'; end if;
    select * into o from public.rec_orders where id = p_order for update;
    if o.id is null or coalesce(o.legacy, false) then raise exception 'اختر طلبًا جديدًا عليه مبلغ مستحق'; end if;
    if p_amount > coalesce(o.cust_due, 0) then raise exception 'المبلغ أكبر من المستحق على الطلب (%)', o.cust_due; end if;
    update public.rec_orders set cust_due = cust_due - p_amount, cust_due_at = now(), cust_due_by = coalesce(who, '') where id = o.id;
  elsif p_order is not null then
    raise exception 'ربط الطلب لسندات التحصيل فقط';
  end if;
  insert into public.acc_entries (kind, at, amount, cat, note, order_id, by_name, cur, orig, fx, inv)
  values (p_kind, d, sar, left(coalesce(trim(p_cat), ''), 60), left(coalesce(trim(p_note), ''), 200),
          case when p_kind = 'coll' then o.id end, coalesce(who, ''), c, round(p_amount, 2), r, iv)
  returning id into nid;
  perform private.audit(case p_kind when 'in' then 'سند قبض' when 'out' then 'سند صرف' else 'تحصيل من عميل' end, 'الحسابات',
    round(p_amount, 2)::text || case when c = 'USD' then ' $ (' || sar::text || ' ر.س)' else ' ر.س' end || ' · ' || coalesce(nullif(trim(p_cat), ''), '-')
    || coalesce(' · طلب #' || o.ref, '') || coalesce(' · ' || nullif(trim(p_note), ''), '') || coalesce(' · فاتورة ' || (iv->>'sup') || ' ' || (iv->>'vat_no') || ' ' || (iv->>'no'), ''), null, sar::text);
  return jsonb_build_object('ok', true, 'id', nid);
end $function$;

-- إضافة فاتورة لسند مسجّل أو تعديلها · p_inv فارغ = حذف الفاتورة من السند
create or replace function public.staff_acc_inv(p_id uuid, p_inv jsonb) returns jsonb language plpgsql security definer set search_path to '' as $function$
declare a public.acc_entries; iv jsonb;
begin
  if not private.can_acc() then raise exception 'ليس لديك صلاحية «الحسابات»'; end if;
  select * into a from public.acc_entries where id = p_id for update;
  if a.id is null then raise exception 'السند غير موجود'; end if;
  if a.kind = 'coll' then raise exception 'الفاتورة لسندات القبض والصرف فقط'; end if;
  iv := private.acc_inv_clean(p_inv, a.amount, p_id);
  update public.acc_entries set inv = iv where id = p_id;
  perform private.audit(case when iv is null then 'حذف فاتورة سند' else 'فاتورة سند' end, 'الحسابات', a.at::text || ' · ' || a.cat || ' · ' || a.amount::text || ' ر.س', a.inv::text, iv::text);
  return jsonb_build_object('ok', true);
end $function$;

create or replace function public.staff_accounts(p_month text default null) returns jsonb
language plpgsql stable security definer set search_path to '' as $function$
declare
  m date := coalesce(to_date(nullif(p_month, '') || '-01', 'YYYY-MM-DD'), date_trunc('month', now() at time zone 'Asia/Riyadh')::date);
  e date; inc_o numeric; inc_x numeric; exp_x numeric; coll numeric; cust numeric; usd numeric := private.acc_usd(); mgr boolean := private.is_manager();
begin
  if not private.can_acc() then raise exception 'ليس لديك صلاحية «الحسابات»'; end if;
  m := date_trunc('month', m)::date; e := (m + interval '1 month')::date;

  select coalesce(sum(o.total), 0) into inc_o from public.rec_orders o
   where not coalesce(o.legacy, false) and o.status <> 'cancelled' and o.total > 0
     and (coalesce(o.contract_at, o.created_at) at time zone 'Asia/Riyadh')::date >= m
     and (coalesce(o.contract_at, o.created_at) at time zone 'Asia/Riyadh')::date < e;
  select coalesce(sum(amount) filter (where kind = 'in' and cat <> 'عهدة'), 0), coalesce(sum(amount) filter (where kind = 'out'), 0),
         coalesce(sum(amount) filter (where kind = 'coll'), 0), coalesce(sum(amount) filter (where kind = 'in' and cat = 'عهدة'), 0)
    into inc_x, exp_x, coll, cust from public.acc_entries where at >= m and at < e;

  return jsonb_build_object(
    'month', to_char(m, 'YYYY-MM'), 'mgr', mgr, 'usd', usd,
    'inc_orders', inc_o, 'inc_other', inc_x, 'expense', exp_x, 'collected', coll, 'custody', cust,
    'net', inc_o + inc_x - exp_x,
    'due', (select coalesce(sum(o.cust_due), 0) from public.rec_orders o where not coalesce(o.legacy, false) and o.status <> 'cancelled'),
    'orders', coalesce((
      select jsonb_agg(jsonb_build_object('id', o.id, 'ref', o.ref, 'cust', o.cust_name, 'worker', o.worker_name, 'nat', o.nat,
        'total', o.total, 'at', (coalesce(o.contract_at, o.created_at) at time zone 'Asia/Riyadh')::date) order by coalesce(o.contract_at, o.created_at) desc)
      from public.rec_orders o
      where not coalesce(o.legacy, false) and o.status <> 'cancelled' and o.total > 0
        and (coalesce(o.contract_at, o.created_at) at time zone 'Asia/Riyadh')::date >= m
        and (coalesce(o.contract_at, o.created_at) at time zone 'Asia/Riyadh')::date < e), '[]'::jsonb),
    'entries', coalesce((
      select jsonb_agg(jsonb_build_object('id', a.id, 'kind', a.kind, 'at', a.at, 'amount', a.amount, 'cur', a.cur, 'orig', coalesce(a.orig, a.amount), 'fx', a.fx,
        'cat', a.cat, 'note', a.note, 'ref', o.ref, 'cust', o.cust_name, 'by', a.by_name, 'inv', a.inv) order by a.at desc, a.created_at desc)
      from public.acc_entries a left join public.rec_orders o on o.id = a.order_id
      where a.at >= m and a.at < e), '[]'::jsonb),
    'months', coalesce((
      select jsonb_agg(jsonb_build_object('m', to_char(g.mm, 'YYYY-MM'),
        'inc', (select coalesce(sum(o.total), 0) from public.rec_orders o
                 where not coalesce(o.legacy, false) and o.status <> 'cancelled' and o.total > 0
                   and date_trunc('month', coalesce(o.contract_at, o.created_at) at time zone 'Asia/Riyadh') = g.mm)
             + (select coalesce(sum(x.amount), 0) from public.acc_entries x where x.kind = 'in' and x.cat <> 'عهدة' and date_trunc('month', x.at) = g.mm),
        'out', (select coalesce(sum(x.amount), 0) from public.acc_entries x where x.kind = 'out' and date_trunc('month', x.at) = g.mm)
      ) order by g.mm)
      from generate_series(date_trunc('month', m) - interval '5 month', date_trunc('month', m), interval '1 month') g(mm)), '[]'::jsonb),
    'dues', coalesce((
      select jsonb_agg(jsonb_build_object('id', o.id, 'ref', o.ref, 'cust', o.cust_name, 'phone', o.cust_phone, 'worker', o.worker_name,
        'total', o.total, 'due', o.cust_due, 'note', o.cust_due_note) order by o.cust_due desc)
      from public.rec_orders o where not coalesce(o.legacy, false) and o.status <> 'cancelled' and o.cust_due > 0), '[]'::jsonb),
    'suppliers', coalesce((select jsonb_agg(jsonb_build_object('vat_no', q.v, 'sup', q.s)) from (
      select distinct on (a.inv->>'vat_no') a.inv->>'vat_no' v, a.inv->>'sup' s from public.acc_entries a
       where a.inv->>'vat_no' <> '' and a.inv->>'sup' <> '' order by a.inv->>'vat_no', a.created_at desc) q), '[]'::jsonb),
    'holders', case when mgr then coalesce((select jsonb_agg(jsonb_build_object('id', h.id, 'name', h.name, 'pct', h.pct, 'capital', h.capital) order by h.pct desc, h.name)
      from public.acc_holders h), '[]'::jsonb) else '[]'::jsonb end,
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'name', i.name, 'cur', i.cur, 'amounts', i.amounts, 'active', i.active) order by i.sort, i.created_at)
      from public.acc_items i), '[]'::jsonb),
    'nats', coalesce((select jsonb_agg(jsonb_build_object('nat', x->>'nat', 'price', (x->>'price')::numeric))
      from jsonb_array_elements((select value from public.site_settings where key = 'rec_prices')->'nats') x where (x->>'price')::numeric > 0), '[]'::jsonb),
    -- مبالغ مساند: كل طلب تم سداده في الشهر · السعر بدون ضريبة وبدون تأمين + رسوم البنود
    'musaned', coalesce((
      select jsonb_agg(jsonb_build_object('id', o.id, 'ref', o.ref, 'cust', o.cust_name, 'phone', o.cust_phone, 'worker', o.worker_name, 'nat', o.nat,
        'legacy', coalesce(o.legacy, false), 'at', (coalesce(o.contract_at, o.created_at) at time zone 'Asia/Riyadh')::date,
        'price', case when coalesce(o.base, 0) > 0 then o.base else private.nat_price(o.nat) end,
        'fees', coalesce((select jsonb_agg(jsonb_build_object('item', i.id, 'amount', coalesce(f.amount, (i.amounts->>o.nat)::numeric, (i.amounts->>'*')::numeric, 0),
            'custom', f.amount is not null) order by i.sort, i.created_at)
          from public.acc_items i left join public.acc_order_fees f on f.item_id = i.id and f.order_id = o.id where i.active), '[]'::jsonb)
      ) order by coalesce(o.contract_at, o.created_at) desc, o.ref desc)
      from public.rec_orders o
      where o.status = 'paid'
        and (coalesce(o.contract_at, o.created_at) at time zone 'Asia/Riyadh')::date >= m
        and (coalesce(o.contract_at, o.created_at) at time zone 'Asia/Riyadh')::date < e), '[]'::jsonb)
  );
end $function$;

revoke all on function public.staff_acc_inv(uuid, jsonb), public.staff_acc_add(text, date, numeric, text, text, uuid, text, jsonb) from public, anon;
grant execute on function public.staff_acc_inv(uuid, jsonb), public.staff_acc_add(text, date, numeric, text, text, uuid, text, jsonb) to authenticated;
