-- البرنامج المحاسبي الشامل في صفحة «الحسابات» (طلب علي 14/12/2026) · يُطبَّق على التجريبي أولًا
--  * صلاحية جديدة «accounts» يمنحها المدير لأي موظف (السندات والبنود ومبالغ مساند)؛ المساهمون للمدير فقط
--  * بنود يضيفها المستخدم (التفويض، الفحص الطبي، ...) بمبلغ لكل جنسية وعملة (ريال / دولار)
--  * سعر الدولار ثابت يُعدَّل من الإعدادات (افتراضي 3.75)
--  * مبالغ مساند: لكل طلب تم سداده = سعر الجنسية بدون ضريبة وبدون تأمين، ومعه رسوم البنود (قابلة للتعديل لكل عاملة)

create or replace function private.perm_keys() returns text language sql immutable set search_path to '' as $$
  select '^(v[1-9]|nm_price|nm_paid|rec_pay|rec_adj|rec_swap|visa_assist|med_swap|ag_entry|taf_edit|rent_ok|rent_workers|payroll|audit|chat_full|chat_arch|shelter|shelter_admin|shelter_view|transfer|marketing|cv_edit|notice_send|pg_customers|pg_reports|pg_insights|pg_chat|pg_guarantee|pg_leaves|stage_back|set_rec_prices|set_policy|set_named|cv_delete|legacy_report|set_rent_prices|ag_admin|staff_admin|hr_admin|hr_rates|reviews_admin|accounts)$'
$$;

create or replace function private.can_acc() returns boolean language sql stable security definer set search_path to '' as $$
  select private.is_manager() or exists (select 1 from public.staff s where s.id = auth.uid() and s.active and 'accounts' = any(s.perms))
$$;

create table if not exists public.acc_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  cur text not null default 'SAR' check (cur in ('SAR', 'USD')),
  amounts jsonb not null default '{}'::jsonb,   -- {"إثيوبيا": 500, "بنغلاديش": 700, "*": 0}
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.acc_items enable row level security;

create table if not exists public.acc_order_fees (
  order_id uuid not null references public.rec_orders(id) on delete cascade,
  item_id uuid not null references public.acc_items(id) on delete cascade,
  amount numeric not null check (amount >= 0),
  by_name text not null default '',
  at timestamptz not null default now(),
  primary key (order_id, item_id)
);
alter table public.acc_order_fees enable row level security;

alter table public.acc_entries add column if not exists cur text not null default 'SAR';
alter table public.acc_entries add column if not exists orig numeric;
alter table public.acc_entries add column if not exists fx numeric not null default 1;

insert into public.site_settings (key, value) values ('acc_settings', '{"usd": 3.75}'::jsonb) on conflict (key) do nothing;

insert into public.acc_items (name, cur, amounts, sort)
select v.n, 'SAR', '{"إثيوبيا": 0, "بنغلاديش": 0}'::jsonb, v.s from (values ('التفويض', 1), ('رسوم الفحص الطبي', 2)) v(n, s)
where not exists (select 1 from public.acc_items);

create or replace function private.acc_usd() returns numeric language sql stable security definer set search_path to '' as $$
  select coalesce(nullif((select value->>'usd' from public.site_settings where key = 'acc_settings'), '')::numeric, 3.75)
$$;

create or replace function private.nat_price(p_nat text) returns numeric language sql stable security definer set search_path to '' as $$
  select coalesce((select (x->>'price')::numeric from jsonb_array_elements((select value from public.site_settings where key = 'rec_prices')->'nats') x
                   where x->>'nat' = p_nat limit 1), 0)
$$;

drop function if exists public.staff_acc_add(text, date, numeric, text, text, uuid);
create or replace function public.staff_acc_add(p_kind text, p_at date, p_amount numeric, p_cat text, p_note text, p_order uuid default null, p_cur text default 'SAR')
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare o public.rec_orders; who text; nid uuid; d date := coalesce(p_at, (now() at time zone 'Asia/Riyadh')::date);
  c text := upper(coalesce(nullif(trim(p_cur), ''), 'SAR')); r numeric; sar numeric;
begin
  if not private.can_acc() then raise exception 'ليس لديك صلاحية «الحسابات»'; end if;
  if p_kind not in ('in', 'out', 'coll') then raise exception 'نوع السند غير معروف'; end if;
  if c not in ('SAR', 'USD') then raise exception 'العملة ريال أو دولار'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'اكتب المبلغ'; end if;
  if d > (now() at time zone 'Asia/Riyadh')::date + 1 then raise exception 'لا يمكن تسجيل سند بتاريخ قادم'; end if;
  r := case when c = 'USD' then private.acc_usd() else 1 end;
  sar := round(p_amount * r, 2);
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
  insert into public.acc_entries (kind, at, amount, cat, note, order_id, by_name, cur, orig, fx)
  values (p_kind, d, sar, left(coalesce(trim(p_cat), ''), 60), left(coalesce(trim(p_note), ''), 200),
          case when p_kind = 'coll' then o.id end, coalesce(who, ''), c, round(p_amount, 2), r)
  returning id into nid;
  perform private.audit(case p_kind when 'in' then 'سند قبض' when 'out' then 'سند صرف' else 'تحصيل من عميل' end, 'الحسابات',
    round(p_amount, 2)::text || case when c = 'USD' then ' $ (' || sar::text || ' ر.س)' else ' ر.س' end || ' · ' || coalesce(nullif(trim(p_cat), ''), '-')
    || coalesce(' · طلب #' || o.ref, '') || coalesce(' · ' || nullif(trim(p_note), ''), ''), null, sar::text);
  return jsonb_build_object('ok', true, 'id', nid);
end $function$;

create or replace function public.staff_acc_del(p_id uuid) returns jsonb language plpgsql security definer set search_path to '' as $function$
declare a public.acc_entries;
begin
  if not private.can_acc() then raise exception 'ليس لديك صلاحية «الحسابات»'; end if;
  delete from public.acc_entries where id = p_id returning * into a;
  if a.id is null then raise exception 'السند غير موجود'; end if;
  if a.kind = 'coll' and a.order_id is not null then
    update public.rec_orders set cust_due = coalesce(cust_due, 0) + a.amount, cust_due_at = now() where id = a.order_id;
  end if;
  perform private.audit('حذف سند', 'الحسابات', a.kind || ' · ' || coalesce(a.orig, a.amount)::text || ' ' || a.cur || ' · ' || a.at::text || ' · ' || a.cat || ' · ' || a.note, a.amount::text, null);
  return jsonb_build_object('ok', true);
end $function$;

-- بند (التفويض، الفحص الطبي، ...) · p_amounts: {"إثيوبيا": 500, "*": 0}
create or replace function public.staff_acc_item(p_id uuid, p_name text, p_cur text, p_amounts jsonb, p_active boolean default true)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare nid uuid; n text := left(trim(coalesce(p_name, '')), 60); c text := upper(coalesce(p_cur, 'SAR')); a jsonb := '{}'::jsonb; k text; v text;
begin
  if not private.can_acc() then raise exception 'ليس لديك صلاحية «الحسابات»'; end if;
  if n = '' then raise exception 'اكتب اسم البند'; end if;
  if c not in ('SAR', 'USD') then raise exception 'العملة ريال أو دولار'; end if;
  for k, v in select * from jsonb_each_text(coalesce(p_amounts, '{}'::jsonb)) loop
    if nullif(trim(v), '') is null then continue; end if;
    if v !~ '^\d+(\.\d+)?$' then raise exception 'المبالغ أرقام فقط'; end if;
    a := a || jsonb_build_object(left(trim(k), 40), round(v::numeric, 2));
  end loop;
  if p_id is null then
    insert into public.acc_items (name, cur, amounts, active, sort) values (n, c, a, coalesce(p_active, true), coalesce((select max(sort) + 1 from public.acc_items), 1)) returning id into nid;
  else
    update public.acc_items set name = n, cur = c, amounts = a, active = coalesce(p_active, true) where id = p_id returning id into nid;
    if nid is null then raise exception 'البند غير موجود'; end if;
  end if;
  perform private.audit(case when p_id is null then 'إضافة بند' else 'تعديل بند' end, 'الحسابات', n || ' · ' || c || ' · ' || a::text, null, null);
  return jsonb_build_object('ok', true, 'id', nid);
end $function$;

create or replace function public.staff_acc_item_del(p_id uuid) returns jsonb language plpgsql security definer set search_path to '' as $function$
declare i public.acc_items;
begin
  if not private.can_acc() then raise exception 'ليس لديك صلاحية «الحسابات»'; end if;
  delete from public.acc_items where id = p_id returning * into i;
  if i.id is null then raise exception 'البند غير موجود'; end if;
  perform private.audit('حذف بند', 'الحسابات', i.name || ' · ' || i.cur || ' · ' || i.amounts::text, null, null);
  return jsonb_build_object('ok', true);
end $function$;

-- مبلغ بند لعاملة معيّنة بدل المبلغ الثابت · p_amount فارغ = الرجوع للمبلغ الثابت
create or replace function public.staff_acc_fee(p_order uuid, p_item uuid, p_amount numeric)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare who text; o public.rec_orders; i public.acc_items;
begin
  if not private.can_acc() then raise exception 'ليس لديك صلاحية «الحسابات»'; end if;
  select * into o from public.rec_orders where id = p_order;
  select * into i from public.acc_items where id = p_item;
  if o.id is null or i.id is null then raise exception 'الطلب أو البند غير موجود'; end if;
  select s.name into who from public.staff s where s.id = auth.uid();
  if p_amount is null then
    delete from public.acc_order_fees where order_id = p_order and item_id = p_item;
  else
    if p_amount < 0 then raise exception 'المبلغ لا يكون سالبًا'; end if;
    insert into public.acc_order_fees (order_id, item_id, amount, by_name) values (p_order, p_item, round(p_amount, 2), coalesce(who, ''))
    on conflict (order_id, item_id) do update set amount = excluded.amount, by_name = excluded.by_name, at = now();
  end if;
  perform private.audit('تعديل رسوم عاملة', 'الحسابات', 'طلب #' || o.ref || ' · ' || i.name || ' · ' || coalesce(p_amount::text || ' ' || i.cur, 'المبلغ الثابت'), null, null);
  return jsonb_build_object('ok', true);
end $function$;

create or replace function public.staff_acc_usd(p_rate numeric) returns jsonb language plpgsql security definer set search_path to '' as $function$
begin
  if not private.can_acc() then raise exception 'ليس لديك صلاحية «الحسابات»'; end if;
  if p_rate is null or p_rate <= 0 or p_rate > 100 then raise exception 'سعر الدولار غير صحيح'; end if;
  insert into public.site_settings (key, value) values ('acc_settings', jsonb_build_object('usd', round(p_rate, 4)))
  on conflict (key) do update set value = coalesce(public.site_settings.value, '{}'::jsonb) || jsonb_build_object('usd', round(p_rate, 4));
  perform private.audit('سعر الدولار', 'الحسابات', round(p_rate, 4)::text || ' ر.س', null, null);
  return jsonb_build_object('ok', true);
end $function$;

create or replace function public.staff_accounts(p_month text default null) returns jsonb
language plpgsql stable security definer set search_path to '' as $function$
declare
  m date := coalesce(to_date(nullif(p_month, '') || '-01', 'YYYY-MM-DD'), date_trunc('month', now() at time zone 'Asia/Riyadh')::date);
  e date; inc_o numeric; inc_x numeric; exp_x numeric; coll numeric; usd numeric := private.acc_usd(); mgr boolean := private.is_manager();
begin
  if not private.can_acc() then raise exception 'ليس لديك صلاحية «الحسابات»'; end if;
  m := date_trunc('month', m)::date; e := (m + interval '1 month')::date;

  select coalesce(sum(o.total), 0) into inc_o from public.rec_orders o
   where not coalesce(o.legacy, false) and o.status <> 'cancelled' and o.total > 0
     and (coalesce(o.contract_at, o.created_at) at time zone 'Asia/Riyadh')::date >= m
     and (coalesce(o.contract_at, o.created_at) at time zone 'Asia/Riyadh')::date < e;
  select coalesce(sum(amount) filter (where kind = 'in'), 0), coalesce(sum(amount) filter (where kind = 'out'), 0),
         coalesce(sum(amount) filter (where kind = 'coll'), 0)
    into inc_x, exp_x, coll from public.acc_entries where at >= m and at < e;

  return jsonb_build_object(
    'month', to_char(m, 'YYYY-MM'), 'mgr', mgr, 'usd', usd,
    'inc_orders', inc_o, 'inc_other', inc_x, 'expense', exp_x, 'collected', coll,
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
        'cat', a.cat, 'note', a.note, 'ref', o.ref, 'cust', o.cust_name, 'by', a.by_name) order by a.at desc, a.created_at desc)
      from public.acc_entries a left join public.rec_orders o on o.id = a.order_id
      where a.at >= m and a.at < e), '[]'::jsonb),
    'months', coalesce((
      select jsonb_agg(jsonb_build_object('m', to_char(g.mm, 'YYYY-MM'),
        'inc', (select coalesce(sum(o.total), 0) from public.rec_orders o
                 where not coalesce(o.legacy, false) and o.status <> 'cancelled' and o.total > 0
                   and date_trunc('month', coalesce(o.contract_at, o.created_at) at time zone 'Asia/Riyadh') = g.mm)
             + (select coalesce(sum(x.amount), 0) from public.acc_entries x where x.kind = 'in' and date_trunc('month', x.at) = g.mm),
        'out', (select coalesce(sum(x.amount), 0) from public.acc_entries x where x.kind = 'out' and date_trunc('month', x.at) = g.mm)
      ) order by g.mm)
      from generate_series(date_trunc('month', m) - interval '5 month', date_trunc('month', m), interval '1 month') g(mm)), '[]'::jsonb),
    'dues', coalesce((
      select jsonb_agg(jsonb_build_object('id', o.id, 'ref', o.ref, 'cust', o.cust_name, 'phone', o.cust_phone, 'worker', o.worker_name,
        'total', o.total, 'due', o.cust_due, 'note', o.cust_due_note) order by o.cust_due desc)
      from public.rec_orders o where not coalesce(o.legacy, false) and o.status <> 'cancelled' and o.cust_due > 0), '[]'::jsonb),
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

revoke all on function public.staff_acc_item(uuid, text, text, jsonb, boolean), public.staff_acc_item_del(uuid), public.staff_acc_fee(uuid, uuid, numeric),
  public.staff_acc_usd(numeric), public.staff_acc_add(text, date, numeric, text, text, uuid, text) from public, anon;
grant execute on function public.staff_acc_item(uuid, text, text, jsonb, boolean), public.staff_acc_item_del(uuid), public.staff_acc_fee(uuid, uuid, numeric),
  public.staff_acc_usd(numeric), public.staff_acc_add(text, date, numeric, text, text, uuid, text) to authenticated;
