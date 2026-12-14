-- «الخزنة» (طلب المالك 14/12/2026): أمانات العاملات خارج «الحسابات».
-- لكل عاملة (برقم جوازها) مبالغ تدخل كاش أو تحويل، ومبالغ تستلمها فتُخصم من رصيدها.
-- لا تسليم أكبر من الرصيد، ولا حذف لأي حركة: الإلغاء بسبب ويبقى ظاهرًا. الجداول لا تُقرأ ولا تُكتب إلا بالدوال.
-- الصلاحية «safe» يمنحها ويسحبها المدير فقط.

create table if not exists public.safe_workers (
  id uuid primary key default gen_random_uuid(),
  name text not null, passport text not null unique, sponsor text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.safe_moves (
  id bigint generated always as identity primary key,
  op uuid not null unique,
  worker_id uuid not null references public.safe_workers(id) on delete restrict,
  kind text not null check (kind in ('in', 'out')),
  way text not null check (way in ('cash', 'bank')),
  amount numeric(12,2) not null check (amount > 0),
  note text not null,
  by_id uuid, by_name text, created_at timestamptz not null default now(),
  void_at timestamptz, void_by text, void_note text
);
create index if not exists safe_moves_worker on public.safe_moves(worker_id);
alter table public.safe_workers enable row level security;
alter table public.safe_moves enable row level security;
revoke all on public.safe_workers, public.safe_moves from public, anon, authenticated;

-- مفتاح الصلاحية + منحه للمدير فقط (تعديل على الدالتين كما هما في القاعدة)
do $$
declare d text; n text;
begin
  d := pg_get_functiondef('private.perm_keys()'::regprocedure);
  if d !~ '\|safe\)' then
    n := replace(d, ')$''', '|safe)$''');
    if n = d then raise exception 'perm_keys: لم يُعثر على مكان الإضافة'; end if;
    execute n;
  end if;
  select pg_get_functiondef(p.oid) into strict d from pg_proc p where p.prosrc like '%private.perm_keys()%' and p.prosrc like '%array_remove(coalesce(p_perms, ''{}''), ''staff_admin'')%';
  if d not like '%''safe'' = any(o.perms)%' then
    n := replace(d, 'p_perms := array_remove(coalesce(p_perms, ''{}''), ''staff_admin'')',
      '-- صلاحية «الخزنة» يمنحها أو يسحبها المدير فقط' || chr(10) ||
      '    p_perms := array_remove(coalesce(p_perms, ''{}''), ''safe'') || case when ''safe'' = any(o.perms) then array[''safe''] else ''{}''::text[] end;' || chr(10) ||
      '    p_perms := array_remove(coalesce(p_perms, ''{}''), ''staff_admin'')');
    if n = d then raise exception 'صلاحيات الموظفين: لم يُعثر على مكان الإضافة'; end if;
    execute n;
  end if;
end $$;

create or replace function private.safe_guard() returns void language plpgsql stable security definer set search_path to '' as $$
begin if not private.can_stage('safe') then raise exception 'ليس لديك صلاحية «الخزنة»'; end if; end $$;

create or replace function private.safe_pass(p text) returns text language sql immutable set search_path to '' as $$
  select upper(regexp_replace(coalesce(p, ''), '[^A-Za-z0-9]', '', 'g')) $$;

create or replace function private.safe_bal(p_worker uuid, p_way text) returns numeric language sql stable security definer set search_path to '' as $$
  select coalesce(sum(case when m.kind = 'in' then m.amount else -m.amount end), 0)
  from public.safe_moves m where m.worker_id = p_worker and m.way = p_way and m.void_at is null $$;

create or replace function public.staff_safe() returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin
  perform private.safe_guard();
  return jsonb_build_object(
    'today', (now() at time zone 'Asia/Riyadh')::date,
    'workers', (select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'name', w.name, 'passport', w.passport, 'sponsor', w.sponsor,
        'cash', private.safe_bal(w.id, 'cash'), 'bank', private.safe_bal(w.id, 'bank')) order by w.created_at desc), '[]') from public.safe_workers w),
    'moves', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'w', m.worker_id, 'kind', m.kind, 'way', m.way, 'amount', m.amount, 'note', m.note,
        'by', m.by_name, 'at', to_char(m.created_at at time zone 'Asia/Riyadh', 'YYYY/MM/DD HH24:MI'),
        'void', m.void_at is not null, 'void_by', m.void_by, 'void_note', m.void_note) order by m.id), '[]') from public.safe_moves m));
end $$;

-- بيانات العاملة من رقم الجواز: الخزنة ثم الإيواء ثم طلبات الاستقدام
create or replace function public.staff_safe_lookup(p_passport text) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare k text := private.safe_pass(p_passport); r jsonb;
begin
  perform private.safe_guard();
  if length(k) < 5 then return null; end if;
  select jsonb_build_object('src', 'safe', 'name', w.name, 'sponsor', w.sponsor) into r from public.safe_workers w where w.passport = k;
  if r is null then
    select jsonb_build_object('src', 'shelter', 'name', s.record->>'name', 'sponsor',
        case when s.record->>'transferCompleted' = 'true' then coalesce(nullif(s.record->>'newSponsorName', ''), s.record->>'sponsor') else s.record->>'sponsor' end) into r
      from public.shelter_residents s where s.deleted_at is null and private.safe_pass(s.record->>'passport') = k order by s.created_at desc limit 1;
  end if;
  if r is null then
    select jsonb_build_object('src', 'order', 'name', o.worker_name, 'sponsor', o.cust_name) into r
      from public.rec_orders o where private.safe_pass(o.worker_passport) = k order by (o.status = 'paid') desc, o.created_at desc limit 1;
  end if;
  return r;
end $$;

create or replace function public.staff_safe_in(p_op uuid, p_name text, p_passport text, p_sponsor text, p_amount numeric, p_way text, p_note text)
returns uuid language plpgsql security definer set search_path to '' as $$
declare k text := private.safe_pass(p_passport); w public.safe_workers; a numeric := round(p_amount, 2); nt text := left(btrim(coalesce(p_note, '')), 300); m public.safe_moves;
begin
  perform private.safe_guard();
  if p_op is null then raise exception 'حدّث الصفحة وحاول مرة ثانية'; end if;
  select * into m from public.safe_moves where op = p_op; if found then return m.worker_id; end if;
  if k !~ '^[A-Z0-9]{5,15}$' then raise exception 'اكتب رقم الجواز صحيحًا (حروف إنجليزية وأرقام)'; end if;
  if a is null or a <= 0 or a > 1000000 then raise exception 'المبلغ غير صحيح'; end if;
  if p_way is null or p_way not in ('cash', 'bank') then raise exception 'اختر كاش أو تحويل'; end if;
  if nt = '' then raise exception 'اكتب السبب'; end if;
  select * into w from public.safe_workers where passport = k for update;
  if not found then
    if btrim(coalesce(p_name, '')) = '' then raise exception 'اكتب اسم العاملة'; end if;
    if btrim(coalesce(p_sponsor, '')) = '' then raise exception 'اكتب اسم الكفيل'; end if;
    insert into public.safe_workers(name, passport, sponsor) values (left(btrim(p_name), 120), k, left(btrim(p_sponsor), 120))
      on conflict (passport) do update set passport = excluded.passport returning * into w;
  end if;
  insert into public.safe_moves(op, worker_id, kind, way, amount, note, by_id, by_name)
    values (p_op, w.id, 'in', p_way, a, nt, auth.uid(), (select s.name from public.staff s where s.id = auth.uid()));
  perform private.audit('إضافة مبلغ', 'الخزنة', w.name || ' · ' || w.passport || ' · ' || a::text || ' ر.س ' || case p_way when 'cash' then 'كاش' else 'تحويل' end || ' · ' || nt, null, null);
  return w.id;
end $$;

create or replace function public.staff_safe_out(p_op uuid, p_worker uuid, p_amount numeric, p_way text, p_note text)
returns void language plpgsql security definer set search_path to '' as $$
declare w public.safe_workers; a numeric := round(p_amount, 2); b numeric; nt text := left(btrim(coalesce(p_note, '')), 300);
begin
  perform private.safe_guard();
  if p_op is null then raise exception 'حدّث الصفحة وحاول مرة ثانية'; end if;
  if a is null or a <= 0 then raise exception 'المبلغ غير صحيح'; end if;
  if p_way is null or p_way not in ('cash', 'bank') then raise exception 'اختر كاش أو تحويل'; end if;
  if nt = '' then raise exception 'اكتب السبب'; end if;
  select * into w from public.safe_workers where id = p_worker for update;
  if not found then raise exception 'العاملة غير موجودة في الخزنة'; end if;
  perform 1 from public.safe_moves where op = p_op; if found then return; end if;
  b := private.safe_bal(w.id, p_way);
  if a > b then raise exception 'المبلغ أكبر من رصيدها % (%)', case p_way when 'cash' then 'الكاش' else 'التحويل' end, b::text || ' ر.س'; end if;
  insert into public.safe_moves(op, worker_id, kind, way, amount, note, by_id, by_name)
    values (p_op, w.id, 'out', p_way, a, nt, auth.uid(), (select s.name from public.staff s where s.id = auth.uid()));
  perform private.audit('تسليم مبلغ', 'الخزنة', w.name || ' · ' || w.passport || ' · ' || a::text || ' ر.س ' || case p_way when 'cash' then 'كاش' else 'تحويل' end || ' · ' || nt, b::text, (b - a)::text);
end $$;

create or replace function public.staff_safe_void(p_id bigint, p_note text)
returns void language plpgsql security definer set search_path to '' as $$
declare m public.safe_moves; w public.safe_workers; nt text := left(btrim(coalesce(p_note, '')), 300);
begin
  perform private.safe_guard();
  if nt = '' then raise exception 'اكتب سبب الإلغاء'; end if;
  select x.* into w from public.safe_workers x join public.safe_moves y on y.worker_id = x.id where y.id = p_id for update of x;
  if not found then raise exception 'الحركة غير موجودة'; end if;
  select * into m from public.safe_moves where id = p_id;
  if m.void_at is not null then raise exception 'هذه الحركة ملغاة من قبل'; end if;
  if m.kind = 'in' and private.safe_bal(w.id, m.way) < m.amount then raise exception 'لا يمكن إلغاء هذا المبلغ لأن العاملة استلمت منه · ألغِ التسليم أولًا'; end if;
  update public.safe_moves set void_at = now(), void_note = nt, void_by = (select s.name from public.staff s where s.id = auth.uid()) where id = p_id;
  perform private.audit('إلغاء حركة', 'الخزنة', w.name || ' · ' || w.passport || ' · ' || case m.kind when 'in' then 'إضافة ' else 'تسليم ' end || m.amount::text || ' ر.س · السبب: ' || nt, m.amount::text, null);
end $$;

create or replace function public.staff_safe_worker(p_id uuid, p_name text, p_passport text, p_sponsor text)
returns void language plpgsql security definer set search_path to '' as $$
declare k text := private.safe_pass(p_passport); o public.safe_workers; n text := left(btrim(coalesce(p_name, '')), 120); sp text := left(btrim(coalesce(p_sponsor, '')), 120);
begin
  perform private.safe_guard();
  if n = '' or sp = '' then raise exception 'اكتب اسم العاملة واسم الكفيل'; end if;
  if k !~ '^[A-Z0-9]{5,15}$' then raise exception 'اكتب رقم الجواز صحيحًا (حروف إنجليزية وأرقام)'; end if;
  select * into o from public.safe_workers where id = p_id for update;
  if not found then raise exception 'العاملة غير موجودة في الخزنة'; end if;
  if exists (select 1 from public.safe_workers x where x.passport = k and x.id <> p_id) then raise exception 'رقم الجواز مسجّل لعاملة أخرى في الخزنة'; end if;
  update public.safe_workers set name = n, passport = k, sponsor = sp where id = p_id;
  perform private.audit('تعديل بيانات عاملة', 'الخزنة', n || ' · ' || k, o.name || ' · ' || o.passport || ' · ' || o.sponsor, n || ' · ' || k || ' · ' || sp);
end $$;

revoke all on function private.safe_guard(), private.safe_pass(text), private.safe_bal(uuid, text) from public, anon, authenticated;
revoke all on function public.staff_safe(), public.staff_safe_lookup(text), public.staff_safe_in(uuid, text, text, text, numeric, text, text),
  public.staff_safe_out(uuid, uuid, numeric, text, text), public.staff_safe_void(bigint, text), public.staff_safe_worker(uuid, text, text, text) from public, anon;
grant execute on function public.staff_safe(), public.staff_safe_lookup(text), public.staff_safe_in(uuid, text, text, text, numeric, text, text),
  public.staff_safe_out(uuid, uuid, numeric, text, text), public.staff_safe_void(bigint, text), public.staff_safe_worker(uuid, text, text, text) to authenticated;
