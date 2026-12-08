-- صفحة «الحسابات» (طلب علي · الشركة مساهمة) · للمدير فقط.
-- الإيرادات: سعر كل طلب استقدام جديد (غير المنقولة legacy وغير الملغاة) تلقائيًا بتاريخ العقد أو الإنشاء.
-- الطلبات القديمة (legacy) لا تدخل في الحسابات بطلب علي.
-- السندات: قبض (إيراد آخر) · صرف (مصروف) · تحصيل من عميل (حركة نقدية تُنقص المستحق ولا تُحسب إيرادًا مرة ثانية).
-- المساهمون: الاسم والنسبة ورأس المال، ونصيب كل مساهم = صافي ربح الشهر × نسبته.

create table if not exists public.acc_entries (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('in', 'out', 'coll')),
  at date not null default (now() at time zone 'Asia/Riyadh')::date,
  amount numeric(14,2) not null check (amount > 0 and amount < 100000000),
  cat text not null default '' check (char_length(cat) <= 60),
  note text not null default '' check (char_length(note) <= 200),
  order_id uuid references public.rec_orders(id) on delete set null,
  by_name text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists acc_entries_at_idx on public.acc_entries (at);
alter table public.acc_entries enable row level security;
revoke all on public.acc_entries from anon, authenticated;

create table if not exists public.acc_holders (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  pct numeric(7,3) not null check (pct > 0 and pct <= 100),
  capital numeric(16,2) not null default 0 check (capital >= 0),
  created_at timestamptz not null default now()
);
alter table public.acc_holders enable row level security;
revoke all on public.acc_holders from anon, authenticated;

-- قراءة الشهر كاملًا
create or replace function public.staff_accounts(p_month text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
declare
  m date := coalesce(to_date(nullif(p_month, '') || '-01', 'YYYY-MM-DD'), date_trunc('month', now() at time zone 'Asia/Riyadh')::date);
  e date;
  inc_o numeric; inc_x numeric; exp_x numeric; coll numeric;
begin
  if not private.is_manager() then raise exception 'الحسابات للمدير فقط'; end if;
  m := date_trunc('month', m)::date; e := (m + interval '1 month')::date;

  select coalesce(sum(o.total), 0) into inc_o from public.rec_orders o
   where not coalesce(o.legacy, false) and o.status <> 'cancelled' and o.total > 0
     and (coalesce(o.contract_at, o.created_at) at time zone 'Asia/Riyadh')::date >= m
     and (coalesce(o.contract_at, o.created_at) at time zone 'Asia/Riyadh')::date < e;
  select coalesce(sum(amount) filter (where kind = 'in'), 0), coalesce(sum(amount) filter (where kind = 'out'), 0),
         coalesce(sum(amount) filter (where kind = 'coll'), 0)
    into inc_x, exp_x, coll from public.acc_entries where at >= m and at < e;

  return jsonb_build_object(
    'month', to_char(m, 'YYYY-MM'),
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
      select jsonb_agg(jsonb_build_object('id', a.id, 'kind', a.kind, 'at', a.at, 'amount', a.amount, 'cat', a.cat, 'note', a.note,
        'ref', o.ref, 'cust', o.cust_name, 'by', a.by_name) order by a.at desc, a.created_at desc)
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
    'holders', coalesce((select jsonb_agg(jsonb_build_object('id', h.id, 'name', h.name, 'pct', h.pct, 'capital', h.capital) order by h.pct desc, h.name)
      from public.acc_holders h), '[]'::jsonb)
  );
end $$;
revoke all on function public.staff_accounts(text) from public, anon;
grant execute on function public.staff_accounts(text) to authenticated;

-- إضافة سند: قبض · صرف · تحصيل من عميل (يُنقص المستحق على الطلب)
create or replace function public.staff_acc_add(p_kind text, p_at date, p_amount numeric, p_cat text, p_note text, p_order uuid default null)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare o public.rec_orders; who text; nid uuid; d date := coalesce(p_at, (now() at time zone 'Asia/Riyadh')::date);
begin
  if not private.is_manager() then raise exception 'الحسابات للمدير فقط'; end if;
  if p_kind not in ('in', 'out', 'coll') then raise exception 'نوع السند غير معروف'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'اكتب المبلغ'; end if;
  if d > (now() at time zone 'Asia/Riyadh')::date + 1 then raise exception 'لا يمكن تسجيل سند بتاريخ قادم'; end if;
  select s.name into who from public.staff s where s.id = auth.uid();
  if p_kind = 'coll' then
    select * into o from public.rec_orders where id = p_order for update;
    if o.id is null or coalesce(o.legacy, false) then raise exception 'اختر طلبًا جديدًا عليه مبلغ مستحق'; end if;
    if p_amount > coalesce(o.cust_due, 0) then raise exception 'المبلغ أكبر من المستحق على الطلب (%)', o.cust_due; end if;
    update public.rec_orders set cust_due = cust_due - p_amount, cust_due_at = now(), cust_due_by = coalesce(who, '') where id = o.id;
  elsif p_order is not null then
    raise exception 'ربط الطلب لسندات التحصيل فقط';
  end if;
  insert into public.acc_entries (kind, at, amount, cat, note, order_id, by_name)
  values (p_kind, d, round(p_amount, 2), left(coalesce(trim(p_cat), ''), 60), left(coalesce(trim(p_note), ''), 200),
          case when p_kind = 'coll' then o.id end, coalesce(who, ''))
  returning id into nid;
  perform private.audit(case p_kind when 'in' then 'سند قبض' when 'out' then 'سند صرف' else 'تحصيل من عميل' end, 'الحسابات',
    p_amount::text || ' ر.س · ' || coalesce(nullif(trim(p_cat), ''), '-') || coalesce(' · طلب #' || o.ref, '') || coalesce(' · ' || nullif(trim(p_note), ''), ''), null, p_amount::text);
  return jsonb_build_object('ok', true, 'id', nid);
end $$;
revoke all on function public.staff_acc_add(text, date, numeric, text, text, uuid) from public, anon;
grant execute on function public.staff_acc_add(text, date, numeric, text, text, uuid) to authenticated;

-- حذف سند (التحصيل يُرجع المبلغ إلى المستحق)
create or replace function public.staff_acc_del(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare a public.acc_entries;
begin
  if not private.is_manager() then raise exception 'الحسابات للمدير فقط'; end if;
  delete from public.acc_entries where id = p_id returning * into a;
  if a.id is null then raise exception 'السند غير موجود'; end if;
  if a.kind = 'coll' and a.order_id is not null then
    update public.rec_orders set cust_due = coalesce(cust_due, 0) + a.amount, cust_due_at = now() where id = a.order_id;
  end if;
  perform private.audit('حذف سند', 'الحسابات', a.kind || ' · ' || a.amount::text || ' ر.س · ' || a.at::text || ' · ' || a.cat || ' · ' || a.note, a.amount::text, null);
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.staff_acc_del(uuid) from public, anon;
grant execute on function public.staff_acc_del(uuid) to authenticated;

-- المساهمون: إضافة أو تعديل (p_id فارغ = جديد) · مجموع النسب لا يتجاوز 100%
create or replace function public.staff_acc_holder(p_id uuid, p_name text, p_pct numeric, p_capital numeric)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare tot numeric; nid uuid := p_id; nm text := trim(coalesce(p_name, ''));
begin
  if not private.is_manager() then raise exception 'الحسابات للمدير فقط'; end if;
  if char_length(nm) < 2 then raise exception 'اكتب اسم المساهم'; end if;
  if p_pct is null or p_pct <= 0 or p_pct > 100 then raise exception 'النسبة بين 0 و 100'; end if;
  select coalesce(sum(pct), 0) into tot from public.acc_holders where id is distinct from p_id;
  if tot + p_pct > 100 then raise exception 'مجموع نسب المساهمين يتجاوز 100%% · المتبقي %', 100 - tot; end if;
  if p_id is null then
    insert into public.acc_holders (name, pct, capital) values (nm, p_pct, coalesce(p_capital, 0)) returning id into nid;
    perform private.audit('إضافة مساهم', 'الحسابات', nm || ' · ' || p_pct::text || '% · رأس المال ' || coalesce(p_capital, 0)::text, null, nm);
  else
    update public.acc_holders set name = nm, pct = p_pct, capital = coalesce(p_capital, 0) where id = p_id;
    if not found then raise exception 'المساهم غير موجود'; end if;
    perform private.audit('تعديل مساهم', 'الحسابات', nm || ' · ' || p_pct::text || '% · رأس المال ' || coalesce(p_capital, 0)::text, null, nm);
  end if;
  return jsonb_build_object('ok', true, 'id', nid);
end $$;
revoke all on function public.staff_acc_holder(uuid, text, numeric, numeric) from public, anon;
grant execute on function public.staff_acc_holder(uuid, text, numeric, numeric) to authenticated;

create or replace function public.staff_acc_holder_del(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare h public.acc_holders;
begin
  if not private.is_manager() then raise exception 'الحسابات للمدير فقط'; end if;
  delete from public.acc_holders where id = p_id returning * into h;
  if h.id is null then raise exception 'المساهم غير موجود'; end if;
  perform private.audit('حذف مساهم', 'الحسابات', h.name || ' · ' || h.pct::text || '%', h.name, null);
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.staff_acc_holder_del(uuid) from public, anon;
grant execute on function public.staff_acc_holder_del(uuid) to authenticated;
