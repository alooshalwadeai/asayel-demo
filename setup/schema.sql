-- هيكل قاعدة بيانات شركة أصايل المنصورة للاستقدام (بدون بيانات)
-- مستخرج من القاعدة الأساسية يوم 2026-12-13
-- يُشغَّل مرة واحدة على مشروع Supabase جديد فارغ: انسخه كاملًا في SQL Editor واضغط Run.
-- إذا ظهر خطأ لا يُحفظ شيء، فيمكن إعادة التشغيل بعد إصلاحه.

begin;
set local check_function_bodies = off;

-- ═══ المخططات ═══
create schema if not exists asayel_booking;
create schema if not exists private;

-- ═══ الإضافات ═══
create extension if not exists pgcrypto with schema extensions;
create extension if not exists "uuid-ossp" with schema extensions;
create extension if not exists pg_cron;

-- ═══ العدّادات ═══
create sequence if not exists public.agent_entries_history_id_seq as bigint increment 1 minvalue 1 maxvalue 9223372036854775807 start 1;
create sequence if not exists asayel_booking.audit_id_seq as bigint increment 1 minvalue 1 maxvalue 9223372036854775807 start 1;
create sequence if not exists public.audit_log_id_seq as bigint increment 1 minvalue 1 maxvalue 9223372036854775807 start 1;
create sequence if not exists public.messages_id_seq as bigint increment 1 minvalue 1 maxvalue 9223372036854775807 start 1;
create sequence if not exists public.notices_id_seq as bigint increment 1 minvalue 1 maxvalue 9223372036854775807 start 1;
create sequence if not exists public.rec_ref_seq as bigint increment 1 minvalue 1 maxvalue 9223372036854775807 start 5001;
create sequence if not exists public.rent_ref_seq as bigint increment 1 minvalue 1 maxvalue 9223372036854775807 start 1101;
create sequence if not exists public.shelter_residents_slot_seq as integer increment 1 minvalue 1 maxvalue 2147483647 start 1;

-- ═══ الجداول ═══
create table if not exists asayel_booking.audit (
  id bigint generated always as identity not null,
  booking text not null,
  action text not null,
  actor uuid not null,
  employee text not null,
  happened_at timestamp with time zone default now() not null
);
create table if not exists asayel_booking.holds (
  id text not null,
  ref text not null,
  worker text not null,
  nationality text not null,
  customer text not null,
  phone text not null,
  owner_digest bytea not null,
  expires timestamp with time zone default (now() + '72:00:00'::interval) not null,
  visa text,
  added_by text,
  added_at timestamp with time zone,
  help_at timestamp with time zone,
  linked_at timestamp with time zone
);
create table if not exists asayel_booking.medical (
  order_id uuid not null,
  stage text not null,
  passport text,
  changed_at timestamp with time zone default now() not null
);
create table if not exists asayel_booking.medical_permissions (
  employee uuid not null
);
create table if not exists asayel_booking.permissions (
  employee uuid not null
);
create table if not exists asayel_booking.profiles (
  passport text not null,
  worker text not null,
  nat text not null,
  details jsonb not null
);
create table if not exists asayel_booking.rejected (
  order_id uuid not null,
  passport text not null,
  worker text not null,
  nat text not null
);
create table if not exists private.cust_sessions (
  token_hash bytea not null,
  ph text not null,
  created_at timestamp with time zone default now() not null,
  expires_at timestamp with time zone default (now() + '180 days'::interval) not null
);
create table if not exists private.shelter_sync_log (
  at timestamp with time zone default now() not null,
  result jsonb
);
create table if not exists public.acc_entries (
  id uuid default gen_random_uuid() not null,
  kind text not null,
  at date default ((now() AT TIME ZONE 'Asia/Riyadh'::text))::date not null,
  amount numeric(14,2) not null,
  cat text default ''::text not null,
  note text default ''::text not null,
  order_id uuid,
  by_name text default ''::text not null,
  created_at timestamp with time zone default now() not null
);
create table if not exists public.acc_holders (
  id uuid default gen_random_uuid() not null,
  name text not null,
  pct numeric(7,3) not null,
  capital numeric(16,2) default 0 not null,
  created_at timestamp with time zone default now() not null
);
create table if not exists public.agent_entries (
  id uuid default gen_random_uuid() not null,
  agent_id uuid not null,
  kind text not null,
  entry_date date not null,
  amount numeric(12,2) not null,
  worker text,
  nat text,
  passport text,
  visa text,
  req_ref text,
  method text,
  ref_no text,
  sar_amount numeric(12,2),
  receipt_path text,
  note text,
  void boolean default false not null,
  void_reason text,
  voided_by text,
  voided_at timestamp with time zone,
  by_name text,
  updated_by text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  arrival_date date,
  ref_entry uuid,
  cat text,
  pending boolean default false not null,
  src_req uuid,
  stamp_date date,
  destination text,
  cust_name text,
  cust_id text,
  musaned_no text,
  contract_date date,
  contract_by text,
  src_order uuid
);
create table if not exists public.agent_entries_history (
  id bigint generated always as identity not null,
  entry_id uuid not null,
  old_row jsonb not null,
  changed_at timestamp with time zone default now() not null,
  changed_by uuid default auth.uid()
);
create table if not exists public.agents (
  id uuid default gen_random_uuid() not null,
  name text not null,
  country text,
  currency text default 'SAR'::text not null,
  rates jsonb default '{}'::jsonb not null,
  phone text,
  bank text,
  notes text,
  active boolean default true not null,
  by_name text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  block_reason text,
  blocked_at timestamp with time zone,
  blocked_by text,
  male_rates jsonb default '{}'::jsonb not null
);
create table if not exists public.audit_log (
  id bigint generated always as identity not null,
  at timestamp with time zone default now() not null,
  actor text,
  actor_id uuid,
  action text not null,
  section text,
  details text,
  before text,
  after text
);
create table if not exists public.conversations (
  id uuid default gen_random_uuid() not null,
  kind text not null,
  a uuid,
  b uuid,
  created_at timestamp with time zone default now() not null
);
create table if not exists public.cust_accounts (
  ph text not null,
  nid text not null,
  name text not null,
  dob text,
  pw_hash text not null,
  profile jsonb default '{}'::jsonb not null,
  fails integer default 0 not null,
  locked_until timestamp with time zone,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  blocked_at timestamp with time zone,
  blocked_reason text,
  blocked_by text,
  deleted_at timestamp with time zone,
  deleted_by text,
  linked_phones text[] default '{}'::text[] not null
);
create table if not exists public.cust_requests (
  id uuid not null,
  kind text not null,
  data jsonb not null,
  passport_path text,
  status text default 'new'::text not null,
  staff_note text,
  handled_by uuid,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  track jsonb,
  pricing jsonb
);
create table if not exists public.cvs (
  id uuid default gen_random_uuid() not null,
  n text not null,
  co text not null,
  age integer,
  ex integer,
  lg text,
  sk text,
  sal numeric default 0 not null,
  ag text,
  rel text,
  photo text,
  pages jsonb default '[]'::jsonb not null,
  file text,
  file_name text,
  created_by uuid default auth.uid(),
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  pp text
);
create table if not exists public.hr_advances (
  id uuid default gen_random_uuid() not null,
  emp_id uuid not null,
  amount numeric(12,2) not null,
  monthly numeric(12,2) not null,
  adv_date date default CURRENT_DATE not null,
  start_month text not null,
  method text,
  note text,
  by_name text,
  void boolean default false not null,
  void_reason text,
  created_at timestamp with time zone default now() not null
);
create table if not exists public.hr_bonus_events (
  id uuid default gen_random_uuid() not null,
  staff_id uuid,
  emp_id uuid,
  source text not null,
  ref_id uuid not null,
  ref text,
  cust text,
  amount numeric(12,2) not null,
  month text not null,
  void boolean default false not null,
  void_reason text,
  created_at timestamp with time zone default now() not null
);
create table if not exists public.hr_employees (
  id uuid default gen_random_uuid() not null,
  staff_id uuid,
  name text not null,
  job text,
  nat text,
  gosi_cat text default 'non_saudi'::text not null,
  id_no text,
  iban text,
  join_date date,
  basic numeric(12,2) default 0 not null,
  housing numeric(12,2) default 0 not null,
  transport numeric(12,2) default 0 not null,
  other_allow numeric(12,2) default 0 not null,
  active boolean default true not null,
  notes text,
  by_name text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);
create table if not exists public.hr_items (
  id uuid default gen_random_uuid() not null,
  emp_id uuid not null,
  month text not null,
  kind text not null,
  amount numeric(12,2) not null,
  note text,
  by_name text,
  void boolean default false not null,
  void_reason text,
  created_at timestamp with time zone default now() not null
);
create table if not exists public.hr_payroll (
  id uuid default gen_random_uuid() not null,
  month text not null,
  status text default 'approved'::text not null,
  rates jsonb,
  approved_by text,
  approved_at timestamp with time zone default now() not null,
  paid_by text,
  paid_at timestamp with time zone,
  pay_method text,
  created_at timestamp with time zone default now() not null
);
create table if not exists public.hr_payroll_lines (
  payroll_id uuid not null,
  emp_id uuid not null,
  name text,
  job text,
  gosi_cat text,
  basic numeric(12,2) default 0,
  housing numeric(12,2) default 0,
  transport numeric(12,2) default 0,
  other_allow numeric(12,2) default 0,
  incentives numeric(12,2) default 0,
  commissions numeric(12,2) default 0,
  overtime numeric(12,2) default 0,
  absence numeric(12,2) default 0,
  deductions numeric(12,2) default 0,
  advance_ded numeric(12,2) default 0,
  gosi_base numeric(12,2) default 0,
  gosi_emp numeric(12,2) default 0,
  gosi_co numeric(12,2) default 0,
  gross numeric(12,2) default 0,
  net numeric(12,2) default 0
);
create table if not exists public.mandoobs (
  id uuid default gen_random_uuid() not null,
  name text not null,
  phone text not null,
  spec text default ''::text not null,
  city text default ''::text not null,
  note text default ''::text not null,
  stars smallint default 0 not null,
  by_name text default ''::text not null,
  created_at timestamp with time zone default now() not null
);
create table if not exists public.messages (
  id bigint generated always as identity not null,
  conv_id uuid not null,
  sender uuid default auth.uid() not null,
  body text default ''::text not null,
  att_path text,
  att_name text,
  att_type text,
  att_size integer,
  created_at timestamp with time zone default now() not null,
  hidden_at timestamp with time zone
);
create table if not exists public.notice_recipients (
  notice_id bigint not null,
  staff_id uuid not null,
  read_at timestamp with time zone
);
create table if not exists public.notices (
  id bigint default nextval('notices_id_seq'::regclass) not null,
  sender uuid not null,
  sender_name text not null,
  body text not null,
  media jsonb default '[]'::jsonb not null,
  scheduled_at timestamp with time zone,
  created_at timestamp with time zone default now() not null
);
create table if not exists public.reads (
  conv_id uuid not null,
  user_id uuid default auth.uid() not null,
  last_read_at timestamp with time zone default now() not null
);
create table if not exists public.rec_orders (
  id uuid default gen_random_uuid() not null,
  ref integer default nextval('rec_ref_seq'::regclass) not null,
  cust_name text not null,
  cust_phone text not null,
  visa text,
  worker_name text not null,
  nat text not null,
  base numeric(10,2) default 0 not null,
  list_base numeric(10,2) default 0 not null,
  ins_name text,
  ins_price numeric(10,2) default 0 not null,
  vat_rate numeric(5,2) default 15 not null,
  vat_on_ins boolean default false not null,
  discount numeric(10,2) default 0 not null,
  vat numeric(10,2) default 0 not null,
  total numeric(10,2) default 0 not null,
  adj_note text,
  status text default 'new'::text not null,
  handled_by uuid,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  destination text,
  stage smallint default 0 not null,
  contract_at timestamp with time zone,
  stage_at timestamp with time zone,
  stage_by text,
  replaced jsonb default '[]'::jsonb not null,
  worker_passport text,
  flight_date date,
  flight_city text,
  receipt_method text,
  med_fail_at timestamp with time zone,
  med_fail_reason text,
  legacy boolean default false not null,
  musaned_no text,
  stamp_date date,
  arrival_date date,
  agent_name text,
  named boolean default false not null,
  src_req uuid,
  religion text,
  worker_gender text,
  worker_dob date,
  cust_due numeric(12,2) default 0 not null,
  cust_due_note text,
  cust_due_at timestamp with time zone,
  cust_due_by text
);
create table if not exists public.removed_workers (
  worker text not null,
  nat text not null,
  order_id uuid,
  reason text,
  by_name text,
  at timestamp with time zone default now() not null,
  passport text
);
create table if not exists public.rent_bookings (
  id uuid default gen_random_uuid() not null,
  ref integer default nextval('rent_ref_seq'::regclass) not null,
  worker_id uuid,
  worker_name text not null,
  cust_name text not null,
  cust_phone text not null,
  account text,
  dur text not null,
  hours integer,
  start_date date not null,
  end_date date not null,
  district text not null,
  service text,
  extras jsonb default '[]'::jsonb not null,
  base_price numeric(10,2) default 0 not null,
  extras_total numeric(10,2) default 0 not null,
  total numeric(10,2) default 0 not null,
  pay_method text,
  status text default 'new'::text not null,
  paid numeric(10,2) default 0 not null,
  paid_method text,
  paid_at timestamp with time zone,
  staff_note text,
  handled_by uuid,
  source text default 'site'::text not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  cust_nid text
);
create table if not exists public.rent_workers (
  id uuid default gen_random_uuid() not null,
  name text not null,
  nat text default ''::text not null,
  age integer,
  langs text default ''::text not null,
  skills text[] default '{}'::text[] not null,
  rating numeric(2,1) default 4.8 not null,
  status text default 'available'::text not null,
  demo boolean default false not null,
  note text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);
create table if not exists public.reviews (
  id uuid default gen_random_uuid() not null,
  phone text not null,
  name text not null,
  rating smallint not null,
  comment text not null,
  hidden boolean default false not null,
  hidden_by text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);
create table if not exists public.shelter_attachments (
  id uuid default gen_random_uuid() not null,
  resident_slot integer,
  name text not null,
  path text not null,
  content_type text,
  size_bytes integer,
  created_by text,
  created_at timestamp with time zone default now() not null
);
create table if not exists public.shelter_legacy_warranty (
  id integer not null,
  resident_slot integer,
  source_version integer,
  passport_key text,
  office_name text,
  warranty_start date,
  warranty_end date,
  record jsonb,
  created_by_name text,
  saved_at timestamp with time zone
);
create table if not exists public.shelter_residents (
  slot integer default nextval('shelter_residents_slot_seq'::regclass) not null,
  version integer default 1 not null,
  record jsonb not null,
  created_by_name text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  visit_started_at timestamp with time zone default now() not null,
  archived_at timestamp with time zone,
  archive_kind text,
  deleted_at timestamp with time zone,
  floot_slot integer
);
create table if not exists public.site_settings (
  key text not null,
  value jsonb not null,
  updated_at timestamp with time zone default now() not null
);
create table if not exists public.staff (
  id uuid not null,
  name text not null,
  username text not null,
  chat text default 'full'::text not null,
  archive boolean default false not null,
  is_manager boolean default false not null,
  created_at timestamp with time zone default now() not null,
  payroll boolean default false not null,
  perms text[] default '{}'::text[] not null,
  countries text[] default '{}'::text[] not null,
  active boolean default true not null
);
create table if not exists public.tafweed_sheet (
  id uuid default gen_random_uuid() not null,
  req_id uuid,
  visa text,
  sponsor text,
  sponsor_id text,
  phone text,
  worker text,
  passport text,
  musaned_no text,
  office text,
  nat text,
  visa_date date,
  link_date date,
  note text,
  by_name text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  arrival_date date
);

-- ═══ ربط العدّادات بالجداول ═══
alter sequence public.notices_id_seq owned by public.notices.id;
alter sequence public.shelter_residents_slot_seq owned by public.shelter_residents.slot;

-- ═══ الدوال ═══
CREATE OR REPLACE FUNCTION asayel_booking.actor()
 RETURNS TABLE(id uuid, name text, manager boolean, recruiter boolean, allowed boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
  select s.id,s.name::text, u.email='manager@staff.asayel.app',
    (u.email in ('manager@staff.asayel.app','reem@staff.asayel.app') or
     coalesce(to_jsonb(s)->>'role','') in ('recruitment','موظف الاستقدام','موظفة الاستقدام')),
    exists(select 1 from asayel_booking.permissions p where p.employee=s.id)
  from public.staff s join auth.users u on u.id=s.id where s.id=auth.uid()
$function$
;
CREATE OR REPLACE FUNCTION private.agent_entries_audit()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin insert into public.agent_entries_history(entry_id, old_row) values (old.id, to_jsonb(old)); new.updated_at := now(); return new; end $function$
;
CREATE OR REPLACE FUNCTION private.agent_fill_pending()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  update public.agent_entries e set amount = private.agent_rate(new.rates, new.male_rates, e.nat, coalesce(e.cat,'new')), pending = false, updated_by = 'تلقائي', updated_at = now()
  where e.agent_id = new.id and e.pending and not e.void and private.agent_rate(new.rates, new.male_rates, e.nat, coalesce(e.cat,'new')) > 0;
  return new;
end $function$
;
CREATE OR REPLACE FUNCTION private.agent_find(p_name text, p_nat text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v uuid; nm text := trim(p_name);
begin
  if nm is null or nm = '' then return null; end if;
  select id into v from public.agents where name = nm limit 1;
  if v is null then select id into v from public.agents where regexp_replace(name, '\s*\(تجريبي\)$', '') = regexp_replace(nm, '\s*\(تجريبي\)$', '') order by active desc limit 1; end if;
  if v is null then
    insert into public.agents(name, country, currency, rates, notes, active, by_name)
    values (nm, p_nat, 'USD', '{}'::jsonb, 'أُضيف تلقائيًا من طلب معيّن بالاسم · راجع العملة والأسعار', true, 'تلقائي')
    returning id into v;
  end if;
  return v;
end $function$
;
CREATE OR REPLACE FUNCTION private.agent_rate(p_rates jsonb, p_male jsonb, p_nat text, p_cat text)
 RETURNS numeric
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare src jsonb := case when p_cat = 'male' then p_male else p_rates end; k text; n text := replace(replace(replace(coalesce(p_nat,''),'أ','ا'),'إ','ا'),'آ','ا');
begin
  if src is null then return null; end if;
  for k in select jsonb_object_keys(src) loop
    if replace(replace(replace(k,'أ','ا'),'إ','ا'),'آ','ا') = n then
      if jsonb_typeof(src -> k) = 'number' then return nullif((src ->> k)::numeric, 0); end if; return null;
    end if;
  end loop;
  return null;
end $function$
;
CREATE OR REPLACE FUNCTION private.agent_req_cust()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r public.cust_requests;
begin
  if new.src_req is not null then
    select * into r from public.cust_requests where id = new.src_req;
    new.cust_name := coalesce(new.cust_name, r.data->>'name');
    new.cust_id := coalesce(new.cust_id, r.data->>'nid', r.data->>'id_no', r.data->>'idn');
    new.destination := coalesce(new.destination, nullif(r.data->>'dest',''));
    if nullif(r.track->>'no','') is not null then
      new.musaned_no := r.track->>'no';
      new.contract_date := coalesce((r.track->>'at')::timestamptz::date, new.contract_date);
      new.contract_by := coalesce(r.track->>'by', new.contract_by);
      if new.visa = r.track->>'no' then new.visa := null; end if;
    end if;
  end if;
  return new;
end $function$
;
CREATE OR REPLACE FUNCTION public.agent_set_arrival(p_id uuid, p_date date)
 RETURNS agent_entries
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r public.agent_entries;
begin
  if not (select private.is_staff()) then raise exception 'denied'; end if;
  if p_date is not null and p_date > current_date then raise exception 'future'; end if;
  update public.agent_entries set arrival_date = p_date, updated_by = coalesce(updated_by, '') where id = p_id and kind = 'charge' and void = false returning * into r;
  if r.id is null then raise exception 'not_found'; end if;
  return r;
end $function$
;
CREATE OR REPLACE FUNCTION public.agent_set_info(p_id uuid, p_stamp date, p_dest text, p_mno text DEFAULT NULL::text, p_cdate date DEFAULT NULL::date)
 RETURNS agent_entries
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r public.agent_entries; nm text; td date := (now() at time zone 'Asia/Riyadh')::date; o public.agent_entries; mno text := nullif(left(regexp_replace(coalesce(p_mno,''), '\s', '', 'g'),20),'');
begin
  if not private.is_staff() then raise exception 'staff only'; end if;
  if (p_stamp is not null and p_stamp > td) or (p_cdate is not null and p_cdate > td) then raise exception 'future date'; end if;
  select s.name into nm from public.staff s where s.id = auth.uid();
  select * into o from public.agent_entries where id = p_id;
  if (o.musaned_no is distinct from mno or o.contract_date is distinct from p_cdate) and not private.can_stage_nat('v2', o.nat) then raise exception 'no_perm:v2' using hint = 'رقم العقد في مساند يسجّله من لديه صلاحية مرحلة العقد' || coalesce(' لجنسية ' || o.nat, ''); end if;
  if o.stamp_date is distinct from p_stamp and not private.can_stage_nat('v4', o.nat) then raise exception 'no_perm:v4' using hint = 'تاريخ التفييز يسجّله من لديه صلاحية مرحلة التفييز' || coalesce(' لجنسية ' || o.nat, ''); end if;
  update public.agent_entries set stamp_date = p_stamp, destination = nullif(left(trim(coalesce(p_dest,'')),40),''),
    musaned_no = mno, contract_date = p_cdate,
    contract_by = case when mno is null then null when o.musaned_no is distinct from mno or o.contract_by is null then nm else o.contract_by end,
    updated_by = nm, updated_at = now()
  where id = p_id and kind = 'charge' returning * into r;
  if o.musaned_no is distinct from mno then perform private.audit('تعديل', 'تقرير الوكلاء الخارجيين', coalesce(o.worker,'') || ' · رقم العقد في مساند', o.musaned_no, mno); end if;
  if o.stamp_date is distinct from p_stamp then perform private.audit('تعديل', 'تقرير الوكلاء الخارجيين', coalesce(o.worker,'') || ' · تاريخ التفييز', o.stamp_date::text, p_stamp::text); end if;
  return r;
end $function$
;
CREATE OR REPLACE FUNCTION public.asayel_availability()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
;
CREATE OR REPLACE FUNCTION public.asayel_cancel_booking(p_id uuid, p_key uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
declare h asayel_booking.holds;
begin
 select * into h from asayel_booking.holds where id=p_id::text and owner_digest=sha256(uuid_send(p_key)) for update;
 if not found then raise exception 'تعذّر الوصول إلى الحجز'; end if;
 if h.linked_at is not null then raise exception 'اكتمل الربط في مساند. يرجى التواصل مع المكتب.'; end if;
 update public.rec_orders set status='cancelled', updated_at=now(), adj_note=coalesce(adj_note,'ألغاه العميل') where id=p_id and status<>'cancelled';
 return asayel_booking.view_hold(h);
end $function$
;
CREATE OR REPLACE FUNCTION public.asayel_desk(p_view text, p_employee uuid DEFAULT NULL::uuid, p_enable boolean DEFAULT NULL::boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
declare a record;
begin
 select * into a from asayel_booking.actor();
 if p_view='queue' and coalesce(a.manager or a.recruiter or a.allowed,false) then
 return jsonb_build_object('can_save',a.allowed,'can_link',a.recruiter or a.manager,'rows',
 (select coalesce(jsonb_agg(asayel_booking.view_hold(h) order by h.help_at desc nulls last),'[]') from asayel_booking.holds h where h.help_at is not null or (h.visa is not null and (a.manager or a.recruiter))));
 end if;
 if not coalesce(a.manager,false) then raise exception 'ليست لديك صلاحية عرض هذا القسم'; end if;
 if p_view='audit' then return (select coalesce(jsonb_agg(to_jsonb(t) order by t.id desc),'[]') from asayel_booking.audit t); end if;
 if p_view<>'permissions' then raise exception 'إجراء غير معروف'; end if;
 if p_employee is not null and p_enable is not null then
 if p_enable then insert into asayel_booking.permissions values(p_employee) on conflict do nothing;
 else delete from asayel_booking.permissions where employee=p_employee; end if; end if;
 return (select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'name',s.name,'enabled',p.employee is not null) order by s.name),'[]') from public.staff s left join asayel_booking.permissions p on p.employee=s.id);
end $function$
;
CREATE OR REPLACE FUNCTION public.asayel_medical(p_action text, p_id uuid DEFAULT NULL::uuid, p_passport text DEFAULT NULL::text, p_data jsonb DEFAULT NULL::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 s public.staff; o public.rec_orders; m asayel_booking.medical; cv asayel_booking.profiles; item jsonb;
 mgr boolean; delegated boolean; examiner boolean; pp text:=upper(trim(p_passport)); result text;
begin
 select * into strict s from public.staff where id=auth.uid();
 mgr:=coalesce(s.is_manager,false);
 select exists(select 1 from asayel_booking.medical_permissions where employee=s.id) into delegated;
 examiner:=mgr or 'v4'=any(coalesce(s.perms,'{}'));
 if p_action in ('permissions','grant','catalog') then
  if not mgr then raise exception 'يتطلب صلاحية المدير'; end if;
  if p_action='grant' then
   if p_data='true'::jsonb then insert into asayel_booking.medical_permissions values(p_id) on conflict do nothing;
   else delete from asayel_booking.medical_permissions where employee=p_id; end if;
  end if;
  if p_action='catalog' then
   for item in select value from jsonb_array_elements(p_data) loop
    if upper(trim(item->>'pp')) ~ '^[A-Z0-9-]{4,24}$' and length(item->>'n')>0 and length(item->>'co')>0 then
     insert into asayel_booking.profiles values(upper(trim(item->>'pp')),item->>'n',item->>'co',item)
     on conflict(passport) do update set details=excluded.details where profiles.worker=excluded.worker and profiles.nat=excluded.nat;
    end if;
   end loop;
   return 'true';
  end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id',a.id,'name',a.name,'enabled',p.employee is not null) order by a.name),'[]') from public.staff a left join asayel_booking.medical_permissions p on p.employee=a.id);
 end if;
 if not (examiner or delegated or mgr) then raise exception 'ليست لديك صلاحية المتابعة'; end if;
 if p_action='queue' then
  return jsonb_build_object('examine',examiner,'replace',delegated,'rows',(select coalesce(jsonb_agg(to_jsonb(q) order by ref desc),'[]') from
  (select o1.id,o1.ref,o1.worker_name,o1.nat,coalesce(m1.stage,'medical') stage,m1.passport from public.rec_orders o1 left join asayel_booking.holds h on h.id=o1.id::text left join asayel_booking.medical m1 on m1.order_id=o1.id where o1.status<>'cancelled' and (o1.status='paid' or h.linked_at is not null) and (examiner or m1.stage='rejected')) q));
 end if;
 select * into strict o from public.rec_orders where id=p_id and status<>'cancelled' for update;
 if o.status<>'paid' and not exists(select 1 from asayel_booking.holds where id=o.id::text and linked_at is not null) then raise exception 'الحجز لم يصل إلى المتابعة'; end if;
 select * into m from asayel_booking.medical where order_id=p_id;
 if p_action in ('pass','reject') then
  if not examiner or coalesce(m.stage,'medical')<>'medical' then raise exception 'تعذّر تسجيل نتيجة الفحص'; end if;
  if p_action='reject' then
   if coalesce(pp,'') !~ '^[A-Z0-9-]{4,24}$' or (m.passport is not null and m.passport<>pp) or exists(select 1 from asayel_booking.profiles p where p.passport=pp and (p.worker,p.nat)<>(o.worker_name,o.nat)) then raise exception 'راجع رقم جواز العاملة المرفوضة'; end if;
   insert into asayel_booking.rejected values(o.id,pp,o.worker_name,o.nat);
   result:='rejected';
  else result:='visa'; end if;
  insert into asayel_booking.medical(order_id,stage,passport) values(p_id,result,coalesce(m.passport,pp)) on conflict(order_id) do update set stage=excluded.stage,passport=excluded.passport,changed_at=now();
 elsif p_action in ('lookup','replace') then
  perform 1 from asayel_booking.medical_permissions where employee=s.id for share;
  if not found or m.stage is distinct from 'rejected' then raise exception 'الاستبدال متاح للمخوّل بعد رفض الفحص فقط'; end if;
  select * into cv from asayel_booking.profiles where passport=pp;
  if not found then raise exception 'الجواز غير موجود في سجل السير المعتمدة'; end if;
  if cv.details->>'s' is distinct from 'متاحة' then raise exception 'السيرة غير متاحة للاستبدال'; end if;
  if cv.nat<>o.nat then raise exception 'يجب اختيار بديلة من نفس الجنسية'; end if;
  if exists(select 1 from asayel_booking.occupied() b where b.worker=cv.worker and b.nat=cv.nat) then raise exception 'العاملة غير متاحة للاستبدال'; end if;
  if p_action='lookup' then return cv.details; end if;
  update public.rec_orders set worker_name=cv.worker,updated_at=now() where id=p_id;
  update asayel_booking.holds set worker=cv.worker where id=p_id::text;
  update asayel_booking.medical set stage='medical',passport=pp,changed_at=now() where order_id=p_id;
 else raise exception 'إجراء غير معروف'; end if;
 insert into asayel_booking.audit(booking,action,actor,employee) values(p_id::text,case p_action when 'pass' then 'اجتازت الفحص · إلى التفييز' when 'reject' then 'رُفض الفحص · إحالة للمتابعة' else 'استبدال '||o.worker_name||' بـ '||cv.worker end,s.id,s.name);
 return 'true';
end $function$
;
CREATE OR REPLACE FUNCTION public.asayel_my_bookings(p_key uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
select coalesce(jsonb_agg(jsonb_build_object('id',h.id,'ref',h.ref,'worker',h.worker) order by h.expires desc),'[]') from asayel_booking.holds h join public.rec_orders o on o.id::text=h.id where h.owner_digest=sha256(uuid_send(p_key)) and o.status<>'cancelled' and (h.expires>now() or h.visa is not null)
$function$
;
CREATE OR REPLACE FUNCTION public.asayel_reserve(p_key uuid, p_customer text, p_phone text, p_worker text, p_nat text, p_dest text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'pg_temp'
AS $function$
declare h asayel_booking.holds; q record; digest bytea:=sha256(uuid_send(p_key));
begin
 if p_key is null or coalesce(p_phone,'') !~ '^[0-9]{10}$' or coalesce(trim(p_worker),'')='' or coalesce(trim(p_customer),'')='' or coalesce(trim(p_nat),'')='' or coalesce(trim(p_dest),'')='' then raise exception 'بيانات الحجز غير مكتملة'; end if;
 perform pg_advisory_xact_lock(1,hashtext(p_phone));
 perform pg_advisory_xact_lock(2,hashtext(p_worker||'/'||p_nat));
 select b.* into h from asayel_booking.holds b join public.rec_orders o on o.id::text=b.id
 where b.owner_digest=digest and b.phone=p_phone and b.worker=p_worker and b.nationality=p_nat and b.expires>now() and o.status<>'cancelled' order by b.expires desc limit 1;
 if found then return asayel_booking.view_hold(h); end if;
 select * into strict q from public.rec_quote(p_name=>p_customer,p_phone=>p_phone,p_visa=>'',p_worker=>p_worker,p_nat=>p_nat,p_ins=>null,p_dest=>p_dest);
 insert into asayel_booking.holds(id,ref,worker,nationality,customer,phone,owner_digest)
 select o.id::text,o.ref::text,p_worker,p_nat,p_customer,p_phone,digest from public.rec_orders o where o.id=q.id returning * into strict h;
 return asayel_booking.view_hold(h);
end $function$
;
CREATE OR REPLACE FUNCTION public.asayel_resume_legacy(p_ids uuid[], p_phone text, p_key uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
declare o public.rec_orders; h asayel_booking.holds;
begin
  if p_key is null or cardinality(p_ids)>20 or coalesce(p_phone,'') !~ '^05[0-9]{8}$' then return null; end if;
  select * into o from public.rec_orders where id=any(p_ids) and cust_phone=p_phone and status<>'cancelled'
    and created_at>now()-interval '72 hours' order by created_at desc limit 1 for update;
  if not found then return null; end if;
  insert into asayel_booking.holds(id,ref,worker,nationality,customer,phone,owner_digest,expires,visa)
    values(o.id::text,o.ref::text,o.worker_name,o.nat,o.cust_name,o.cust_phone,sha256(uuid_send(p_key)),o.created_at+interval '72 hours',
      case when translate(trim(o.visa),'٠١٢٣٤٥٦٧٨٩','0123456789') ~ '^[0-9]+$' then translate(trim(o.visa),'٠١٢٣٤٥٦٧٨٩','0123456789') end)
    on conflict(id) do nothing;
  select * into h from asayel_booking.holds where id=o.id::text and owner_digest=sha256(uuid_send(p_key));
  if found then return asayel_booking.view_hold(h); end if;
  return null;
end $function$
;
CREATE OR REPLACE FUNCTION public.asayel_swap_worker(p_id uuid, p_worker text, p_nat text, p_reason text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o public.rec_orders; h asayel_booking.holds; pr jsonb; e jsonb; b numeric := null; v numeric; w text := trim(coalesce(p_worker,'')); n text := trim(coalesce(p_nat,''));
begin
  if not private.is_staff() then raise exception 'للموظفين فقط'; end if;
  select * into o from public.rec_orders where id = p_id for update;
  if o.id is null then raise exception 'الطلب غير موجود'; end if;
  if not private.can_stage_nat('rec_swap', o.nat) then raise exception 'no_perm:rec_swap' using hint = 'ليس لديك صلاحية تغيير العاملة المحجوزة' || coalesce(' لجنسية ' || o.nat, ''); end if;
  if w = '' or n = '' then raise exception 'اختر العاملة الجديدة'; end if;
  if o.status = 'cancelled' then raise exception 'الطلب ملغي'; end if;
  select * into h from asayel_booking.holds where id = o.id::text;
  if o.contract_at is not null or o.stage >= 2 or h.linked_at is not null then raise exception 'لا يمكن تغيير العاملة بعد العقد في مساند'; end if;
  if w = o.worker_name and n = o.nat then raise exception 'هذه هي العاملة المحجوزة حاليًا'; end if;
  if n is distinct from o.nat then
    select s.value into pr from public.site_settings s where s.key = 'rec_prices';
    for e in select * from jsonb_array_elements(coalesce(pr->'nats','[]')) loop if (e->>'nat') = n then b := coalesce((e->>'price')::numeric, 0); end if; end loop;
  end if;
  perform set_config('asayel.swap', '1', true);
  if b is null then
    update public.rec_orders set worker_name = w, nat = n, updated_at = now() where id = p_id;
  else
    v := round((b - coalesce(o.discount,0) + case when o.vat_on_ins then coalesce(o.ins_price,0) else 0 end) * coalesce(o.vat_rate,15) / 100, 2);
    update public.rec_orders set worker_name = w, nat = n, base = b, list_base = b, vat = v, total = b - coalesce(o.discount,0) + coalesce(o.ins_price,0) + v, updated_at = now() where id = p_id;
  end if;
  perform set_config('asayel.swap', '', true);
  update asayel_booking.holds set worker = w, nationality = n where id = o.id::text;
  perform private.audit('تغيير العاملة', 'الحجز والسداد', 'طلب #' || o.ref || ' · ' || coalesce(o.cust_name,'') || coalesce(' · السبب: ' || nullif(trim(p_reason),''), ''), o.worker_name || ' · ' || o.nat, w || ' · ' || n);
  select * into o from public.rec_orders where id = p_id;
  return to_jsonb(o);
end $function$
;
CREATE OR REPLACE FUNCTION public.asayel_visa(p_action text, p_id text, p_key uuid DEFAULT NULL::uuid, p_number text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
declare h asayel_booking.holds; a record; owner_ok boolean; number text; staff_write boolean;
begin
 select * into h from asayel_booking.holds where id=p_id for update;
 select * into a from asayel_booking.actor();
 owner_ok:=coalesce(h.owner_digest=sha256(uuid_send(p_key)),false);
 if h.id is null or not (owner_ok or coalesce(a.manager or a.recruiter or (a.allowed and h.help_at is not null),false)) then raise exception 'تعذّر الوصول إلى الحجز'; end if;
 if p_action='read' then return asayel_booking.view_hold(h); end if;
 if exists(select 1 from public.rec_orders o where o.id::text=h.id and o.status='cancelled') then raise exception 'أُلغي الحجز'; end if;
 if p_action='help' and owner_ok then
   if h.visa is null and h.expires>now() then update asayel_booking.holds set help_at=coalesce(help_at,now()) where id=p_id returning * into h;
   elsif h.visa is null then raise exception 'انتهت مهلة الحجز'; end if;
 elsif p_action='save' then
   staff_write:=not owner_ok;
   if staff_write then
     perform 1 from asayel_booking.permissions where employee=a.id for share;
     if not found or h.help_at is null then raise exception 'ليست لديك صلاحية إضافة رقم التأشيرة لهذا الحجز'; end if;
   end if;
   number:=translate(trim(p_number),'٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹','01234567890123456789');
   if coalesce(number,'') !~ '^[0-9]+$' then raise exception 'أدخل رقم التأشيرة بالأرقام'; end if;
   if h.visa is not null then return asayel_booking.view_hold(h)||jsonb_build_object('conflict',h.visa<>number); end if;
   if h.expires<=now() then raise exception 'انتهت مهلة الحجز'; end if;
   update public.rec_orders set visa=number where id=p_id::uuid;
   update asayel_booking.holds set visa=number,added_by=case when staff_write then a.name end,added_at=now() where id=p_id returning * into h;
   if staff_write then insert into asayel_booking.audit(booking,action,actor,employee) values(p_id,'إضافة رقم التأشيرة',a.id,a.name); end if;
 elsif p_action='link' and not owner_ok and coalesce(a.recruiter or a.manager,false) and h.visa is not null then
   if h.linked_at is null then
     update asayel_booking.holds set linked_at=now() where id=p_id returning * into h;
     insert into asayel_booking.audit(booking,action,actor,employee) values(p_id,'اكتمال الربط في مساند',a.id,a.name);
   end if;
 else raise exception 'الإجراء غير مسموح'; end if;
 return asayel_booking.view_hold(h);
end $function$
;
CREATE OR REPLACE FUNCTION private.audit(p_action text, p_section text, p_details text, p_before text, p_after text)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  insert into public.audit_log(actor, actor_id, action, section, details, before, after)
  values ((select s.name from public.staff s where s.id = auth.uid()), auth.uid(), p_action, p_section, p_details, p_before, p_after) $function$
;
CREATE OR REPLACE FUNCTION public.bot_rec_status(p_token text DEFAULT NULL::text, p_nid text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_ph text; v_nid text := translate(btrim(coalesce(p_nid, '')), '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789'); full_info boolean := false; anid text; sh jsonb;
begin
  if coalesce(p_token, '') <> '' then
    select s.ph into v_ph from private.cust_sessions s where s.token_hash = extensions.digest(p_token, 'sha256') and s.expires_at > now();
    full_info := v_ph is not null;
  end if;
  if v_ph is null and v_nid <> '' then
    if v_nid !~ '^[12][0-9]{9}$' then return jsonb_build_object('error', 'nid'); end if;
    select a.ph into v_ph from public.cust_accounts a where a.nid = v_nid;
  end if;
  if v_ph is not null then select a.nid into anid from public.cust_accounts a where a.ph = v_ph limit 1; end if;
  sh := private.sh_bot(v_ph, coalesce(nullif(v_nid, ''), anid));
  if v_ph is null and jsonb_array_length(sh) = 0 then return jsonb_build_object('found', false); end if;
  return jsonb_build_object('found', true, 'shelter', sh, 'orders', coalesce((select jsonb_agg(jsonb_build_object(
      'stage', o.stage, 'status', o.status, 'med_fail', o.med_fail_at is not null,
      'ref', case when full_info then o.ref end, 'worker', case when full_info then o.worker_name end,
      'mno', case when full_info then o.musaned_no end, 'flight', case when full_info then o.flight_date end) order by o.created_at desc)
    from (select * from public.rec_orders x where v_ph is not null and x.cust_phone = v_ph and x.status <> 'cancelled' order by x.created_at desc limit 5) o), '[]'::jsonb));
end $function$
;
CREATE OR REPLACE FUNCTION private.can_payroll()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select coalesce((select s.is_manager or s.payroll or s.perms && array['hr_admin','hr_rates']::text[] from public.staff s where s.id = auth.uid()), false) $function$
;
CREATE OR REPLACE FUNCTION private.can_stage(k text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce((select s.is_manager or 'all' = any(s.perms) or k = any(s.perms) from public.staff s where s.id = auth.uid()), false) $function$
;
CREATE OR REPLACE FUNCTION private.can_stage_nat(k text, nat text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce((select s.is_manager or 'all' = any(s.perms) or (k = any(s.perms) and (cardinality(s.countries) = 0 or coalesce(nat,'') = '' or exists (select 1 from unnest(s.countries) c where private.nat_norm(c) = private.nat_norm(nat))))
    from public.staff s where s.id = auth.uid()), false) $function$
;
CREATE OR REPLACE FUNCTION private.conv_kind(c uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select v.kind from public.conversations v where v.id = c $function$
;
CREATE OR REPLACE FUNCTION private.creq_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ost int; nst int; ref text := coalesce(new.data->>'name','') || ' · ' || upper(left(new.id::text, 6)); k text; nat text := coalesce(new.pricing->>'nat', new.data->>'nat');
begin
  if auth.uid() is null or not exists (select 1 from public.staff s where s.id = auth.uid()) then return new; end if;
  if new.pricing is distinct from old.pricing and new.kind in ('named','tafweed') and (new.pricing - 'confirmed_at') is distinct from (old.pricing - 'confirmed_at') then
    if not private.can_stage_nat('nm_price', nat) then raise exception 'no_perm:nm_price' using hint = 'ليس لديك صلاحية تسعير الطلبات' || coalesce(' لجنسية ' || nat, ''); end if;
    perform private.audit('تسعير', case new.kind when 'tafweed' then 'التفويض' else 'المعاينة باسم' end, ref || coalesce(' · ' || nat, ''), (old.pricing->>'total'), (new.pricing->>'total'));
  end if;
  if new.track is distinct from old.track then
    if old.track is null and new.track is not null then
      if not private.can_stage_nat('nm_paid', nat) then raise exception 'no_perm:nm_paid' using hint = 'ليس لديك صلاحية تسجيل سداد مساند والمكتب' || coalesce(' لجنسية ' || nat, ''); end if;
      perform private.audit('تغيير مرحلة', 'متابعة التفييز', ref || ' · ' || coalesce(nat,'') || ' · المكتب ' || coalesce(new.track->>'ag',''), 'المعاينة باسم', 'سُدّد مساند · ' || coalesce(private.vstep((new.track->>'st')::int), ''));
    else
      ost := nullif(old.track->>'st','')::int; nst := nullif(new.track->>'st','')::int;
      if nst is distinct from ost and nst is not null then
        k := 'v' || nst;
        if not private.can_stage_nat(k, nat) then raise exception 'no_perm:%', k using hint = 'ليس لديك صلاحية مرحلة ' || private.vstep(nst) || coalesce(' لجنسية ' || nat, ''); end if;
        perform private.audit('تغيير مرحلة', 'متابعة التفييز', ref || coalesce(' · ' || nat, ''), private.vstep(ost), private.vstep(nst));
      end if;
      if coalesce(new.track->>'done','0') in ('1','true') and coalesce(old.track->>'done','0') not in ('1','true') then
        if not private.can_stage_nat('v9', nat) then raise exception 'no_perm:v9' using hint = 'ليس لديك صلاحية تسليم العاملة للعميل'; end if;
        perform private.audit('تغيير مرحلة', 'متابعة التفييز', ref || coalesce(' · ' || nat, ''), private.vstep(coalesce(nst, ost)), 'تسليم العاملة للعميل');
      end if;
      if coalesce(new.track->>'no','') is distinct from coalesce(old.track->>'no','') then
        if not private.can_stage_nat('v2', nat) then raise exception 'no_perm:v2' using hint = 'ليس لديك صلاحية مرحلة العقد في مساند'; end if;
        perform private.audit('تعديل', 'متابعة التفييز', ref || ' · رقم العقد في مساند', nullif(old.track->>'no',''), nullif(new.track->>'no',''));
      end if;
    end if;
  end if;
  return new;
end $function$
;
CREATE OR REPLACE FUNCTION private.creq_visa_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if (tg_op = 'INSERT' or (new.data->>'visa') is distinct from (old.data->>'visa')) and coalesce(new.data->>'visa','') <> '' then
    new.data := jsonb_set(new.data, '{visa}', to_jsonb(private.visa_check(new.data->>'visa')));
  end if;
  return new;
end $function$
;
CREATE OR REPLACE FUNCTION public.cust_login(p_ph text, p_pw text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare a public.cust_accounts;
begin
  select * into a from public.cust_accounts where ph = p_ph for update;
  if a.ph is null then return jsonb_build_object('error', 'not_found'); end if;
  if a.locked_until is not null and a.locked_until > now() then raise exception 'محاولات كثيرة · حاول بعد ربع ساعة أو استعد كلمة المرور'; end if;
  if a.pw_hash <> extensions.crypt(coalesce(p_pw, ''), a.pw_hash) then
    update public.cust_accounts set fails = fails + 1, locked_until = case when fails + 1 >= 5 then now() + interval '15 minutes' end where ph = a.ph;
    return jsonb_build_object('error', 'bad_password');
  end if;
  if a.deleted_at is not null then raise exception 'هذا الحساب محذوف · تواصل مع المكتب'; end if;
  if a.blocked_at is not null then raise exception 'هذا الحساب موقوف · تواصل مع المكتب'; end if;
  update public.cust_accounts set fails = 0, locked_until = null where ph = a.ph;
  return jsonb_build_object('token', private.cust_new_session(a.ph), 'account', private.cust_view(a));
end $function$
;
CREATE OR REPLACE FUNCTION public.cust_medical_options(p_id uuid, p_key uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o public.rec_orders;
begin
  if not exists (select 1 from asayel_booking.holds h where h.id = p_id::text and h.owner_digest = sha256(uuid_send(p_key))) then raise exception 'تعذّر الوصول إلى الحجز'; end if;
  select * into o from public.rec_orders where id = p_id;
  if o.id is null or o.med_fail_at is null or o.status <> 'paid' or o.stage not in (2, 3) then return jsonb_build_object('failed', false); end if;
  return jsonb_build_object('failed', true, 'old', o.worker_name, 'nat', o.nat, 'reason', o.med_fail_reason, 'options', private.med_options(o));
end $function$
;
CREATE OR REPLACE FUNCTION public.cust_medical_pick(p_id uuid, p_key uuid, p_cv uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o public.rec_orders; cv public.cvs; pp text;
begin
  if not exists (select 1 from asayel_booking.holds h where h.id = p_id::text and h.owner_digest = sha256(uuid_send(p_key))) then raise exception 'تعذّر الوصول إلى الحجز'; end if;
  select * into o from public.rec_orders where id = p_id for update;
  if o.id is null or o.med_fail_at is null or o.status <> 'paid' or o.stage not in (2, 3) then raise exception 'لا يوجد طلب استبدال على هذا الحجز'; end if;
  if not exists (select 1 from jsonb_array_elements(private.med_options(o)) e where (e->>'id')::uuid = p_cv) then raise exception 'هذه العاملة لم تعد متاحة · اختر غيرها'; end if;
  select * into cv from public.cvs where id = p_cv;
  pp := nullif(upper(trim(coalesce(cv.pp, ''))), '');
  perform pg_advisory_xact_lock(2, hashtext(cv.n || '/' || cv.co));
  if o.worker_passport is not null then insert into asayel_booking.rejected values (o.id, o.worker_passport, o.worker_name, o.nat) on conflict do nothing; end if;
  perform set_config('asayel.medswap', '1', true);
  update public.rec_orders set worker_name = cv.n, worker_passport = pp, med_fail_at = null, updated_at = now(),
    replaced = replaced || jsonb_build_array(jsonb_build_object('from', o.worker_name, 'to', cv.n, 'pp', pp, 'reason', coalesce(o.med_fail_reason, 'لم تجتز الفحص الطبي'), 'by', 'اختيار العميل', 'at', now()))
  where id = p_id;
  perform set_config('asayel.medswap', '', true);
  update asayel_booking.holds set worker = cv.n where id = p_id::text;
  insert into public.audit_log(actor, action, section, details, before, after)
  values ('العميل', 'تغيير العاملة', 'متابعة الاستقدام', 'طلب #' || o.ref || ' · ' || coalesce(o.cust_name, '') || ' · اختار العميل البديلة بعد الفحص الطبي', o.worker_name || ' · ' || o.nat, cv.n || ' · ' || cv.co || coalesce(' · جواز ' || pp, ''));
  return jsonb_build_object('ok', true, 'worker', cv.n);
end $function$
;
CREATE OR REPLACE FUNCTION public.cust_my_orders(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
end $function$
;
CREATE OR REPLACE FUNCTION private.cust_new_session(p_ph text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  delete from private.cust_sessions where ph = p_ph and expires_at < now();
  insert into private.cust_sessions(token_hash, ph) values (extensions.digest(t, 'sha256'), p_ph);
  return t;
end $function$
;
CREATE OR REPLACE FUNCTION private.cust_pw_ok(p text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$ select coalesce(p, '') ~ '^[!-~]{6,64}$' $function$
;
CREATE OR REPLACE FUNCTION public.cust_recover(p_ph text, p_nid text, p_dob text, p_pw text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare a public.cust_accounts;
begin
  if not private.cust_pw_ok(p_pw) then raise exception 'كلمة المرور الجديدة 6 خانات على الأقل: أرقام وأحرف إنجليزية ورموز، بدون مسافات'; end if;
  select * into a from public.cust_accounts where ph = p_ph for update;
  if a.ph is null then raise exception 'هذا الجوال غير مسجّل · سجّل حسابًا جديدًا'; end if;
  if a.deleted_at is not null or a.blocked_at is not null then raise exception 'لا يمكن استعادة كلمة المرور لهذا الحساب · تواصل مع المكتب'; end if;
  if a.locked_until is not null and a.locked_until > now() then raise exception 'محاولات كثيرة · حاول بعد ربع ساعة أو تواصل مع المكتب'; end if;
  if a.nid <> coalesce(p_nid, '') or (a.dob is null and a.profile->>'dob_h' is null)
     or coalesce(p_dob, '') not in (coalesce(a.dob, '-'), coalesce(a.profile->>'dob_h', '-')) then
    update public.cust_accounts set fails = fails + 1, locked_until = case when fails + 1 >= 5 then now() + interval '15 minutes' end where ph = a.ph;
    raise exception '%', case when a.nid like '2%' then 'البيانات غير مطابقة لبيانات الحساب · تأكد من رقم الإقامة وتاريخ انتهائها كما سجّلتها'
                              else 'البيانات غير مطابقة لبيانات الحساب · تأكد من رقم الهوية وتاريخ الميلاد كما سجّلتها' end;
  end if;
  update public.cust_accounts set pw_hash = extensions.crypt(p_pw, extensions.gen_salt('bf')), fails = 0, locked_until = null, updated_at = now() where ph = a.ph;
  delete from private.cust_sessions where ph = a.ph;
  return jsonb_build_object('ok', true);
end $function$
;
CREATE OR REPLACE FUNCTION public.cust_register(p_name text, p_nid text, p_ph text, p_dob text, p_pw text, p_profile jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare n text := left(trim(coalesce(p_name, '')), 80); a public.cust_accounts;
begin
  if array_length(regexp_split_to_array(n, '\s+'), 1) < 3 then raise exception 'اكتب الاسم الكامل (ثلاثي على الأقل)'; end if;
  if coalesce(p_nid, '') !~ '^[12][0-9]{9}$' then raise exception 'رقم الهوية أو الإقامة 10 أرقام ويبدأ بـ 1 أو 2'; end if;
  if coalesce(p_ph, '') !~ '^05[0-9]{8}$' then raise exception 'رقم الجوال لازم يبدأ بـ 05 ويتكون من 10 أرقام'; end if;
  if not private.cust_pw_ok(p_pw) then raise exception 'كلمة المرور 6 خانات على الأقل: أرقام وأحرف إنجليزية ورموز، بدون مسافات'; end if;
  if p_dob is not null and p_dob !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then raise exception 'اختر تاريخ الميلاد'; end if;
  if (select count(*) from public.cust_accounts where created_at > now() - interval '1 hour') > 200 then raise exception 'حاول لاحقًا'; end if;
  if exists (select 1 from public.cust_accounts where (ph = p_ph or nid = p_nid) and (deleted_at is not null or blocked_at is not null)) then
    raise exception 'لا يمكن التسجيل بهذه البيانات · تواصل مع المكتب'; end if;
  if exists (select 1 from public.cust_accounts where ph = p_ph) then raise exception 'هذا الجوال مسجّل · سجّل دخولك'; end if;
  if exists (select 1 from public.cust_accounts where nid = p_nid) then raise exception 'رقم الهوية مسجّل بحساب آخر · راجع المكتب'; end if;
  insert into public.cust_accounts(ph, nid, name, dob, pw_hash, profile)
  values (p_ph, p_nid, n, p_dob, extensions.crypt(p_pw, extensions.gen_salt('bf')), coalesce(p_profile, '{}'::jsonb) - 'pw')
  returning * into a;
  return jsonb_build_object('token', private.cust_new_session(a.ph), 'account', private.cust_view(a));
end $function$
;
CREATE OR REPLACE FUNCTION public.cust_save(p_token text, p_profile jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s private.cust_sessions;
begin
  select * into s from private.cust_sessions where token_hash = extensions.digest(coalesce(p_token, ''), 'sha256') and expires_at > now();
  if s.ph is null then return jsonb_build_object('error', 'session'); end if;
  update public.cust_accounts set profile = coalesce(p_profile, '{}'::jsonb) - 'pw', updated_at = now() where ph = s.ph;
  return jsonb_build_object('ok', true);
end $function$
;
CREATE OR REPLACE FUNCTION private.cust_view(a cust_accounts)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select jsonb_build_object('name', a.name, 'nid', a.nid, 'ph', a.ph, 'dob', a.dob, 'profile', a.profile) $function$
;
CREATE OR REPLACE FUNCTION public.cvs_public()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'n', n, 'co', co, 'age', age, 'ex', ex, 'lg', lg, 'sk', sk, 'sal', sal, 'rel', rel, 'pp', pp, 'photo', photo, 'pages', pages) order by created_at), '[]')
  from public.cvs;
$function$
;
CREATE OR REPLACE FUNCTION asayel_booking.guard_order()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare v text; o record; pp text; mypp text;
begin
 if new.status='cancelled' then return new; end if;
 if tg_op='INSERT' or (old.worker_name,old.nat,old.worker_passport,old.status='cancelled') is distinct from (new.worker_name,new.nat,new.worker_passport,false) then
   mypp := nullif(upper(regexp_replace(coalesce(new.worker_passport,
             (select p.passport from asayel_booking.profiles p where p.worker=new.worker_name and p.nat=new.nat limit 1),''),'\s','','g')),'');
   if mypp is not null then
     perform pg_advisory_xact_lock(2,hashtext('pp/'||mypp));
     if exists(select 1 from public.rec_orders x left join asayel_booking.holds h on h.id=x.id::text
               where x.id<>new.id and x.status<>'cancelled'
                 and (x.status='paid' or h.linked_at is not null or coalesce(h.expires,x.created_at+interval '72 hours')>now())
                 and upper(regexp_replace(coalesce(x.worker_passport,(select p.passport from asayel_booking.profiles p where p.worker=x.worker_name and p.nat=x.nat limit 1),''),'\s','','g'))=mypp)
        or exists(select 1 from asayel_booking.rejected r where upper(regexp_replace(coalesce(r.passport,''),'\s','','g'))=mypp) then
       raise exception 'هذه العاملة غير متاحة للحجز (جواز رقم %)', mypp;
     end if;
   else
     perform pg_advisory_xact_lock(2,hashtext(new.worker_name||'/'||new.nat));
     if exists(select 1 from asayel_booking.occupied() b where b.worker=new.worker_name and b.nat=new.nat) then raise exception 'هذه العاملة غير متاحة للحجز'; end if;
   end if;
 end if;
 v:=translate(trim(new.visa),'٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹','01234567890123456789');
 if coalesce(v,'')<>'' and (tg_op='INSERT' or old.visa is distinct from new.visa or old.status='cancelled') then
  v := private.visa_check(v);
  perform pg_advisory_xact_lock(3,hashtext(v));
  select x.id, x.ref, x.worker_name, x.nat into o from public.rec_orders x left join asayel_booking.holds h on h.id=x.id::text
   where x.id<>new.id and x.status<>'cancelled' and (translate(trim(x.visa),'٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹','01234567890123456789')=v or h.visa=v) limit 1;
  if o.id is not null then
    select coalesce((select m.passport from asayel_booking.medical m where m.order_id=o.id and m.passport is not null),
                    (select p.passport from asayel_booking.profiles p where p.worker=o.worker_name and p.nat=o.nat limit 1)) into pp;
    raise exception 'رقم التأشيرة % محجوز عليه العاملة «%»%، حجز رقم %. لا يمكن حجز عاملة ثانية على نفس التأشيرة. إذا أردت تغيير العاملة قبل قبولها في السداد بمساند، تواصل مع شركة أصايل المنصورة لإجراء التغيير.',
      v, o.worker_name, coalesce(' (' || o.nat || ' · جواز رقم ' || pp || ')', ' (' || o.nat || ')'), o.ref;
  end if;
  new.visa:=v;
 end if;
 return new;
end $function$
;
CREATE OR REPLACE FUNCTION private.hold_linked_sync()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if new.linked_at is not null and old.linked_at is null then
    perform set_config('asayel.stage', '1', true);
    update public.rec_orders set contract_at = coalesce(contract_at, new.linked_at), stage = case when status = 'paid' then greatest(stage, 2) else stage end where id::text = new.id;
    perform set_config('asayel.stage', '', true);
  end if;
  return null;
end $function$
;
CREATE OR REPLACE FUNCTION private.hold_visa_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if (tg_op = 'INSERT' or new.visa is distinct from old.visa) and coalesce(new.visa,'') <> '' then new.visa := private.visa_check(new.visa); end if;
  return new;
end $function$
;
CREATE OR REPLACE FUNCTION public.hr_access()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select case when (select private.can_payroll()) then
    jsonb_build_object('ok', true, 'mgr', (select private.is_manager()),
      'adm', (select private.can_stage('hr_admin')), 'rates', (select private.can_stage('hr_rates')),
      'staff', case when (select private.can_stage('hr_admin')) then (select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'on', s.payroll or s.is_manager, 'mgr', s.is_manager) order by s.name) from public.staff s) end)
  else jsonb_build_object('ok', false) end $function$
;
CREATE OR REPLACE FUNCTION private.hr_be_lock()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if exists (select 1 from public.hr_payroll p where p.month = old.month) then raise exception 'مسير شهر % معتمد', old.month; end if;
  return new;
end $function$
;
CREATE OR REPLACE FUNCTION private.hr_bonus_cancel(p_src text, p_ref_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  update public.hr_bonus_events b set void = true, void_reason = 'أُلغي العقد'
  where b.source = p_src and b.ref_id = p_ref_id and not b.void and not exists (select 1 from public.hr_payroll p where p.month = b.month);
end $function$
;
CREATE OR REPLACE FUNCTION private.hr_bonus_month()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with m as (select to_char(now() at time zone 'Asia/Riyadh', 'YYYY-MM') cur, to_char((now() at time zone 'Asia/Riyadh') + interval '1 month', 'YYYY-MM') nxt)
  select case when exists (select 1 from public.hr_payroll p, m where p.month = m.cur) then (select nxt from m) else (select cur from m) end $function$
;
CREATE OR REPLACE FUNCTION private.hr_bonus_record(p_src text, p_ref_id uuid, p_ref text, p_cust text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_amt numeric; v_emp uuid; v_staff uuid := auth.uid();
begin
  if v_staff is null or not exists (select 1 from public.staff s where s.id = v_staff) then return; end if;
  select coalesce((value->'bonus'->>p_src)::numeric, 0) into v_amt from public.site_settings where key = 'payroll_cfg';
  if coalesce(v_amt, 0) <= 0 then return; end if;
  select e.id into v_emp from public.hr_employees e where e.staff_id = v_staff and e.active order by e.created_at limit 1;
  insert into public.hr_bonus_events(staff_id, emp_id, source, ref_id, ref, cust, amount, month)
  values (v_staff, v_emp, p_src, p_ref_id, p_ref, p_cust, v_amt, private.hr_bonus_month())
  on conflict (source, ref_id) do update set void = false, void_reason = null
    where public.hr_bonus_events.void and not exists (select 1 from public.hr_payroll p where p.month = public.hr_bonus_events.month);
end $function$
;
CREATE OR REPLACE FUNCTION private.hr_bonus_trg()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_src text; v_done boolean; v_ref text; v_cust text;
begin
  if new.status is not distinct from old.status then return new; end if;
  if tg_table_name = 'rent_bookings' then v_src := 'rent'; v_done := new.status = 'approved'; v_ref := new.ref::text; v_cust := new.cust_name;
  elsif tg_table_name = 'rec_orders' then v_src := 'rec'; v_done := new.status = 'paid'; v_ref := new.ref::text; v_cust := new.cust_name;
  else
    if new.kind not in ('named','tafweed') then return new; end if;
    v_src := new.kind; v_done := new.status = 'done'; v_ref := left(new.id::text, 8); v_cust := coalesce(new.data->>'name', new.data->>'sponsor', '');
  end if;
  if v_done then perform private.hr_bonus_record(v_src, new.id, v_ref, v_cust);
  elsif new.status = 'cancelled' then perform private.hr_bonus_cancel(v_src, new.id); end if;
  return new;
end $function$
;
CREATE OR REPLACE FUNCTION public.hr_delete_employee(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_name text;
begin
  if not private.can_stage('hr_admin') then raise exception 'حذف الموظف للمدير فقط'; end if;
  select name into v_name from public.hr_employees where id = p_id;
  if v_name is null then raise exception 'الموظف غير موجود'; end if;
  if exists (select 1 from public.hr_payroll_lines where emp_id = p_id) then
    raise exception 'لا يمكن حذف «%» لأن له رواتب في مسيرات معتمدة. استخدم «إيقاف الموظف» ليختفي من المسيرات القادمة ويبقى سجله.', v_name;
  end if;
  if exists (select 1 from public.hr_advances where emp_id = p_id and not void) then
    raise exception 'لا يمكن حذف «%» لأن عليه سلفة قائمة. ألغِ السلفة أولًا أو استخدم «إيقاف الموظف».', v_name;
  end if;
  update public.hr_bonus_events set emp_id = null where emp_id = p_id;
  delete from public.hr_advances where emp_id = p_id;
  delete from public.hr_items where emp_id = p_id;
  delete from public.hr_employees where id = p_id;
  return jsonb_build_object('ok', true, 'name', v_name);
end $function$
;
CREATE OR REPLACE FUNCTION private.hr_emp_link()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if new.staff_id is not null and new.staff_id is distinct from old.staff_id then
    update public.hr_bonus_events b set emp_id = new.id where b.staff_id = new.staff_id and b.emp_id is null and not exists (select 1 from public.hr_payroll p where p.month = b.month);
  end if; return new;
end $function$
;
CREATE OR REPLACE FUNCTION private.hr_lock()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if exists (select 1 from public.hr_payroll p where p.month = coalesce(new.month, old.month)) then
    raise exception 'مسير شهر % معتمد ولا يمكن تعديل بنوده', coalesce(new.month, old.month);
  end if;
  return new;
end $function$
;
CREATE OR REPLACE FUNCTION public.hr_my(p_month text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare e public.hr_employees; r jsonb;
begin
  select * into e from public.hr_employees where staff_id = auth.uid() order by active desc, created_at limit 1;
  if e.id is null then return jsonb_build_object('ok', false); end if;
  select jsonb_build_object('ok', true,
    'emp', jsonb_build_object('name', e.name, 'job', e.job, 'basic', e.basic, 'housing', e.housing, 'transport', e.transport, 'other_allow', e.other_allow, 'gosi_cat', e.gosi_cat, 'join_date', e.join_date),
    'cfg', (select value from public.site_settings where key = 'payroll_cfg'),
    'events', coalesce((select jsonb_agg(jsonb_build_object('source', b.source, 'ref', b.ref, 'cust', b.cust, 'amount', b.amount, 'void', b.void, 'at', b.created_at) order by b.created_at desc) from public.hr_bonus_events b where b.emp_id = e.id and b.month = p_month), '[]'::jsonb),
    'items', coalesce((select jsonb_agg(jsonb_build_object('kind', i.kind, 'amount', i.amount, 'note', i.note) order by i.created_at) from public.hr_items i where i.emp_id = e.id and i.month = p_month and not i.void), '[]'::jsonb),
    'adv', coalesce((select sum(a.monthly) from public.hr_advances a where a.emp_id = e.id and not a.void and a.start_month <= p_month), 0),
    'adv_rem', greatest(0, coalesce((select sum(a.amount) from public.hr_advances a where a.emp_id = e.id and not a.void), 0) - coalesce((select sum(l.advance_ded) from public.hr_payroll_lines l where l.emp_id = e.id), 0)),
    'line', (select to_jsonb(l) - 'payroll_id' - 'emp_id' from public.hr_payroll_lines l join public.hr_payroll p on p.id = l.payroll_id where l.emp_id = e.id and p.month = p_month),
    'status', (select p.status from public.hr_payroll p where p.month = p_month),
    'months', coalesce((select jsonb_agg(jsonb_build_object('month', p.month, 'net', l.net, 'status', p.status) order by p.month desc) from public.hr_payroll_lines l join public.hr_payroll p on p.id = l.payroll_id where l.emp_id = e.id), '[]'::jsonb)
  ) into r;
  return r;
end $function$
;
CREATE OR REPLACE FUNCTION private.hr_name_to_staff()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare nm text := left(trim(new.name), 60);
begin
  if new.staff_id is null or new.name is not distinct from old.name then return new; end if;
  if exists (select 1 from public.staff s where s.name = nm and s.id <> new.staff_id) then
    raise exception 'الاسم «%» مستخدم لموظف آخر في البرنامج · اختر اسمًا مختلفًا', nm;
  end if;
  update public.staff set name = nm where id = new.staff_id and name is distinct from nm;
  return new;
end $function$
;
CREATE OR REPLACE FUNCTION public.hr_set_access(p_id uuid, p_on boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not private.can_stage('hr_admin') then raise exception 'للمدير فقط'; end if;
  update public.staff set payroll = p_on where id = p_id;
end $function$
;
CREATE OR REPLACE FUNCTION private.hr_touch()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$ begin new.updated_at = now(); return new; end $function$
;
CREATE OR REPLACE FUNCTION private.is_manager()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select coalesce((select s.is_manager from public.staff s where s.id = auth.uid()), false) $function$
;
CREATE OR REPLACE FUNCTION private.is_member(c uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select exists(select 1 from public.conversations v where v.id = c and (
     (v.kind='team' and private.my_chat() in ('full','view'))
  or (v.kind='dm' and auth.uid() in (v.a, v.b) and private.my_chat() <> 'none'))) $function$
;
CREATE OR REPLACE FUNCTION private.is_staff()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select exists(select 1 from public.staff s where s.id = auth.uid()) $function$
;
CREATE OR REPLACE FUNCTION private.med_options(o rec_orders)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with old as (select x.rel from public.cvs x where (o.worker_passport is not null and upper(x.pp) = upper(o.worker_passport)) or (x.n = o.worker_name and x.co = o.nat) order by x.created_at desc limit 1)
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'n', c.n, 'co', c.co, 'age', c.age, 'ex', c.ex, 'rel', c.rel, 'sal', c.sal, 'lg', c.lg, 'sk', c.sk, 'pp', c.pp, 'photo', c.photo) order by c.created_at desc), '[]')
  from public.cvs c
  where c.co = o.nat
    and ((select rel from old) is null or c.rel is not distinct from (select rel from old))
    and not (c.n = o.worker_name and c.co = o.nat)
    and not exists (select 1 from asayel_booking.occupied() b where b.worker = c.n and b.nat = c.co)
    and not exists (select 1 from public.removed_workers r where (r.worker = c.n and r.nat = c.co) or (c.pp is not null and r.passport = upper(c.pp)))
    and not exists (select 1 from public.rec_orders x where x.status <> 'cancelled' and ((x.worker_name = c.n and x.nat = c.co) or (c.pp is not null and upper(x.worker_passport) = upper(c.pp))))
$function$
;
CREATE OR REPLACE FUNCTION public.my_access()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object('perms', case when s.is_manager then array['all'] else s.perms end, 'countries', case when s.is_manager then '{}'::text[] else s.countries end) from public.staff s where s.id = auth.uid() $function$
;
CREATE OR REPLACE FUNCTION private.my_archive()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select coalesce((select s.archive from public.staff s where s.id = auth.uid()), false) $function$
;
CREATE OR REPLACE FUNCTION private.my_chat()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select coalesce((select s.chat from public.staff s where s.id = auth.uid()), 'none') $function$
;
CREATE OR REPLACE FUNCTION public.my_perms()
 RETURNS text[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select case when s.is_manager then array['all'] else s.perms end from public.staff s where s.id = auth.uid() $function$
;
CREATE OR REPLACE FUNCTION public.named_confirm(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare p jsonb;
begin
  select pricing into p from public.cust_requests where id = p_id and kind in ('named','tafweed') and status <> 'cancelled' for update;
  if p is null or coalesce(p->>'ready','') <> 'true' then raise exception 'not_priced'; end if;
  if p->>'confirmed_at' is null then
    p := p || jsonb_build_object('confirmed_at', to_jsonb(now()));
    update public.cust_requests set pricing = p, updated_at = now() where id = p_id;
  end if;
  return p - 'by';
end $function$
;
CREATE OR REPLACE FUNCTION public.named_status(p_ids uuid[], p_account text)
 RETURNS TABLE(id uuid, kind text, worker text, nat text, gender text, job text, status text, pricing jsonb, created_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select r.id, r.kind, r.data->>'wname', r.data->>'nat', r.data->>'gender', r.data->>'job', r.status,
         case when r.pricing is null then null else r.pricing - 'by' end, r.created_at
  from public.cust_requests r
  where r.kind in ('named','tafweed') and r.id = any(p_ids)
    and coalesce(p_account,'') ~ '^05[0-9]{8}$'
    and (r.data->>'account' = p_account or r.data->>'phone' = p_account)
  order by r.created_at desc limit 20;
$function$
;
CREATE OR REPLACE FUNCTION private.named_to_agent()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare e public.agent_entries;
begin
  if new.kind <> 'named' then return new; end if;
  select * into e from public.agent_entries where src_req = new.id;
  if e.id is not null and not e.void and e.by_name = 'تلقائي' then
    update public.agent_entries set void = true, void_reason = 'يُحسب على الوكيل عند الوصول للمطار مع طلب الاستقدام', voided_by = 'تلقائي', voided_at = now() where id = e.id;
  end if;
  return new;
end $function$
;
CREATE OR REPLACE FUNCTION public.named_to_rec(p_id uuid, p_agent uuid, p_worker text, p_passport text, p_nat text, p_rel text DEFAULT NULL::text, p_mno text DEFAULT NULL::text, p_dob date DEFAULT NULL::date, p_gender text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r public.cust_requests; p jsonb; a public.agents; o public.rec_orders; who text; mno text; ph text; base numeric; nat text := btrim(coalesce(p_nat, ''));
begin
  if not exists (select 1 from public.staff s where s.id = auth.uid() and s.active) then raise exception 'للموظفين فقط'; end if;
  if not private.can_stage_nat('nm_paid', nat) then raise exception 'no_perm:nm_paid' using hint = 'ليس لديك صلاحية تسجيل سداد مساند للمعيّن بالاسم'; end if;
  select * into r from public.cust_requests where id = p_id for update;
  if r.id is null or r.kind <> 'named' then raise exception 'الطلب غير موجود'; end if;
  if r.status = 'cancelled' then raise exception 'الطلب ملغي'; end if;
  if exists (select 1 from public.rec_orders x where x.src_req = p_id) then raise exception 'تم نقل هذا الطلب للاستقدام من قبل'; end if;
  if btrim(coalesce(p_worker, '')) = '' then raise exception 'اكتب اسم العاملة كما في الجواز'; end if;
  if btrim(coalesce(p_passport, '')) = '' then raise exception 'اكتب رقم الجواز'; end if;
  if nat = '' then raise exception 'اختر الجنسية'; end if;
  select * into a from public.agents where id = p_agent and active;
  if a.id is null then raise exception 'اختر الوكيل الخارجي'; end if;
  mno := translate(btrim(coalesce(p_mno, '')), '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789');
  if mno !~ '^[0-9]{8,9}$' then raise exception 'رقم العقد في مساند من 8 إلى 9 أرقام'; end if;
  p := coalesce(r.pricing, '{}'::jsonb);
  ph := coalesce(nullif(r.data->>'account', ''), nullif(r.data->>'phone', ''), '');
  base := coalesce(nullif(p->>'base', '')::numeric, 0) + coalesce(nullif(p->>'fee', '')::numeric, 0);
  select name into who from public.staff where id = auth.uid();
  perform set_config('asayel.stage', '1', true);
  insert into public.rec_orders(cust_name, cust_phone, visa, worker_name, nat, base, list_base, ins_name, ins_price, vat_rate, vat, total,
      status, stage, contract_at, stage_at, stage_by, destination, worker_passport, musaned_no, agent_name, named, src_req, religion, worker_gender, worker_dob)
  values (coalesce(nullif(r.data->>'name', ''), 'عميل'), ph, nullif(r.data->>'visa', ''), upper(btrim(p_worker)), nat, base, base,
      nullif(p->>'ins_name', ''), coalesce(nullif(p->>'ins_price', '')::numeric, 0), coalesce(nullif(p->>'vat_rate', '')::numeric, 15),
      coalesce(nullif(p->>'vat', '')::numeric, 0), coalesce(nullif(p->>'total', '')::numeric, 0),
      'paid', 2, now(), now(), who, nullif(r.data->>'dest', ''), upper(btrim(p_passport)), mno, a.name, true, p_id,
      nullif(btrim(coalesce(p_rel, '')), ''), coalesce(nullif(p_gender, ''), p->>'g', r.data->>'gender'), p_dob)
  returning * into o;
  update public.cust_requests set status = 'done',
    track = jsonb_build_object('ag', a.name, 'no', mno, 'at', now(), 'by', who, 'st', 2, 'rec', o.id, 'ref', o.ref),
    staff_note = left('نُقل للاستقدام · طلب #' || o.ref || ' · الوكيل: ' || a.name || ' · عقد ' || mno, 300), updated_at = now()
  where id = p_id;
  perform private.audit('اعتماد', 'المعاينة باسم', 'طلب ' || coalesce(r.data->>'name', '') || ' · العاملة ' || o.worker_name || ' · الوكيل ' || a.name, 'بانتظار السداد', 'متابعة الاستقدام #' || o.ref);
  return jsonb_build_object('ok', true, 'ref', o.ref, 'id', o.id);
end $function$
;
CREATE OR REPLACE FUNCTION private.nat_norm(t text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$ select replace(replace(replace(trim(coalesce(t,'')),'أ','ا'),'إ','ا'),'آ','ا') $function$
;
CREATE OR REPLACE FUNCTION public.notice_list()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me uuid := auth.uid(); can boolean := private.nt_can_send();
begin
  if not private.nt_staff() then raise exception 'no_perm' using hint = 'للموظفين فقط'; end if;
  return jsonb_build_object('can_send', can, 'me', me,
    'inbox', coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'sender', n.sender_name, 'body', n.body, 'media', n.media, 'at', coalesce(n.scheduled_at, n.created_at), 'read_at', r.read_at) order by coalesce(n.scheduled_at, n.created_at) desc)
      from public.notice_recipients r join public.notices n on n.id = r.notice_id
      where r.staff_id = me and coalesce(n.scheduled_at, n.created_at) <= now() and coalesce(n.scheduled_at, n.created_at) > now() - interval '60 days'), '[]'::jsonb),
    'sent', case when can then coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'body', n.body, 'media', n.media, 'created_at', n.created_at, 'scheduled_at', n.scheduled_at,
        'receipts', (select coalesce(jsonb_agg(jsonb_build_object('name', coalesce(s.name, 'موظف'), 'read_at', r.read_at) order by s.name), '[]'::jsonb) from public.notice_recipients r left join public.staff s on s.id = r.staff_id where r.notice_id = n.id)) order by n.created_at desc)
      from public.notices n where n.sender = me and n.created_at > now() - interval '60 days'), '[]'::jsonb) else '[]'::jsonb end,
    'members', case when can then coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name) order by s.name) from public.staff s where s.active and s.id <> me), '[]'::jsonb) else '[]'::jsonb end);
end $function$
;
CREATE OR REPLACE FUNCTION public.notice_read(p_id bigint)
 RETURNS timestamp with time zone
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t timestamptz;
begin
  update public.notice_recipients set read_at = coalesce(read_at, now()) where notice_id = p_id and staff_id = auth.uid() returning read_at into t;
  if t is null then raise exception 'التنويه غير متاح'; end if;
  return t;
end $function$
;
CREATE OR REPLACE FUNCTION public.notice_send(p_body text, p_recipients uuid[], p_media jsonb DEFAULT '[]'::jsonb, p_scheduled timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare nid bigint; nm text; b text := btrim(coalesce(p_body, '')); m jsonb := coalesce(p_media, '[]'::jsonb);
begin
  if not private.nt_can_send() then raise exception 'no_perm' using hint = 'إرسال التنويهات للمدير ومن لديه صلاحية'; end if;
  if coalesce(array_length(p_recipients, 1), 0) = 0 then raise exception 'اختر مستلمًا واحدًا على الأقل'; end if;
  if b = '' and jsonb_array_length(m) = 0 then raise exception 'اكتب تنويهًا أو أرفق ملفًا أو رسالة صوتية'; end if;
  if jsonb_array_length(m) > 5 then raise exception 'خمسة مرفقات بحد أقصى'; end if;
  if exists (select 1 from jsonb_array_elements(m) e where (e->>'path') !~ ('^' || auth.uid() || '/')) then raise exception 'مرفق غير صالح'; end if;
  if p_scheduled is not null and (p_scheduled <= now() or p_scheduled > now() + interval '7 days') then raise exception 'حدد موعدًا قادمًا خلال الأيام السبعة المقبلة'; end if;
  select coalesce((select name from public.staff where id = auth.uid()), 'إدارة المكتب') into nm;
  insert into public.notices(sender, sender_name, body, media, scheduled_at) values (auth.uid(), nm, case when b = '' then 'تنويه صوتي أو مرفق' else left(b, 3000) end, m, p_scheduled) returning id into nid;
  insert into public.notice_recipients(notice_id, staff_id) select distinct nid, s.id from public.staff s where s.id = any(p_recipients) and s.active and s.id <> auth.uid();
  if not found then raise exception 'المستلمون غير متاحين'; end if;
  perform private.audit('إرسال', 'التنويهات', 'تنويه رسمي #' || nid || ' إلى ' || (select count(*) from public.notice_recipients where notice_id = nid) || ' موظف', '—', coalesce(to_char(p_scheduled at time zone 'Asia/Riyadh', 'YYYY-MM-DD HH24:MI'), 'فوري'));
  return nid;
end $function$
;
CREATE OR REPLACE FUNCTION private.nt_can_send()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select private.is_manager() or exists (select 1 from public.staff s where s.id = auth.uid() and s.active and 'notice_send' = any(s.perms))
$function$
;
CREATE OR REPLACE FUNCTION private.nt_staff()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select private.is_manager() or exists (select 1 from public.staff s where s.id = auth.uid() and s.active)
$function$
;
CREATE OR REPLACE FUNCTION asayel_booking.occupied()
 RETURNS TABLE(worker text, nat text)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
select o.worker_name,o.nat from public.rec_orders o left join asayel_booking.holds h on h.id=o.id::text where o.status<>'cancelled' and (o.status='paid' or h.linked_at is not null or coalesce(h.expires,o.created_at+interval '72 hours')>now())
union select r.worker,r.nat from asayel_booking.rejected r
$function$
;
CREATE OR REPLACE FUNCTION private.path_conv(p text)
 RETURNS uuid
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$ select case when split_part(p,'/',1) ~ '^[0-9a-f-]{36}$' then split_part(p,'/',1)::uuid end $function$
;
CREATE OR REPLACE FUNCTION private.perm_keys()
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select '^(v[1-9]|nm_price|nm_paid|rec_pay|rec_adj|rec_swap|visa_assist|med_swap|ag_entry|taf_edit|rent_ok|rent_workers|payroll|audit|chat_full|chat_arch|shelter|shelter_admin|shelter_view|transfer|marketing|cv_edit|notice_send|pg_customers|pg_reports|pg_insights|pg_chat|pg_guarantee|pg_leaves|stage_back|set_rec_prices|set_policy|set_named|cv_delete|legacy_report|set_rent_prices|ag_admin|staff_admin|hr_admin|hr_rates|reviews_admin)$'
$function$
;
CREATE OR REPLACE FUNCTION public.rec_arrived(p_id uuid, p_method text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o public.rec_orders; r jsonb; ae jsonb; nm jsonb := '{"delivery":"شركة التسليم","office":"الاستلام من المكتب","sat":"الإرسال عن طريق النقل SAT"}'::jsonb;
begin
  select * into o from public.rec_orders where id = p_id for update;
  if o.id is null then raise exception 'الطلب غير موجود'; end if;
  if o.stage <> 6 then raise exception 'تأكيد الوصول للمطار بعد حجز التذكرة فقط'; end if;
  if not private.can_stage_nat('v7', o.nat) then raise exception 'no_perm' using hint = 'مرحلة «الوصول للمطار» ليست من صلاحياتك' || coalesce(' لجنسية ' || o.nat, ''); end if;
  if p_method is null or not (nm ? p_method) then raise exception 'اختر طريقة الاستلام'; end if;
  update public.rec_orders set receipt_method = p_method, updated_at = now() where id = p_id;
  perform private.audit('تعديل', 'متابعة الاستقدام', 'طريقة الاستلام · طلب #' || o.ref || ' · ' || coalesce(o.cust_name, ''), '—', nm->>p_method);
  r := public.rec_stage(p_id, 7);
  select jsonb_build_object('agent', a.name, 'amount', e.amount, 'currency', a.currency, 'pending', e.pending, 'nat', e.nat) into ae
    from public.agent_entries e join public.agents a on a.id = e.agent_id where e.src_order = p_id and not e.void;
  return r || jsonb_build_object('agent_entry', coalesce(ae, '{"missing":true}'::jsonb));
end $function$
;
CREATE OR REPLACE FUNCTION public.rec_board()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not private.is_staff() then raise exception 'للموظفين فقط'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(o) || jsonb_build_object('expires', h.expires, 'help_at', h.help_at, 'linked_at', h.linked_at, 'hold', h.id is not null) order by o.created_at desc), '[]')
    from public.rec_orders o left join asayel_booking.holds h on h.id = o.id::text
    where o.status <> 'cancelled' or o.updated_at > now() - interval '60 days');
end $function$
;
CREATE OR REPLACE FUNCTION public.rec_cancel(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
begin
 if exists(select 1 from asayel_booking.holds where id=p_id::text) then raise exception 'حدّث الصفحة واستخدم إلغاء الحجز من حساب العميل'; end if;
 update public.rec_orders set status='cancelled',adj_note=coalesce(adj_note,'ألغاه العميل'),updated_at=now() where id=p_id and status='new';
end $function$
;
CREATE OR REPLACE FUNCTION public.rec_contract(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o public.rec_orders; who text;
begin
  select * into o from public.rec_orders where id = p_id for update;
  if o.id is null then raise exception 'الطلب غير موجود'; end if;
  if o.status = 'cancelled' then raise exception 'الطلب ملغي'; end if;
  if o.contract_at is not null then return to_jsonb(o); end if;
  if not private.can_stage_nat('v2', o.nat) then raise exception 'no_perm' using hint = 'مرحلة «العقد في مساند» ليست من صلاحياتك' || coalesce(' لجنسية ' || o.nat, ''); end if;
  if coalesce(o.visa, '') = '' then raise exception 'أضف رقم التأشيرة قبل العقد في مساند'; end if;
  select name into who from public.staff where id = auth.uid();
  perform set_config('asayel.stage', '1', true);
  update public.rec_orders set contract_at = now(), stage = case when status = 'paid' then greatest(stage, 2) else stage end, stage_at = now(), stage_by = who, updated_at = now() where id = p_id;
  perform set_config('asayel.stage', '', true);
  update asayel_booking.holds set linked_at = coalesce(linked_at, now()) where id = p_id::text;
  perform private.audit('تغيير مرحلة', 'الحجز والسداد', 'طلب #' || o.ref || ' · ' || coalesce(o.cust_name,''), 'بانتظار العقد', 'العقد في مساند');
  select * into o from public.rec_orders where id = p_id;
  return to_jsonb(o);
end $function$
;
CREATE OR REPLACE FUNCTION public.rec_cv_by_passport(p_passport text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare pp text := upper(regexp_replace(coalesce(p_passport,''), '\s', '', 'g')); cv asayel_booking.profiles;
begin
  if not private.is_staff() then raise exception 'للموظفين فقط'; end if;
  select * into cv from asayel_booking.profiles where passport = pp;
  if not found then return null; end if;
  return jsonb_build_object('worker', cv.worker, 'nat', cv.nat, 'details', cv.details,
    'removed', exists (select 1 from public.removed_workers r where r.passport = pp or (r.worker = cv.worker and r.nat = cv.nat)),
    'taken', exists (select 1 from public.rec_orders x where x.status <> 'cancelled' and (x.worker_passport = pp or (x.worker_name = cv.worker and x.nat = cv.nat))));
end $function$
;
CREATE OR REPLACE FUNCTION private.rec_dates()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if new.stage >= 4 and coalesce(old.stage, 0) < 4 and new.stamp_date is null then new.stamp_date := (now() at time zone 'Asia/Riyadh')::date; end if;
  if new.stage >= 7 and coalesce(old.stage, 0) < 7 and new.arrival_date is null then new.arrival_date := (now() at time zone 'Asia/Riyadh')::date; end if;
  return new;
end $function$
;
CREATE OR REPLACE FUNCTION public.rec_legacy_report()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not (private.is_manager() or exists (select 1 from public.staff s where s.id = auth.uid() and s.active and s.perms && array['v1','v2','v3','v4','v5','v6','v7','v8','v9','rec_pay','rec_adj','legacy_report']::text[])) then
    raise exception 'no_perm' using hint = 'لمن لديه صلاحية مراحل الاستقدام';
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'ref', r.ref, 'name', r.cust_name, 'ph', r.cust_phone, 'nid', a.nid, 'dob', a.dob, 'visa', r.visa,
      'mno', r.musaned_no, 'worker', r.worker_name, 'pp', r.worker_passport, 'nat', r.nat, 'stage', r.stage,
      'status', r.status, 'at', r.created_at) order by r.ref)
    from public.rec_orders r left join public.cust_accounts a on a.ph = r.cust_phone
    where r.legacy), '[]'::jsonb);
end $function$
;
CREATE OR REPLACE FUNCTION public.rec_medical_fail(p_id uuid, p_reason text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o public.rec_orders; who text; why text := coalesce(nullif(trim(p_reason), ''), 'لم تجتز الفحص الطبي');
begin
  select * into o from public.rec_orders where id = p_id for update;
  if o.id is null or o.status <> 'paid' then raise exception 'الطلب غير موجود أو لم يُسدَّد'; end if;
  if o.stage not in (2, 3) then raise exception 'متاح في مرحلة «الفحص الطبي» فقط'; end if;
  if not private.can_stage_nat('med_swap', o.nat) then raise exception 'no_perm' using hint = 'ليس لديك صلاحية استبدال العاملة بعد الفحص الطبي' || coalesce(' لجنسية ' || o.nat, ''); end if;
  select name into who from public.staff where id = auth.uid();
  update public.rec_orders set med_fail_at = now(), med_fail_reason = left(why, 150), updated_at = now() where id = p_id;
  insert into public.removed_workers (worker, nat, order_id, reason, by_name, passport) values (o.worker_name, o.nat, o.id, why, who, o.worker_passport) on conflict (worker, nat) do nothing;
  perform private.audit('تعديل', 'متابعة الاستقدام', 'طلب #' || o.ref || ' · ' || coalesce(o.cust_name, '') || ' · ' || o.worker_name || ' لم تجتز الفحص الطبي', '—', 'بانتظار اختيار العميل للبديلة');
  select * into o from public.rec_orders where id = p_id;
  return to_jsonb(o);
end $function$
;
CREATE OR REPLACE FUNCTION public.rec_medical_swap(p_id uuid, p_worker text, p_reason text DEFAULT NULL::text, p_passport text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o public.rec_orders; w text := trim(coalesce(p_worker,'')); who text; why text := coalesce(nullif(trim(p_reason),''), 'لم تجتز الفحص الطبي');
  pp text := nullif(upper(regexp_replace(coalesce(p_passport,''), '\s', '', 'g')), ''); cv asayel_booking.profiles;
begin
  select * into o from public.rec_orders where id = p_id for update;
  if o.id is null or o.status <> 'paid' then raise exception 'الطلب غير موجود أو لم يُسدَّد'; end if;
  if o.stage not in (2, 3) then raise exception 'تغيير العاملة متاح في مرحلة «الفحص الطبي» فقط'; end if;
  if not private.can_stage_nat('med_swap', o.nat) then raise exception 'no_perm' using hint = 'ليس لديك صلاحية استبدال العاملة بعد الفحص الطبي' || coalesce(' لجنسية ' || o.nat, ''); end if;
  if pp is not null then
    if pp !~ '^[A-Z0-9-]{5,20}$' then raise exception 'رقم الجواز غير صحيح'; end if;
    select * into cv from asayel_booking.profiles where passport = pp;
    if found then
      if cv.nat <> o.nat then raise exception 'صاحبة هذا الجواز من جنسية «%» · البديلة يجب أن تكون %', cv.nat, o.nat; end if;
      w := cv.worker;
    end if;
    if exists (select 1 from public.removed_workers r where r.passport = pp) then raise exception 'صاحبة هذا الجواز أُلغيت من البرنامج'; end if;
    if exists (select 1 from public.rec_orders x where x.id <> o.id and x.status <> 'cancelled' and x.worker_passport = pp) then raise exception 'صاحبة هذا الجواز محجوزة لعميل آخر'; end if;
  end if;
  if w = '' then raise exception 'اكتب اسم العاملة البديلة'; end if;
  if w = o.worker_name and pp is not distinct from o.worker_passport then raise exception 'هذه هي العاملة الحالية'; end if;
  if pp is null and exists (select 1 from public.removed_workers r where r.worker = w and r.nat = o.nat) then raise exception 'هذه العاملة أُلغيت من البرنامج'; end if;
  if pp is null and exists (select 1 from public.rec_orders x where x.id <> o.id and x.status <> 'cancelled' and x.worker_name = w and x.nat = o.nat) then raise exception 'هذه العاملة محجوزة لعميل آخر'; end if;
  select name into who from public.staff where id = auth.uid();
  insert into public.removed_workers (worker, nat, order_id, reason, by_name, passport) values (o.worker_name, o.nat, o.id, why, who, o.worker_passport) on conflict (worker, nat) do nothing;
  if o.worker_passport is not null then insert into asayel_booking.rejected values (o.id, o.worker_passport, o.worker_name, o.nat) on conflict do nothing; end if;
  perform set_config('asayel.medswap', '1', true);
  update public.rec_orders set worker_name = w, worker_passport = pp, med_fail_at = null, updated_at = now(),
    replaced = replaced || jsonb_build_array(jsonb_build_object('from', o.worker_name, 'to', w, 'pp', pp, 'reason', why, 'by', who, 'at', now())) where id = p_id;
  perform set_config('asayel.medswap', '', true);
  update asayel_booking.holds set worker = w where id = p_id::text;
  perform private.audit('تغيير العاملة', 'متابعة الاستقدام', 'طلب #' || o.ref || ' · ' || coalesce(o.cust_name,'') || ' · الفحص الطبي · ' || why || ' · العاملة السابقة أُلغيت من البرنامج', o.worker_name || ' · ' || o.nat, w || ' · ' || o.nat || coalesce(' · جواز ' || pp, ''));
  select * into o from public.rec_orders where id = p_id;
  return to_jsonb(o);
end $function$
;
CREATE OR REPLACE FUNCTION public.rec_quote(p_name text, p_phone text, p_visa text, p_worker text, p_nat text, p_ins text, p_dest text DEFAULT NULL::text)
 RETURNS TABLE(id uuid, ref integer, base numeric, ins_price numeric, vat numeric, total numeric, priced boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare pr jsonb; b numeric := 0; ip numeric := 0; vr numeric := 15; voi boolean := false; v numeric; e jsonb; r public.rec_orders; insn text := null;
begin
  if char_length(coalesce(p_name,'')) < 3 or coalesce(p_phone,'') !~ '^05[0-9]{8}$' or char_length(coalesce(p_worker,'')) < 2 or char_length(coalesce(p_nat,'')) < 2 then raise exception 'bad_input'; end if;
  select s.value into pr from public.site_settings s where s.key = 'rec_prices';
  vr := coalesce((pr->>'vat')::numeric, 15); voi := coalesce((pr->>'vat_on_ins')::boolean, false);
  for e in select * from jsonb_array_elements(coalesce(pr->'nats','[]')) loop
    if (e->>'nat') = p_nat then b := coalesce((e->>'price')::numeric, 0); end if;
  end loop;
  for e in select * from jsonb_array_elements(coalesce(pr->'ins','[]')) loop
    if (e->>'n') = p_ins then insn := e->>'n'; ip := coalesce((e->>'p')::numeric, 0); end if;
  end loop;
  v := round((b + case when voi then ip else 0 end) * vr / 100, 2);
  insert into public.rec_orders(cust_name, cust_phone, visa, worker_name, nat, base, list_base, ins_name, ins_price, vat_rate, vat_on_ins, vat, total, destination)
  values (left(p_name,60), p_phone, left(p_visa,20), left(p_worker,60), left(p_nat,30), b, b, insn, ip, vr, voi, v, b + ip + v, nullif(left(trim(coalesce(p_dest,'')),40),''))
  returning * into r;
  return query select r.id, r.ref, r.base, r.ins_price, r.vat, r.total, (b > 0);
end $function$
;
CREATE OR REPLACE FUNCTION public.rec_replacements(p_ids uuid[])
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'ref', o.ref, 'worker', o.worker_name, 'nat', o.nat, 'stage', o.stage, 'replaced', o.replaced)), '[]')
  from public.rec_orders o where o.id = any(p_ids[1:20]) and o.status <> 'cancelled' and jsonb_array_length(o.replaced) > 0
$function$
;
CREATE OR REPLACE FUNCTION public.rec_set_due(p_id uuid, p_amount numeric, p_note text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o public.rec_orders; who text; a numeric := round(coalesce(p_amount, 0), 2);
begin
  select * into o from public.rec_orders where id = p_id for update;
  if o.id is null then raise exception 'الطلب غير موجود'; end if;
  if not (private.is_manager() or private.can_stage_nat('rec_pay', o.nat) or private.can_stage_nat('rec_adj', o.nat)) then
    raise exception 'no_perm' using hint = 'تعديل «باقي عند الكفيل» لمن لديه صلاحية السداد أو تعديل المبلغ';
  end if;
  if a < 0 or a > 100000 then raise exception 'المبلغ غير صحيح'; end if;
  select name into who from public.staff where id = auth.uid();
  update public.rec_orders set cust_due = a, cust_due_note = nullif(left(trim(coalesce(p_note, '')), 200), ''),
    cust_due_at = now(), cust_due_by = who, updated_at = now() where id = p_id;
  perform private.audit('تعديل', 'الحجز والسداد', 'باقي عند الكفيل · طلب #' || o.ref || ' · ' || o.cust_name,
    o.cust_due::text, a::text);
  return jsonb_build_object('ok', true, 'cust_due', a);
end $function$
;
CREATE OR REPLACE FUNCTION public.rec_sheet()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not (private.is_manager() or exists (select 1 from public.staff s where s.id = auth.uid() and s.active and s.perms && array['v1','v2','v3','v4','v5','v6','v7','v8','v9','rec_pay','rec_adj']::text[])) then
    raise exception 'no_perm' using hint = 'لمن لديه صلاحية مراحل الاستقدام';
  end if;
  return coalesce((select jsonb_agg(x order by x->>'agent', x->>'cdate', (x->>'ref')::int) from (
    select jsonb_build_object(
      'ref', o.ref, 'agent', coalesce(nullif(o.agent_name, ''), nullif(c.ag, ''), 'بدون وكيل'),
      'name', o.cust_name, 'visa', o.visa, 'nid', a.nid, 'ph', o.cust_phone, 'dob', a.dob,
      'mno', o.musaned_no, 'cdate', (o.contract_at at time zone 'Asia/Riyadh')::date,
      'stage', o.stage, 'status', o.status, 'med_fail', o.med_fail_at is not null,
      'rel', coalesce(o.religion, c.rel), 'ex', c.ex, 'named', o.named, 'ins', o.ins_name, 'worker', o.worker_name, 'pp', coalesce(o.worker_passport, c.pp),
      'stamp', o.stamp_date, 'city', coalesce(o.destination, o.flight_city), 'arrival', o.arrival_date, 'flight', o.flight_date,
      'legacy', o.legacy, 'nat', o.nat) x
    from public.rec_orders o
    left join public.cust_accounts a on a.ph = o.cust_phone
    left join lateral (select v.ag, v.rel, v.ex, v.pp from public.cvs v
      where (o.worker_passport is not null and v.pp = o.worker_passport) or v.n = o.worker_name
      order by (v.pp = o.worker_passport) desc nulls last limit 1) c on true
    where o.status <> 'cancelled' and (o.contract_at is not null or o.musaned_no is not null or o.stage >= 2)) q), '[]'::jsonb);
end $function$
;
CREATE OR REPLACE FUNCTION public.rec_stage(p_id uuid, p_to integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o public.rec_orders; who text;
begin
  select * into o from public.rec_orders where id = p_id for update;
  if o.id is null then raise exception 'الطلب غير موجود'; end if;
  if o.status <> 'paid' then raise exception 'الطلب لم يُسدَّد بعد'; end if;
  if p_to = o.stage + 1 and p_to between 2 and 9 then
    if not private.can_stage_nat('v' || p_to, o.nat) then raise exception 'no_perm' using hint = 'مرحلة «' || private.stage_name(p_to) || '» ليست من صلاحياتك' || coalesce(' لجنسية ' || o.nat, ''); end if;
  elsif p_to = o.stage - 1 and p_to >= 1 then
    if not private.can_stage('stage_back') then raise exception 'no_perm' using hint = 'الرجوع خطوة لمن تمنحه الإدارة صلاحية «رجوع خطوة»'; end if;
  else raise exception 'انقل الطلب مرحلة واحدة في كل مرة'; end if;
  select name into who from public.staff where id = auth.uid();
  perform set_config('asayel.stage', '1', true);
  update public.rec_orders set stage = p_to, stage_at = now(), stage_by = who,
    contract_at = case when p_to >= 2 then coalesce(contract_at, now()) else contract_at end, updated_at = now() where id = p_id;
  perform set_config('asayel.stage', '', true);
  if p_to = 2 then update asayel_booking.holds set linked_at = coalesce(linked_at, now()) where id = p_id::text; end if;
  perform private.audit('تغيير مرحلة', 'متابعة الاستقدام', 'طلب #' || o.ref || ' · ' || coalesce(o.cust_name,'') || ' · ' || coalesce(o.worker_name,'') || ' · ' || coalesce(o.nat,''), private.stage_name(o.stage), private.stage_name(p_to));
  select * into o from public.rec_orders where id = p_id;
  return to_jsonb(o);
end $function$
;
CREATE OR REPLACE FUNCTION public.rec_status(p_ids uuid[])
 RETURNS TABLE(id uuid, ref integer, worker_name text, nat text, base numeric, list_base numeric, ins_name text, ins_price numeric, vat_rate numeric, discount numeric, vat numeric, total numeric, adj_note text, status text, created_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select o.id, o.ref, o.worker_name, o.nat, o.base, o.list_base, o.ins_name, o.ins_price, o.vat_rate, o.discount, o.vat, o.total, o.adj_note, o.status, o.created_at from public.rec_orders o where o.id = any(p_ids) order by o.created_at desc limit 20;
$function$
;
CREATE OR REPLACE FUNCTION public.rec_taken()
 RETURNS TABLE(worker text, nat text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select distinct o.worker_name, o.nat from public.rec_orders o where o.status <> 'cancelled' and coalesce(o.worker_name, '') <> ''
$function$
;
CREATE OR REPLACE FUNCTION public.rec_ticket(p_id uuid, p_date date, p_city text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o public.rec_orders; c text := btrim(coalesce(p_city, ''));
begin
  select * into o from public.rec_orders where id = p_id for update;
  if o.id is null then raise exception 'الطلب غير موجود'; end if;
  if o.stage <> 5 then raise exception 'تسجيل التذكرة بعد صدور تصريح السفر فقط'; end if;
  if not private.can_stage_nat('v6', o.nat) then raise exception 'no_perm' using hint = 'مرحلة «التذكرة» ليست من صلاحياتك' || coalesce(' لجنسية ' || o.nat, ''); end if;
  if p_date is null then raise exception 'اكتب تاريخ الرحلة'; end if;
  if c not in ('الرياض','جدة','الدمام','أبها','نجران') then raise exception 'اختر مطار الوصول: الرياض أو جدة أو الدمام أو أبها أو نجران'; end if;
  update public.rec_orders set flight_date = p_date, flight_city = c, updated_at = now() where id = p_id;
  perform private.audit('تعديل', 'متابعة الاستقدام', 'تذكرة طلب #' || o.ref || ' · ' || coalesce(o.cust_name, ''), '—', to_char(p_date, 'YYYY-MM-DD') || ' · مطار ' || c);
  return public.rec_stage(p_id, 6);
end $function$
;
CREATE OR REPLACE FUNCTION private.rec_to_agent()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare cv public.cvs; ag text; a public.agents; e public.agent_entries; c text; amt numeric; v_pp text; td date := (now() at time zone 'Asia/Riyadh')::date;
begin
  select * into e from public.agent_entries where src_order = new.id;
  if new.status <> 'paid' or new.stage < 7 then
    if e.id is not null and not e.void and e.by_name = 'تلقائي' then
      update public.agent_entries set void = true, void_reason = case when new.status = 'cancelled' then 'أُلغي طلب الاستقدام' else 'رجع الطلب لما قبل الوصول للمطار' end,
        voided_by = 'تلقائي', voided_at = now() where id = e.id;
    end if;
    return new;
  end if;
  if old.stage >= 7 and old.status = 'paid' then return new; end if;
  v_pp := nullif(upper(trim(coalesce(new.worker_passport, ''))), '');
  select * into cv from public.cvs x
   where (v_pp is not null and upper(x.pp) = v_pp) or (x.n = new.worker_name and x.co = new.nat)
   order by (v_pp is not null and upper(x.pp) = v_pp) desc, x.created_at desc limit 1;
  ag := nullif(trim(coalesce(new.agent_name, '')), '');
  if ag is null then ag := nullif(nullif(trim(coalesce(cv.ag, '')), '—'), ''); end if;
  if ag is null then
    select nullif(nullif(trim(p.details->>'ag'), '—'), '') into ag from asayel_booking.profiles p
     where (v_pp is not null and p.passport = v_pp) or (p.worker = new.worker_name and p.nat = new.nat) limit 1;
  end if;
  if ag is null then return new; end if;
  select * into a from public.agents x where x.name = ag;
  if a.id is null then select * into a from public.agents x where private.nat_norm(x.name) = private.nat_norm(ag) order by x.active desc limit 1; end if;
  if a.id is null then return new; end if;
  c := case when new.worker_gender = 'ذكر' then 'male' when coalesce(cv.ex, 0) > 0 then 'exp' else 'new' end;
  amt := private.agent_rate(a.rates, a.male_rates, new.nat, c);
  v_pp := coalesce(v_pp, nullif(upper(trim(coalesce(cv.pp, ''))), ''));
  if e.id is null then
    select * into e from public.agent_entries x
     where x.agent_id = a.id and x.kind = 'charge' and not x.void and x.src_order is null and x.src_req is null
       and ((v_pp is not null and upper(x.passport) = v_pp) or (x.worker = new.worker_name and private.nat_norm(x.nat) = private.nat_norm(new.nat)))
     order by x.created_at desc limit 1;
    if e.id is not null then
      update public.agent_entries set src_order = new.id, arrival_date = coalesce(arrival_date, td), updated_at = now() where id = e.id;
      return new;
    end if;
    insert into public.agent_entries(agent_id, kind, cat, entry_date, amount, pending, worker, nat, passport, visa, req_ref, cust_name, destination, arrival_date, note, by_name, src_order)
    values (a.id, 'charge', c, td, coalesce(amt, 0), amt is null, new.worker_name, new.nat, v_pp, nullif(new.visa, ''),
      case when new.named then 'معيّن-#' else 'استقدام-#' end || new.ref, new.cust_name, coalesce(nullif(new.flight_city, ''), new.destination), td,
      'أُضيف تلقائيًا عند الوصول للمطار · طلب #' || new.ref || case when new.named then ' (معيّن بالاسم)' else '' end, 'تلقائي', new.id);
  else
    update public.agent_entries set void = false, void_reason = null, voided_by = null, voided_at = null,
      arrival_date = coalesce(arrival_date, td), updated_by = 'تلقائي', updated_at = now() where id = e.id;
  end if;
  return new;
end $function$
;
CREATE OR REPLACE FUNCTION private.recorder_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare st jsonb := '{"new":"جديد","paid":"مدفوع","cancelled":"ملغي"}'::jsonb;
  locked boolean := old.contract_at is not null or old.stage >= 2;
  med boolean := coalesce(current_setting('asayel.medswap', true), '') = '1';
begin
  if new.musaned_no is not null then
    new.musaned_no := translate(btrim(new.musaned_no), '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789');
    if new.musaned_no = '' then new.musaned_no := null;
    elsif new.musaned_no !~ '^[0-9]{8,9}$' then raise exception 'musaned_no' using hint = 'رقم العقد في مساند من 8 إلى 9 أرقام'; end if;
  end if;
  if new.status is distinct from old.status then
    if new.status = 'paid' then new.stage := greatest(new.stage, case when new.contract_at is not null then 2 else 1 end); new.stage_at := now();
    elsif new.status = 'new' then
      if locked then raise exception 'locked' using hint = 'لا يمكن إرجاع الطلب لما قبل السداد بعد العقد في مساند'; end if;
      new.stage := 0;
    end if;
  end if;
  if auth.uid() is null or not exists (select 1 from public.staff s where s.id = auth.uid()) then return new; end if;
  if new.status = 'paid' and old.status is distinct from 'paid' and new.musaned_no is null then
    raise exception 'musaned_no' using hint = 'اكتب رقم العقد في مساند (8 إلى 9 أرقام) قبل تأكيد السداد';
  end if;
  if new.musaned_no is distinct from old.musaned_no then
    if not private.can_stage_nat('rec_pay', new.nat) then raise exception 'no_perm:rec_pay' using hint = 'ليس لديك صلاحية تسجيل رقم العقد في مساند' || coalesce(' لجنسية ' || new.nat, ''); end if;
    perform private.audit('تعديل', 'الحجز والسداد', 'رقم العقد في مساند · طلب #' || new.ref || ' · ' || coalesce(new.cust_name,''), coalesce(old.musaned_no, '—'), coalesce(new.musaned_no, '—'));
  end if;
  if new.status is distinct from old.status then
    if not private.can_stage_nat('rec_pay', new.nat) then raise exception 'no_perm:rec_pay' using hint = 'ليس لديك صلاحية تغيير حالة السداد' || coalesce(' لجنسية ' || new.nat, ''); end if;
    if new.status = 'cancelled' and locked and not private.is_manager() then raise exception 'locked' using hint = 'إلغاء الطلب بعد العقد في مساند للمدير فقط'; end if;
    perform private.audit('تغيير مرحلة', 'الحجز والسداد', 'طلب #' || new.ref || ' · ' || coalesce(new.cust_name,'') || ' · ' || coalesce(new.nat,''), coalesce(st->>old.status, old.status), coalesce(st->>new.status, new.status));
  end if;
  if (new.base, new.discount, new.ins_name, new.ins_price, new.worker_name, new.nat) is distinct from (old.base, old.discount, old.ins_name, old.ins_price, old.worker_name, old.nat) then
    if med and (new.base, new.discount, new.ins_name, new.ins_price, new.nat) is not distinct from (old.base, old.discount, old.ins_name, old.ins_price, old.nat) then null;
    else
      if locked then raise exception 'locked' using hint = 'لا يمكن تعديل المبلغ أو الخصم أو تغيير العاملة بعد العقد في مساند'; end if;
      if coalesce(current_setting('asayel.swap', true), '') <> '1' then
        if not private.can_stage_nat('rec_adj', new.nat) then raise exception 'no_perm:rec_adj' using hint = 'ليس لديك صلاحية تعديل المبلغ' || coalesce(' لجنسية ' || new.nat, ''); end if;
        perform private.audit('تعديل', 'الحجز والسداد', 'طلب #' || new.ref || ' · ' || coalesce(new.cust_name,''), old.total::text, new.total::text);
      end if;
    end if;
  end if;
  if (new.stage, new.contract_at) is distinct from (old.stage, old.contract_at) and coalesce(current_setting('asayel.stage', true), '') <> '1' and new.status is not distinct from old.status then
    raise exception 'المرحلة تتغيّر من «متابعة الاستقدام» فقط';
  end if;
  return new;
end $function$
;
CREATE OR REPLACE FUNCTION public.rent_book(p_worker uuid, p_name text, p_phone text, p_account text, p_dur text, p_hours integer, p_date date, p_district text, p_service text, p_extras text[], p_pay text)
 RETURNS TABLE(id uuid, ref integer, total numeric, priced boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare w public.rent_workers; pr jsonb; base numeric := 0; ex jsonb := '[]'; ext numeric := 0; e jsonb; endd date; r public.rent_bookings;
begin
  select * into w from public.rent_workers rw where rw.id = p_worker for update;
  if w.id is null or w.status <> 'available' then raise exception 'worker_unavailable'; end if;
  if p_dur not in ('h','d','w','m') then raise exception 'bad_duration'; end if;
  if p_date is null or p_date < (now() at time zone 'Asia/Riyadh')::date then raise exception 'bad_date'; end if;
  if char_length(coalesce(p_name,'')) < 3 or coalesce(p_phone,'') !~ '^05[0-9]{8}$' or char_length(coalesce(p_district,'')) < 2 then raise exception 'bad_input'; end if;
  if p_dur = 'h' and (p_hours is null or p_hours < 2 or p_hours > 7) then raise exception 'bad_hours'; end if;
  endd := p_date + case p_dur when 'w' then 6 when 'm' then 29 else 0 end;
  if exists (select 1 from public.rent_bookings b where b.worker_id = p_worker and b.status in ('new','approved','active') and b.start_date <= endd and b.end_date >= p_date) then raise exception 'worker_busy'; end if;
  select s.value into pr from public.site_settings s where s.key = 'rent_prices';
  base := case p_dur when 'h' then coalesce((pr->>'hour')::numeric,0) * p_hours when 'd' then coalesce((pr->>'day')::numeric,0) when 'w' then coalesce((pr->>'week')::numeric,0) else coalesce((pr->>'month')::numeric,0) end;
  for e in select * from jsonb_array_elements(coalesce(pr->'extras','[]')) loop
    if (e->>'n') = any(coalesce(p_extras,'{}')) then ex := ex || jsonb_build_array(jsonb_build_object('n', e->>'n', 'p', coalesce((e->>'p')::numeric,0))); ext := ext + coalesce((e->>'p')::numeric,0); end if;
  end loop;
  insert into public.rent_bookings(worker_id, worker_name, cust_name, cust_phone, account, dur, hours, start_date, end_date, district, service, extras, base_price, extras_total, total, pay_method)
  values (w.id, w.name || ' · ' || w.nat, left(p_name,60), p_phone, left(p_account,20), p_dur, case when p_dur='h' then p_hours end, p_date, endd, left(p_district,40), left(p_service,40), ex, base, ext, base + ext, left(p_pay,30))
  returning * into r;
  return query select r.id, r.ref, r.total, (base > 0);
end $function$
;
CREATE OR REPLACE FUNCTION public.rent_busy()
 RETURNS TABLE(worker_id uuid, until date)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select b.worker_id, max(b.end_date) from public.rent_bookings b
  where b.worker_id is not null and b.status in ('approved','active') and b.start_date <= (now() at time zone 'Asia/Riyadh')::date and b.end_date >= (now() at time zone 'Asia/Riyadh')::date
  group by b.worker_id;
$function$
;
CREATE OR REPLACE FUNCTION public.rent_status(p_ids uuid[])
 RETURNS TABLE(id uuid, ref integer, worker_name text, dur text, hours integer, start_date date, total numeric, paid numeric, status text, pay_method text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select b.id, b.ref, b.worker_name, b.dur, b.hours, b.start_date, b.total, b.paid, b.status, b.pay_method from public.rent_bookings b where b.id = any(p_ids) order by b.created_at desc limit 20;
$function$
;
CREATE OR REPLACE FUNCTION public.review_add(p_name text, p_phone text, p_rating integer, p_comment text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ph text := translate(trim(coalesce(p_phone,'')), '٠١٢٣٤٥٦٧٨٩', '0123456789'); nm text := left(trim(coalesce(p_name,'')), 60); c text := left(trim(coalesce(p_comment,'')), 500); r public.reviews;
begin
  if ph !~ '^05[0-9]{8}$' then raise exception 'سجّل الدخول برقم جوالك أولًا'; end if;
  if nm = '' then raise exception 'الاسم مطلوب'; end if;
  if p_rating is null or p_rating < 1 or p_rating > 5 then raise exception 'اختر عدد النجوم'; end if;
  if char_length(c) < 3 then raise exception 'اكتب تعليقك'; end if;
  select * into r from public.reviews where phone = ph;
  if r.id is not null and r.updated_at > now() - interval '2 minutes' then raise exception 'انتظر قليلًا قبل تعديل رأيك'; end if;
  if (select count(*) from public.reviews where created_at > now() - interval '1 hour') > 60 then raise exception 'حاول لاحقًا'; end if;
  insert into public.reviews (phone, name, rating, comment) values (ph, nm, p_rating, c)
  on conflict (phone) do update set name = excluded.name, rating = excluded.rating, comment = excluded.comment, updated_at = now(), hidden = public.reviews.hidden and public.reviews.hidden_by is not null;
  return jsonb_build_object('ok', true);
end $function$
;
CREATE OR REPLACE FUNCTION public.review_hide(p_id uuid, p_hide boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare who text; r public.reviews;
begin
  if not (private.is_manager() or private.can_stage('marketing') or private.can_stage('reviews_admin')) then raise exception 'no_perm' using hint = 'لمن لديه صلاحية «الرد الآلي والدعاية»'; end if;
  select name into who from public.staff where id = auth.uid();
  update public.reviews set hidden = p_hide, hidden_by = case when p_hide then who end where id = p_id returning * into r;
  perform private.audit('تعديل', 'آراء العملاء', 'رأي ' || coalesce(r.name,'') || ' (' || r.rating || ' نجوم)', case when p_hide then 'ظاهر' else 'مخفي' end, case when p_hide then 'مخفي' else 'ظاهر' end);
end $function$
;
CREATE OR REPLACE FUNCTION public.review_post(p_token text, p_rating integer, p_comment text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s private.cust_sessions; a public.cust_accounts; c text := left(trim(coalesce(p_comment, '')), 500); r public.reviews; nm text;
begin
  select * into s from private.cust_sessions where token_hash = extensions.digest(coalesce(p_token, ''), 'sha256') and expires_at > now();
  if s.ph is null then raise exception 'سجّل الدخول بحسابك أولًا لكتابة رأيك'; end if;
  select * into a from public.cust_accounts where ph = s.ph;
  if a.ph is null then raise exception 'سجّل الدخول بحسابك أولًا لكتابة رأيك'; end if;
  nm := left(coalesce(nullif(trim(a.name), ''), 'عميل'), 60);
  if p_rating is null or p_rating < 1 or p_rating > 5 then raise exception 'اختر عدد النجوم'; end if;
  if char_length(c) < 3 then raise exception 'اكتب تعليقك'; end if;
  select * into r from public.reviews where phone = a.ph;
  if r.id is not null and r.updated_at > now() - interval '2 minutes' then raise exception 'انتظر قليلًا قبل تعديل رأيك'; end if;
  if (select count(*) from public.reviews where created_at > now() - interval '1 hour') > 60 then raise exception 'حاول لاحقًا'; end if;
  insert into public.reviews (phone, name, rating, comment) values (a.ph, nm, p_rating, c)
  on conflict (phone) do update set name = excluded.name, rating = excluded.rating, comment = excluded.comment, updated_at = now(), hidden = public.reviews.hidden and public.reviews.hidden_by is not null;
  return jsonb_build_object('ok', true);
end $function$
;
CREATE OR REPLACE FUNCTION public.reviews_admin()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not (private.is_manager() or private.can_stage('marketing') or private.can_stage('reviews_admin')) then raise exception 'no_perm' using hint = 'لمن لديه صلاحية «الرد الآلي والدعاية»'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(r) order by r.updated_at desc), '[]') from public.reviews r);
end $function$
;
CREATE OR REPLACE FUNCTION public.reviews_public()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object(
    'avg', (select round(avg(rating)::numeric, 1) from public.reviews where not hidden),
    'n', (select count(*) from public.reviews where not hidden),
    'items', (select coalesce(jsonb_agg(x order by x->>'at' desc), '[]') from (
      select jsonb_build_object('name', split_part(name, ' ', 1) || case when position(' ' in name) > 0 then ' ' || left(split_part(name, ' ', 2), 1) || '.' else '' end,
        'rating', rating, 'comment', comment, 'at', updated_at) x
      from public.reviews where not hidden order by updated_at desc limit 30) q))
$function$
;
CREATE OR REPLACE FUNCTION public.set_stage_perms(p_id uuid, p_perms text[], p_countries text[] DEFAULT NULL::text[])
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o public.staff;
begin
  if not private.can_stage('staff_admin') then raise exception 'manager only'; end if;
  select * into o from public.staff where id = p_id;
  if o.is_manager then raise exception 'المدير يملك كل الصلاحيات'; end if;
  if not private.is_manager() then
    if p_id = auth.uid() then raise exception 'تعديل صلاحياتك للمدير فقط'; end if;
    -- صلاحية «إدارة الموظفين» نفسها يمنحها أو يسحبها المدير فقط
    p_perms := array_remove(coalesce(p_perms, '{}'), 'staff_admin') || case when 'staff_admin' = any(o.perms) then array['staff_admin'] else '{}'::text[] end;
  end if;
  update public.staff set perms = coalesce((select array_agg(distinct x) from unnest(p_perms) x where x ~ private.perm_keys()), '{}'),
    countries = case when p_countries is null then countries else coalesce((select array_agg(distinct left(trim(x),30)) from unnest(p_countries) x where trim(x) <> ''), '{}') end
  where id = p_id;
  perform private.audit('صلاحيات', 'الموظفون والصلاحيات', 'صلاحيات الموظف · ' || coalesce(o.name,''),
    array_to_string(o.perms, '، ') || ' | الدول: ' || coalesce(nullif(array_to_string(o.countries, '، '),''), 'كل الدول'),
    array_to_string(p_perms, '، ') || ' | الدول: ' || coalesce(nullif(array_to_string(coalesce(p_countries, o.countries), '، '),''), 'كل الدول'));
end $function$
;
CREATE OR REPLACE FUNCTION private.sh_archive_departures()
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  update public.shelter_residents set archived_at = ((record->>'ticketDate')::date + 1)::timestamp at time zone 'Asia/Riyadh',
    archive_kind = case when (record->>'arrival') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' and (record->>'ticketDate')::date <= (record->>'arrival')::date + 90 then 'inside' else 'outside' end,
    updated_at = now(), version = version + 1
  where archived_at is null and deleted_at is null and record->>'ticket' = 'true'
    and case when record->>'ticketDate' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then (record->>'ticketDate')::date < (now() at time zone 'Asia/Riyadh')::date else false end;
$function$
;
CREATE OR REPLACE FUNCTION private.sh_bot(p_ph text, p_nid text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(jsonb_agg(jsonb_build_object('status', r.record->>'status', 'archive', r.archive_kind, 'ticketDate', r.record->>'ticketDate', 'ticket', r.record->>'ticket') order by r.updated_at desc), '[]'::jsonb)
  from (select * from public.shelter_residents x where x.deleted_at is null
    and ((coalesce(p_nid, '') <> '' and (regexp_replace(x.record->>'identity', '\D', '', 'g') = p_nid or regexp_replace(x.record->>'newSponsorIdentity', '\D', '', 'g') = p_nid))
      or (coalesce(p_ph, '') <> '' and (right(regexp_replace(x.record->>'phone', '\D', '', 'g'), 9) = right(p_ph, 9) or right(regexp_replace(x.record->>'newSponsorPhone', '\D', '', 'g'), 9) = right(p_ph, 9))))
    and (x.archived_at is null or x.archived_at > now() - interval '30 days') order by x.updated_at desc limit 3) r
$function$
;
CREATE OR REPLACE FUNCTION private.sh_can(p_level text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select private.is_manager() or exists (select 1 from public.staff s where s.id = auth.uid() and s.active and s.perms && case p_level
    when 'view' then array['shelter','shelter_admin','shelter_view']
    when 'edit' then array['shelter','shelter_admin']
    else array['shelter_admin'] end::text[])
$function$
;
CREATE OR REPLACE FUNCTION private.sh_pp(p text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select regexp_replace(upper(coalesce(p, '')), '[[:space:]]', '', 'g')
$function$
;
CREATE OR REPLACE FUNCTION private.sh_sync_uid()
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select id from auth.users where email = 'floot-sync@sync.asayel.app'
$function$
;
CREATE OR REPLACE FUNCTION private.sh_who()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce((select name from public.staff where id = auth.uid()), 'المدير')
$function$
;
CREATE OR REPLACE FUNCTION public.shelter_archive(p_section text, p_from date, p_to date, p_office text DEFAULT 'all'::text, p_search text DEFAULT ''::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare kinds text[] := case p_section when 'travel' then array['inside','outside'] else array[p_section] end; t text := lower(coalesce(p_search, '')); pp text := private.sh_pp(p_search);
begin
  if not private.sh_can('view') then raise exception 'no_perm' using hint = 'ليست لديك صلاحية الإيواء'; end if;
  perform private.sh_archive_departures();
  return coalesce((select jsonb_agg(jsonb_build_object('slot', r.slot, 'version', r.version, 'record', r.record, 'archiveKind', r.archive_kind, 'archivedAt', r.archived_at, 'visitStartedAt', r.visit_started_at,
      'stayDays', case when coalesce(r.record->>'shelter', '') <> '' then greatest(0, (r.archived_at at time zone 'Asia/Riyadh')::date - (r.record->>'shelter')::date) else 0 end) order by r.archived_at desc, r.slot)
    from public.shelter_residents r where r.archived_at is not null and r.deleted_at is null and r.archive_kind = any(kinds)
      and coalesce(nullif(r.record->>'shelter', ''), (r.visit_started_at at time zone 'Asia/Riyadh')::date::text) <= p_to::text
      and (r.archived_at at time zone 'Asia/Riyadh')::date >= p_from
      and (coalesce(p_search, '') = '' or position(t in lower(coalesce(r.record->>'name', '') || ' ' || coalesce(r.record->>'sponsor', ''))) > 0 or position(pp in private.sh_pp(r.record->>'passport')) > 0)), '[]'::jsonb);
end $function$
;
CREATE OR REPLACE FUNCTION public.shelter_attach(p_slot integer, p_name text, p_path text, p_type text, p_size integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare x public.shelter_residents; a public.shelter_attachments;
begin
  if not private.sh_can('edit') then raise exception 'no_perm' using hint = 'إضافة المرفقات لمسؤول الإيواء'; end if;
  select * into x from public.shelter_residents where slot = p_slot and deleted_at is null;
  if x.slot is null then raise exception 'السجل غير متاح'; end if;
  if p_path !~ ('^' || p_slot || '/') then raise exception 'مسار غير صالح'; end if;
  insert into public.shelter_attachments(resident_slot, name, path, content_type, size_bytes, created_by) values (p_slot, left(p_name, 200), p_path, p_type, p_size, private.sh_who()) returning * into a;
  return to_jsonb(a);
end $function$
;
CREATE OR REPLACE FUNCTION public.shelter_delete(p_slot integer, p_version integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare x public.shelter_residents;
begin
  if not private.sh_can('admin') then raise exception 'no_perm' using hint = 'حذف السجل لمدير الإيواء فقط'; end if;
  select * into x from public.shelter_residents where slot = p_slot for update;
  if x.slot is null or x.deleted_at is not null or x.version <> p_version then raise exception 'السجل تغيّر؛ حدّث الصفحة.'; end if;
  if x.archived_at is not null then raise exception 'لا يمكن حذف أي سجل من الأرشيف'; end if;
  update public.shelter_residents set deleted_at = now(), version = version + 1 where slot = p_slot;
  perform private.audit('حذف', 'الإيواء', 'عاملة ' || (x.record->>'name') || ' · جواز ' || (x.record->>'passport'), 'في الإيواء', 'محذوف');
  return jsonb_build_object('ok', true);
end $function$
;
CREATE OR REPLACE FUNCTION public.shelter_last_sync()
 RETURNS timestamp with time zone
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select case when private.sh_can('view') then (select max(at) from private.shelter_sync_log) end
$function$
;
CREATE OR REPLACE FUNCTION public.shelter_passport(p_passport text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare pp text := private.sh_pp(p_passport); x public.shelter_residents;
begin
  if not private.sh_can('edit') then raise exception 'no_perm'; end if;
  select * into x from public.shelter_residents where archive_kind = 'transferred' and deleted_at is null and private.sh_pp(record->>'passport') = pp order by archived_at desc limit 1;
  if x.slot is not null then return jsonb_build_object('source', 'transferred', 'previousSponsor', x.record->>'previousSponsor', 'match', jsonb_build_object('name', x.record->>'name', 'sponsor', x.record->>'sponsor', 'identity', x.record->>'identity', 'phone', x.record->>'phone', 'arrival', x.record->>'arrival', 'office', 'نقل كفالة', 'officeNumber', '', 'nationality', x.record->>'nationality')); end if;
  select * into x from public.shelter_residents where archive_kind = 'returned' and deleted_at is null and private.sh_pp(record->>'passport') = pp order by archived_at desc, slot desc limit 1;
  if x.slot is not null then return jsonb_build_object('source', 'archive', 'match', jsonb_build_object('name', x.record->>'name', 'sponsor', x.record->>'sponsor', 'identity', x.record->>'identity', 'phone', x.record->>'phone', 'arrival', x.record->>'arrival', 'office', x.record->>'office', 'officeNumber', x.record->>'officeNumber', 'nationality', x.record->>'nationality')); end if;
  return jsonb_build_object('match', null);
end $function$
;
CREATE OR REPLACE FUNCTION public.shelter_restore(p_slot integer, p_version integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare x public.shelter_residents; r jsonb;
begin
  if not private.sh_can('admin') then raise exception 'no_perm' using hint = 'الاسترجاع من الأرشيف لمدير الإيواء فقط'; end if;
  perform pg_advisory_xact_lock(923892);
  select * into x from public.shelter_residents where slot = p_slot for update;
  if x.slot is null or x.deleted_at is not null or x.archived_at is null or x.version <> p_version then raise exception 'تغيّر سجل الأرشيف؛ حدّث النتائج ثم حاول مرة أخرى.'; end if;
  if exists (select 1 from public.shelter_residents where archived_at is null and deleted_at is null and private.sh_pp(record->>'passport') = private.sh_pp(x.record->>'passport')) then raise exception 'العاملة موجودة بالفعل في السجل برقم الجواز نفسه.'; end if;
  r := x.record || jsonb_build_object('ticketDate', '', 'returnCompleted', false, 'status', case when x.record->>'status' = 'returned' then 'shelter' else x.record->>'status' end);
  update public.shelter_residents set record = r, archived_at = null, archive_kind = null, version = version + 1, updated_at = now() where slot = p_slot;
  perform private.audit('استرجاع', 'الإيواء', 'عاملة ' || (r->>'name') || ' من الأرشيف', x.archive_kind, 'في الإيواء');
  return jsonb_build_object('ok', true);
end $function$
;
CREATE OR REPLACE FUNCTION public.shelter_rows()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not private.sh_can('view') then raise exception 'no_perm' using hint = 'ليست لديك صلاحية الإيواء'; end if;
  perform private.sh_archive_departures();
  return jsonb_build_object('can', jsonb_build_object('edit', private.sh_can('edit'), 'admin', private.sh_can('admin')),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('slot', r.slot, 'version', r.version, 'createdByName', r.created_by_name, 'record', r.record,
      'previousVisits', (select coalesce(jsonb_agg(jsonb_build_object('reason', coalesce(h.record->>'reason', 'لم يسجل السبب'), 'at', h.visit_started_at) order by h.visit_started_at desc), '[]'::jsonb)
        from public.shelter_residents h where h.archive_kind = 'returned' and h.deleted_at is null and private.sh_pp(h.record->>'passport') = private.sh_pp(r.record->>'passport'))) order by r.slot)
      from public.shelter_residents r where r.archived_at is null and r.deleted_at is null), '[]'::jsonb));
end $function$
;
CREATE OR REPLACE FUNCTION public.shelter_save(p_slot integer, p_version integer, p_record jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ex public.shelter_residents; old jsonb; r jsonb := p_record; today date := (now() at time zone 'Asia/Riyadh')::date; n int; hist jsonb; saved public.shelter_residents; arch timestamptz; kind text;
begin
  if not private.sh_can('edit') and not private.sh_can('admin') then raise exception 'no_perm' using hint = 'ليست لديك صلاحية تعديل الإيواء'; end if;
  perform pg_advisory_xact_lock(923892);
  if coalesce(p_slot, 0) > 0 then
    select * into ex from public.shelter_residents where slot = p_slot for update;
    if ex.slot is null or ex.version <> p_version or ex.archived_at is not null or ex.deleted_at is not null then raise exception 'السجل تغيّر أو انتقل للأرشيف؛ حدّث الصفحة.'; end if;
    old := ex.record;
  end if;
  if not private.sh_can('admin') and coalesce(r->>'direction', '') <> coalesce(old->>'direction', '') then raise exception 'توجيه المدير لمن لديه صلاحية مدير الإيواء فقط'; end if;
  if not private.sh_can('edit') and ex.slot is not null and (r - 'direction') <> (old - 'direction') then raise exception 'صلاحيتك تعديل توجيه المدير فقط'; end if;
  r := jsonb_set(r, '{passport}', to_jsonb(private.sh_pp(r->>'passport')));
  if btrim(coalesce(r->>'name', '')) = '' then raise exception 'أدخل اسم العاملة'; end if;
  if coalesce(r->>'passport', '') = '' then raise exception 'أدخل رقم الجواز؛ فهو الرقم الموحد للعاملة'; end if;
  if coalesce(r->>'arrival', '') <> '' and (r->>'arrival')::date > today then raise exception 'تاريخ دخول المملكة لا يكون في المستقبل'; end if;
  if coalesce(r->>'shelter', '') <> '' and (r->>'shelter')::date > today then raise exception 'تاريخ الإيواء لا يكون في المستقبل'; end if;
  if coalesce(r->>'shelter', '') <> '' and (coalesce(r->>'arrival', '') = '' or (r->>'shelter')::date < (r->>'arrival')::date) then raise exception 'أدخل تاريخ الدخول أولًا؛ الإيواء لا يسبق الدخول'; end if;
  if coalesce((r->>'transferDeposit')::numeric, 0) > coalesce((r->>'transferCost')::numeric, 0) then raise exception 'مقدم النقل لا يتجاوز تكلفة النقل'; end if;
  if (r->>'ticket')::boolean and coalesce(r->>'ticketValidUntil', '') = '' then raise exception 'أدخل آخر يوم ساري للتذكرة'; end if;
  if (r->>'ticket')::boolean and (coalesce(r->>'arrival', '') = '' or (coalesce(r->>'ticketDate', '') = '' and not (ex.slot is not null and (private.sh_can('admin') or ((old->>'ticket')::boolean and coalesce(old->>'ticketDate', '') = ''))))) then raise exception 'أدخل تاريخ السفر وتاريخ دخول المملكة'; end if;
  if (r->>'transferCompleted')::boolean and r->>'status' <> 'transfer' then raise exception 'اختر حالة «تحت إجراءات النقل» قبل إتمام النقل'; end if;
  if (r->>'transferCompleted')::boolean and (coalesce(r->>'transferCompletedDate', '') = '' or btrim(coalesce(r->>'newSponsorName', '')) = '' or btrim(coalesce(r->>'newSponsorPhone', '')) = '') then raise exception 'أدخل اسم الكفيل الجديد وجواله وتاريخ النقل قبل الحفظ'; end if;
  if (r->>'returnCompleted')::boolean and (r->>'transferCompleted')::boolean then raise exception 'لا يمكن إتمام النقل والعودة في الوقت نفسه'; end if;
  if (r->>'returnCompleted')::boolean and r->>'status' <> 'returned' then raise exception 'اختر حالة «للإصلاح والعودة إلى الكفيل» أولًا'; end if;
  if (r->>'returnCompleted')::boolean and coalesce(r->>'shelter', '') = '' then raise exception 'أدخل تاريخ الإيواء لحساب مدة البقاء'; end if;
  if ex.slot is null then
    select count(*) into n from public.shelter_residents where archive_kind = 'returned' and deleted_at is null and private.sh_pp(record->>'passport') = r->>'passport';
    r := jsonb_set(r, '{visits}', to_jsonb(greatest(coalesce((r->>'visits')::int, 0), n + 1)));
    if n > 0 then
      select jsonb_build_object('name', r->>'name', 'count', n, 'visits', coalesce(jsonb_agg(jsonb_build_object('reason', coalesce(h.record->>'reason', 'لم يسجل السبب'), 'date', coalesce(nullif(h.record->>'shelter', ''), (h.visit_started_at at time zone 'Asia/Riyadh')::date::text))), '[]'::jsonb))
        into hist from (select * from public.shelter_residents where archive_kind = 'returned' and deleted_at is null and private.sh_pp(record->>'passport') = r->>'passport' order by visit_started_at desc limit 2) h;
    end if;
  end if;
  if (r->>'transferCompleted')::boolean then
    r := r || jsonb_build_object('previousSponsor', coalesce(old->>'sponsor', r->>'sponsor'), 'previousSponsorIdentity', coalesce(old->>'identity', r->>'identity'),
      'previousSponsorPhone', coalesce(old->>'phone', r->>'phone'), 'previousArrival', coalesce(old->>'arrival', r->>'arrival'), 'previousShelter', coalesce(old->>'shelter', r->>'shelter'),
      'sponsor', r->>'newSponsorName', 'phone', r->>'newSponsorPhone', 'identity', r->>'newSponsorIdentity', 'office', 'نقل كفالة');
  end if;
  if (r->>'returnCompleted')::boolean or (r->>'transferCompleted')::boolean then arch := now(); kind := case when (r->>'transferCompleted')::boolean then 'transferred' else 'returned' end; end if;
  if ex.slot is null then
    insert into public.shelter_residents(record, created_by_name, archived_at, archive_kind) values (r, private.sh_who(), arch, kind) returning * into saved;
  else
    update public.shelter_residents set record = r, version = version + 1, updated_at = now(), archived_at = arch, archive_kind = kind where slot = ex.slot returning * into saved;
  end if;
  perform private.audit(case when ex.slot is null then 'إضافة' else 'تعديل' end, 'الإيواء', 'عاملة ' || (r->>'name') || ' · جواز ' || (r->>'passport'), coalesce(old->>'status', '—'), coalesce(kind, r->>'status'));
  return jsonb_build_object('row', jsonb_build_object('slot', saved.slot, 'version', saved.version, 'record', saved.record, 'createdByName', saved.created_by_name), 'archived', saved.archived_at is not null, 'previousVisitAlert', hist);
end $function$
;
CREATE OR REPLACE FUNCTION public.shelter_search(p_term text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t text := regexp_replace(translate(lower(coalesce(p_term, '')), 'أإآ٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', 'ااا01234567890123456789'), '[[:space:]ـًٌٍَُِّْٰ]', '', 'g');
begin
  if not private.sh_can('view') then raise exception 'no_perm' using hint = 'ليست لديك صلاحية الإيواء'; end if;
  if length(t) < 2 then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(x) from (select jsonb_build_object('slot', r.slot, 'record', r.record, 'archiveKind', r.archive_kind, 'archivedAt', r.archived_at) x
    from public.shelter_residents r where r.deleted_at is null and exists (select 1 from unnest(array['name','passport','sponsor','identity','previousSponsor','previousSponsorIdentity','phone']) f
      where position(t in regexp_replace(translate(lower(coalesce(r.record->>f, '')), 'أإآ٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', 'ااا01234567890123456789'), '[[:space:]ـًٌٍَُِّْٰ]', '', 'g')) > 0)
    order by r.archived_at is null desc, r.updated_at desc limit 60) q), '[]'::jsonb);
end $function$
;
CREATE OR REPLACE FUNCTION public.shelter_sync(p_res jsonb, p_wa jsonb DEFAULT '[]'::jsonb, p_att jsonb DEFAULT '[]'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare x jsonb; nr int := 0; nw int := 0; na int := 0;
begin
  if auth.uid() is distinct from private.sh_sync_uid() then raise exception 'denied'; end if;
  for x in select * from jsonb_array_elements(coalesce(p_res, '[]')) loop
    insert into public.shelter_residents(version, record, created_by_name, created_at, updated_at, visit_started_at, archived_at, archive_kind, deleted_at, floot_slot)
    values ((x->>'version')::int, x->'record', coalesce(x->>'created_by_name', x->>'createdByName'), coalesce((coalesce(x->>'updated_at', x->>'updatedAt'))::timestamptz, now()), coalesce((coalesce(x->>'updated_at', x->>'updatedAt'))::timestamptz, now()),
      coalesce((coalesce(x->>'visit_started_at', x->>'visitStartedAt'))::timestamptz, (coalesce(x->>'updated_at', x->>'updatedAt'))::timestamptz, now()), (coalesce(x->>'archived_at', x->>'archivedAt'))::timestamptz, coalesce(x->>'archive_kind', x->>'archiveKind'), (coalesce(x->>'deleted_at', x->>'deletedAt'))::timestamptz, (x->>'slot')::int)
    on conflict (floot_slot) do update set version = excluded.version, record = excluded.record, created_by_name = excluded.created_by_name, updated_at = excluded.updated_at,
      visit_started_at = excluded.visit_started_at, archived_at = excluded.archived_at, archive_kind = excluded.archive_kind, deleted_at = excluded.deleted_at
    where (public.shelter_residents.record, public.shelter_residents.archived_at, public.shelter_residents.archive_kind, public.shelter_residents.deleted_at, public.shelter_residents.version, public.shelter_residents.visit_started_at, public.shelter_residents.created_by_name, public.shelter_residents.updated_at)
      is distinct from (excluded.record, excluded.archived_at, excluded.archive_kind, excluded.deleted_at, excluded.version, excluded.visit_started_at, excluded.created_by_name, excluded.updated_at);
    if found then nr := nr + 1; end if;
  end loop;
  for x in select * from jsonb_array_elements(coalesce(p_wa, '[]')) loop
    insert into public.shelter_legacy_warranty(id, resident_slot, source_version, passport_key, office_name, warranty_start, warranty_end, record, created_by_name, saved_at)
    values ((x->>'id')::int, coalesce(x->>'resident_slot', x->>'residentSlot')::int, coalesce(x->>'source_version', x->>'sourceVersion')::int, coalesce(x->>'passport_key', x->>'passportKey'), coalesce(x->>'office_name', x->>'officeName'),
      coalesce(x->>'warranty_start', x->>'warrantyStart')::date, coalesce(x->>'warranty_end', x->>'warrantyEnd')::date, x->'record', coalesce(x->>'created_by_name', x->>'createdByName'), coalesce(x->>'saved_at', x->>'savedAt')::timestamptz) on conflict (id) do nothing;
    if found then nw := nw + 1; end if;
  end loop;
  for x in select * from jsonb_array_elements(coalesce(p_att, '[]')) loop
    insert into public.shelter_attachments(id, resident_slot, name, path, content_type, size_bytes, created_by, created_at)
    select (x->>'id')::uuid, r.slot, x->>'name', x->>'path', coalesce(x->>'content_type', x->>'contentType'), (coalesce(x->>'size_bytes', x->>'sizeBytes'))::int, 'Floot', coalesce((coalesce(x->>'created_at', x->>'createdAt'))::timestamptz, now())
    from public.shelter_residents r where r.floot_slot = (coalesce(x->>'resident_slot', x->>'residentSlot'))::int
    on conflict (id) do nothing;
    if found then na := na + 1; end if;
  end loop;
  insert into private.shelter_sync_log(result) values (jsonb_build_object('residents', nr, 'warranty', nw, 'attachments', na)) on conflict do nothing;
  return jsonb_build_object('residents', nr, 'warranty', nw, 'attachments', na, 'at', now());
end $function$
;
CREATE OR REPLACE FUNCTION public.shelter_sync_state()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if auth.uid() is distinct from private.sh_sync_uid() then raise exception 'denied'; end if;
  return jsonb_build_object('att', coalesce((select jsonb_agg(id) from public.shelter_attachments), '[]'::jsonb),
    'wa', coalesce((select max(id) from public.shelter_legacy_warranty), 0));
end $function$
;
CREATE OR REPLACE FUNCTION public.shelter_transfers()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not (private.sh_can('view') or exists (select 1 from public.staff s where s.id = auth.uid() and s.active and 'transfer' = any(s.perms))) then
    raise exception 'no_perm' using hint = 'ليست لديك صلاحية نقل الخدمات';
  end if;
  perform private.sh_archive_departures();
  return coalesce((select jsonb_agg(jsonb_build_object('slot', r.slot, 'record', r.record, 'archiveKind', r.archive_kind, 'archivedAt', r.archived_at, 'updatedAt', r.updated_at)
      order by r.archived_at is not null, r.updated_at desc)
    from public.shelter_residents r where r.deleted_at is null and (
      (r.archived_at is null and r.record->>'status' in ('wants_transfer', 'transfer'))
      or (r.archive_kind = 'transferred' and r.archived_at > now() - interval '90 days'))), '[]'::jsonb);
end $function$
;
CREATE OR REPLACE FUNCTION public.staff_acc_add(p_kind text, p_at date, p_amount numeric, p_cat text, p_note text, p_order uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
end $function$
;
CREATE OR REPLACE FUNCTION public.staff_acc_del(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
end $function$
;
CREATE OR REPLACE FUNCTION public.staff_acc_holder(p_id uuid, p_name text, p_pct numeric, p_capital numeric)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
end $function$
;
CREATE OR REPLACE FUNCTION public.staff_acc_holder_del(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare h public.acc_holders;
begin
  if not private.is_manager() then raise exception 'الحسابات للمدير فقط'; end if;
  delete from public.acc_holders where id = p_id returning * into h;
  if h.id is null then raise exception 'المساهم غير موجود'; end if;
  perform private.audit('حذف مساهم', 'الحسابات', h.name || ' · ' || h.pct::text || '%', h.name, null);
  return jsonb_build_object('ok', true);
end $function$
;
CREATE OR REPLACE FUNCTION public.staff_accounts(p_month text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
end $function$
;
CREATE OR REPLACE FUNCTION public.staff_change_my_password(p_old text, p_new text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.staff; u auth.users; mn int;
begin
  select * into s from public.staff where id = auth.uid();
  if s.id is null or not s.active then raise exception 'سجّل دخولك أولًا'; end if;
  select * into u from auth.users where id = s.id;
  if u.encrypted_password is null or u.encrypted_password <> extensions.crypt(coalesce(p_old, ''), u.encrypted_password) then
    raise exception 'كلمة المرور الحالية غير صحيحة';
  end if;
  mn := case when s.is_manager and s.username = 'manager' then 4 else 6 end;
  if length(coalesce(p_new, '')) < mn then raise exception 'كلمة المرور الجديدة % أرقام أو أحرف على الأقل', mn; end if;
  if length(p_new) > 64 then raise exception 'كلمة المرور طويلة جدًا'; end if;
  if p_new = p_old then raise exception 'اختر كلمة مرور مختلفة عن الحالية'; end if;
  update auth.users set encrypted_password = extensions.crypt(p_new, extensions.gen_salt('bf')), updated_at = now() where id = s.id;
  perform private.audit('تعديل', 'الموظفون والصلاحيات', 'تغيير كلمة المرور · ' || s.name, '—', 'بواسطة صاحب الحساب');
  return jsonb_build_object('ok', true);
end $function$
;
CREATE OR REPLACE FUNCTION public.staff_create(p_name text, p_username text, p_password text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare uid uuid := gen_random_uuid(); em text; nm text := left(trim(p_name), 60); un text := lower(trim(p_username));
begin
  if not private.can_stage('staff_admin') then raise exception 'للمدير فقط'; end if;
  if nm = '' then raise exception 'اكتب اسم الموظف'; end if;
  if un !~ '^[a-z][a-z0-9_]{2,19}$' then raise exception 'اسم الدخول بالإنجليزي: حروف وأرقام من 3 إلى 20 ويبدأ بحرف'; end if;
  if length(coalesce(p_password,'')) < 6 then raise exception 'الرمز 6 أرقام أو أحرف على الأقل'; end if;
  if exists(select 1 from public.staff where username = un or name = nm) then raise exception 'الاسم أو اسم الدخول مستخدم من قبل'; end if;
  em := un || '@staff.asayel.app';
  if exists(select 1 from auth.users where email = em) then raise exception 'اسم الدخول مستخدم من قبل'; end if;
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
  values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', em, extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
          '{"provider":"email","providers":["email"]}', jsonb_build_object('name', nm), now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, created_at, updated_at, last_sign_in_at)
  values (gen_random_uuid(), uid, uid::text, jsonb_build_object('sub', uid::text, 'email', em, 'email_verified', true), 'email', now(), now(), now());
  insert into public.staff (id, name, username, chat, perms) values (uid, nm, un, 'full', array['chat_full']);
  perform private.audit('إضافة', 'الموظفون والصلاحيات', 'حساب موظف جديد · ' || nm || ' (' || un || ')', '—', 'حساب فعّال');
  return uid;
end $function$
;
CREATE OR REPLACE FUNCTION public.staff_cust_can()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select private.can_stage('cust_admin') $function$
;
CREATE OR REPLACE FUNCTION public.staff_cust_link(p_ph text, p_extra text, p_action text DEFAULT 'link'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
end $function$
;
CREATE OR REPLACE FUNCTION public.staff_cust_list()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
end $function$
;
CREATE OR REPLACE FUNCTION public.staff_cust_set(p_ph text, p_action text, p_reason text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare a public.cust_accounts; who text; r text := nullif(left(trim(coalesce(p_reason, '')), 200), '');
begin
  if not private.can_stage('cust_admin') then raise exception 'حظر وحذف العملاء للمدير أو لمن يمنحه الصلاحية'; end if;
  select s.name into who from public.staff s where s.id = auth.uid();
  select * into a from public.cust_accounts where ph = p_ph for update;
  if a.ph is null then raise exception 'الحساب غير موجود'; end if;

  if p_action = 'block' then
    if a.blocked_at is not null then raise exception 'الحساب محظور من قبل'; end if;
    update public.cust_accounts set blocked_at = now(), blocked_reason = r, blocked_by = who, updated_at = now() where ph = a.ph;
    delete from private.cust_sessions where ph = a.ph;
    perform private.audit('حظر', 'سجل العملاء', 'العميل ' || a.name || ' · ' || a.ph || coalesce(' · السبب: ' || r, ''), 'فعّال', 'محظور');
  elsif p_action = 'unblock' then
    if a.blocked_at is null then raise exception 'الحساب غير محظور'; end if;
    update public.cust_accounts set blocked_at = null, blocked_reason = null, blocked_by = null, updated_at = now() where ph = a.ph;
    perform private.audit('رفع الحظر', 'سجل العملاء', 'العميل ' || a.name || ' · ' || a.ph, 'محظور', 'فعّال');
  elsif p_action = 'delete' then
    if a.deleted_at is not null then raise exception 'الحساب محذوف من قبل'; end if;
    update public.cust_accounts set deleted_at = now(), deleted_by = who, updated_at = now() where ph = a.ph;
    delete from private.cust_sessions where ph = a.ph;
    perform private.audit('حذف', 'سجل العملاء', 'العميل ' || a.name || ' · ' || a.ph || coalesce(' · السبب: ' || r, ''), 'موجود', 'محذوف');
  elsif p_action = 'restore' then
    if a.deleted_at is null then raise exception 'الحساب غير محذوف'; end if;
    update public.cust_accounts set deleted_at = null, deleted_by = null, updated_at = now() where ph = a.ph;
    perform private.audit('استرجاع', 'سجل العملاء', 'العميل ' || a.name || ' · ' || a.ph, 'محذوف', 'موجود');
  else
    raise exception 'إجراء غير معروف';
  end if;
  return jsonb_build_object('ok', true);
end $function$
;
CREATE OR REPLACE FUNCTION public.staff_logins()
 RETURNS TABLE(name text, username text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select s.name, s.username from public.staff s where s.active and not s.is_manager order by s.created_at, s.name
$function$
;
CREATE OR REPLACE FUNCTION public.staff_mandoob_add(p_name text, p_phone text, p_spec text, p_city text, p_note text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare nid uuid; ph text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'); nm text := trim(coalesce(p_name, ''));
begin
  if not private.can_stage('pg_reports') then raise exception 'المناديب لمن يمنحه المدير صلاحية صفحة التقارير'; end if;
  if char_length(nm) < 2 then raise exception 'اكتب اسم المندوب'; end if;
  if ph ~ '^9665[0-9]{8}$' then ph := '0' || substr(ph, 4); elsif ph ~ '^5[0-9]{8}$' then ph := '0' || ph; end if;
  if ph !~ '^05[0-9]{8}$' then raise exception 'رقم الجوال يبدأ بـ 05 ومن 10 أرقام'; end if;
  if exists (select 1 from public.mandoobs where phone = ph) then raise exception 'هذا الرقم مسجّل لمندوب آخر'; end if;
  insert into public.mandoobs (name, phone, spec, city, note, by_name)
  values (left(nm, 80), ph, left(trim(coalesce(p_spec, '')), 80), left(trim(coalesce(p_city, '')), 60), left(trim(coalesce(p_note, '')), 300),
          coalesce((select s.name from public.staff s where s.id = auth.uid()), ''))
  returning id into nid;
  perform private.audit('إضافة', 'المناديب', nm || ' · ' || ph, null, null);
  return jsonb_build_object('ok', true, 'id', nid);
end $function$
;
CREATE OR REPLACE FUNCTION public.staff_mandoob_del(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare m public.mandoobs;
begin
  if not private.can_stage('pg_reports') then raise exception 'المناديب لمن يمنحه المدير صلاحية صفحة التقارير'; end if;
  delete from public.mandoobs where id = p_id returning * into m;
  if m.id is null then raise exception 'المندوب غير موجود'; end if;
  perform private.audit('حذف', 'المناديب', m.name || ' · ' || m.phone, null, null);
  return jsonb_build_object('ok', true);
end $function$
;
CREATE OR REPLACE FUNCTION public.staff_mandoob_rate(p_id uuid, p_stars integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare m public.mandoobs;
begin
  if not private.can_stage('pg_reports') then raise exception 'المناديب لمن يمنحه المدير صلاحية صفحة التقارير'; end if;
  if p_stars is null or p_stars < 0 or p_stars > 5 then raise exception 'التقييم من 1 إلى 5 نجوم'; end if;
  select * into m from public.mandoobs where id = p_id for update;
  if m.id is null then raise exception 'المندوب غير موجود'; end if;
  update public.mandoobs set stars = p_stars where id = p_id;
  perform private.audit('تقييم', 'المناديب', m.name, m.stars::text || ' نجوم', p_stars::text || ' نجوم');
  return jsonb_build_object('ok', true);
end $function$
;
CREATE OR REPLACE FUNCTION public.staff_mandoobs()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not private.can_stage('pg_reports') then raise exception 'المناديب لمن يمنحه المدير صلاحية صفحة التقارير'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'phone', m.phone, 'spec', m.spec, 'city', m.city,
    'note', m.note, 'stars', m.stars) order by m.created_at desc) from public.mandoobs m), '[]'::jsonb);
end $function$
;
CREATE OR REPLACE FUNCTION private.staff_perm_sync()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if new.perms is distinct from old.perms then
    new.payroll := 'payroll' = any(new.perms);
    new.chat := case when 'chat_full' = any(new.perms) then 'full' else 'view' end;
    new.archive := 'chat_arch' = any(new.perms);
  else
    if new.payroll is distinct from old.payroll then
      new.perms := array_remove(new.perms, 'payroll') || case when new.payroll then array['payroll'] else '{}'::text[] end;
    end if;
    if new.chat is distinct from old.chat then
      new.perms := array_remove(new.perms, 'chat_full') || case when new.chat = 'full' then array['chat_full'] else '{}'::text[] end;
    end if;
    if new.archive is distinct from old.archive then
      new.perms := array_remove(new.perms, 'chat_arch') || case when new.archive then array['chat_arch'] else '{}'::text[] end;
    end if;
  end if;
  return new;
end $function$
;
CREATE OR REPLACE FUNCTION private.staff_perm_tables()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if 'visa_assist' = any(new.perms) then insert into asayel_booking.permissions values (new.id) on conflict do nothing;
  else delete from asayel_booking.permissions where employee = new.id; end if;
  if 'med_swap' = any(new.perms) then insert into asayel_booking.medical_permissions values (new.id) on conflict do nothing;
  else delete from asayel_booking.medical_permissions where employee = new.id; end if;
  return null;
end $function$
;
CREATE OR REPLACE FUNCTION public.staff_reports()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare sh boolean := private.sh_can('view');
begin
  if not private.can_stage('pg_reports') then raise exception 'التقارير لمن يمنحه المدير صلاحية صفحة التقارير'; end if;
  return jsonb_build_object(
    'at', to_char(now() at time zone 'Asia/Riyadh', 'YYYY-MM-DD HH24:MI'),
    'shelter_ok', sh,
    'orders', coalesce((
      select jsonb_agg(jsonb_build_object(
        'ref', o.ref, 'cust', o.cust_name, 'ph', o.cust_phone, 'worker', o.worker_name, 'nat', o.nat,
        'stage', o.stage, 'stage_name', private.stage_name(o.stage),
        'stage_at', (o.stage_at at time zone 'Asia/Riyadh')::date,
        'created', (o.created_at at time zone 'Asia/Riyadh')::date,
        'arrival', o.arrival_date, 'visa', o.visa, 'musaned', o.musaned_no,
        'due', o.cust_due, 'due_note', o.cust_due_note, 'due_at', (o.cust_due_at at time zone 'Asia/Riyadh')::date
      ) order by o.stage_at desc nulls last, o.ref desc)
      from public.rec_orders o where o.status <> 'cancelled'), '[]'::jsonb),
    'customers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', a.name, 'ph', a.ph, 'at', (a.created_at at time zone 'Asia/Riyadh')::date,
        'legacy', coalesce(a.profile->>'legacy', '') in ('true', '1'),
        'wa', coalesce(a.profile->>'wa', '') in ('true', '1'),
        'blocked', a.blocked_at is not null,
        'orders', (select count(*) from public.rec_orders r where (r.cust_phone = a.ph or r.cust_phone = any(a.linked_phones)) and r.status <> 'cancelled')
      ) order by a.created_at desc)
      from public.cust_accounts a where a.deleted_at is null), '[]'::jsonb),
    'shelter', case when sh then coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', s.record->>'name', 'nat', s.record->>'nationality', 'pp', s.record->>'passport',
        'sponsor', s.record->>'sponsor', 'office', s.record->>'office', 'reason', s.record->>'reason',
        'status', s.record->>'status', 'since', nullif(s.record->>'shelter', ''),
        'archived', (s.archived_at at time zone 'Asia/Riyadh')::date, 'kind', s.archive_kind
      ) order by s.archived_at desc nulls first, s.record->>'shelter' desc)
      from public.shelter_residents s where s.deleted_at is null), '[]'::jsonb) else '[]'::jsonb end
  );
end $function$
;
CREATE OR REPLACE FUNCTION public.staff_set_active(p_id uuid, p_on boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o public.staff;
begin
  if not private.can_stage('staff_admin') then raise exception 'للمدير فقط'; end if;
  if not private.is_manager() and p_id = auth.uid() then raise exception 'لا يمكن إيقاف حسابك'; end if;
  select * into o from public.staff where id = p_id;
  if o.id is null or o.is_manager then raise exception 'لا يمكن إيقاف هذا الحساب'; end if;
  update public.staff set active = p_on where id = p_id;
  update auth.users set banned_until = case when p_on then null else 'infinity'::timestamptz end where id = p_id;
  if not p_on then delete from auth.sessions where user_id = p_id; end if;
  perform private.audit('تعديل', 'الموظفون والصلاحيات', 'حساب الموظف · ' || o.name, case when o.active then 'فعّال' else 'موقوف' end, case when p_on then 'فعّال' else 'موقوف' end);
end $function$
;
CREATE OR REPLACE FUNCTION public.staff_set_password(p_id uuid, p_password text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o public.staff;
begin
  if not private.can_stage('staff_admin') then raise exception 'للمدير فقط'; end if;
  select * into o from public.staff where id = p_id;
  if o.id is null or o.is_manager then raise exception 'لا يمكن تغيير رمز هذا الحساب من هنا'; end if;
  if length(coalesce(p_password,'')) < 6 then raise exception 'الرمز 6 أرقام أو أحرف على الأقل'; end if;
  update auth.users set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')), updated_at = now() where id = p_id;
  perform private.audit('تعديل', 'الموظفون والصلاحيات', 'إعادة تعيين رمز الدخول · ' || o.name, '—', 'رمز جديد');
end $function$
;
CREATE OR REPLACE FUNCTION private.staff_to_hr()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if tg_op = 'INSERT' then
    if not new.is_manager and not exists (select 1 from public.hr_employees e where e.staff_id = new.id) then
      insert into public.hr_employees (staff_id, name, by_name) values (new.id, new.name, 'تلقائي من حسابات الدخول');
    end if;
  elsif new.name is distinct from old.name then
    update public.hr_employees set name = new.name where staff_id = new.id and name is distinct from new.name;
  end if;
  return new;
end $function$
;
CREATE OR REPLACE FUNCTION private.stage_name(k integer)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select (array['حجز','تم السداد','العقد في مساند','الفحص الطبي','التفييز','تصريح السفر','التذكرة','وصلت المطار','وصلت المكتب','تم التسليم'])[k + 1]
$function$
;
CREATE OR REPLACE FUNCTION public.stage_perms()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not private.can_stage('staff_admin') then raise exception 'manager only'; end if;
  return (select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'user', s.username, 'mgr', s.is_manager, 'active', s.active, 'perms', s.perms, 'countries', s.countries) order by s.created_at, s.name) from public.staff s);
end $function$
;
CREATE OR REPLACE FUNCTION public.start_dm(other uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me uuid := auth.uid(); x uuid; lo uuid; hi uuid;
begin
  if me is null or other is null or other = me then raise exception 'invalid recipient'; end if;
  if private.my_chat() = 'none' then raise exception 'no chat access'; end if;
  if not exists(select 1 from public.staff s where s.id = other and s.chat <> 'none') then raise exception 'recipient has no chat access'; end if;
  lo := least(me, other); hi := greatest(me, other);
  select v.id into x from public.conversations v where v.kind='dm' and v.a = lo and v.b = hi;
  if x is null then insert into public.conversations(kind,a,b) values ('dm',lo,hi) returning id into x; end if;
  return x;
end $function$
;
CREATE OR REPLACE FUNCTION public.tmp_z15_cleanup()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ begin raise exception 'disabled'; end $function$
;
CREATE OR REPLACE FUNCTION asayel_booking.view_hold(h asayel_booking.holds)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog'
AS $function$
 select (to_jsonb(h)-'owner_digest') || jsonb_build_object('expired',h.expires<=now(),'cancelled',
   exists(select 1 from public.rec_orders o where o.id::text=h.id and o.status='cancelled'))
 || coalesce((select jsonb_build_object('stage', o.stage, 'paid', o.status = 'paid', 'stage_at', o.stage_at,
      'flight_date', o.flight_date, 'flight_city', o.flight_city, 'receipt_method', o.receipt_method,
      'contract', o.contract_at is not null or o.stage >= 2, 'med_fail', o.med_fail_at is not null, 'worker_now', o.worker_name,
      'musaned_no', o.musaned_no)
    from public.rec_orders o where o.id::text = h.id), '{}'::jsonb)
$function$
;
CREATE OR REPLACE FUNCTION private.visa_check(p text)
 RETURNS text
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare v text := private.visa_norm(p);
begin
  if v is not null and v !~ '^19[0-9]{8}$' then raise exception 'رقم التأشيرة غير صحيح: يبدأ بـ 19 ومكوّن من 10 أرقام' using hint = 'visa_format'; end if;
  return v;
end $function$
;
CREATE OR REPLACE FUNCTION private.visa_col_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if tg_op = 'INSERT' or new.visa is distinct from old.visa then new.visa := private.visa_check(new.visa); end if;
  return new;
end $function$
;
CREATE OR REPLACE FUNCTION private.visa_norm(p text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select nullif(regexp_replace(translate(coalesce(p,''),'٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹','01234567890123456789'), '\s', '', 'g'), '') $function$
;
CREATE OR REPLACE FUNCTION private.vstep(n integer)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select (array['الطلب','اختيار المرشحة','العقد في مساند','الفحص الطبي','التفييز','تصريح السفر','التذكرة','الوصول للمطار','الوصول للمكتب','تسليم العاملة للعميل'])[n + 1] $function$
;

-- ═══ المفاتيح والشروط ═══
alter table asayel_booking.audit add constraint audit_pkey PRIMARY KEY (id);
alter table asayel_booking.holds add constraint holds_pkey PRIMARY KEY (id);
alter table asayel_booking.holds add constraint holds_visa_check CHECK ((visa ~ '^[0-9]+$'::text));
alter table asayel_booking.medical_permissions add constraint medical_permissions_pkey PRIMARY KEY (employee);
alter table asayel_booking.medical add constraint medical_pkey PRIMARY KEY (order_id);
alter table asayel_booking.medical add constraint medical_stage_check CHECK ((stage = ANY (ARRAY['medical'::text, 'rejected'::text, 'visa'::text])));
alter table asayel_booking.permissions add constraint permissions_pkey PRIMARY KEY (employee);
alter table asayel_booking.profiles add constraint profiles_pkey PRIMARY KEY (passport);
alter table asayel_booking.rejected add constraint rejected_pkey PRIMARY KEY (order_id, passport);
alter table private.cust_sessions add constraint cust_sessions_pkey PRIMARY KEY (token_hash);
alter table private.shelter_sync_log add constraint shelter_sync_log_pkey PRIMARY KEY (at);
alter table public.acc_entries add constraint acc_entries_amount_check CHECK (((amount > (0)::numeric) AND (amount < (100000000)::numeric)));
alter table public.acc_entries add constraint acc_entries_cat_check CHECK ((char_length(cat) <= 60));
alter table public.acc_entries add constraint acc_entries_kind_check CHECK ((kind = ANY (ARRAY['in'::text, 'out'::text, 'coll'::text])));
alter table public.acc_entries add constraint acc_entries_note_check CHECK ((char_length(note) <= 200));
alter table public.acc_entries add constraint acc_entries_pkey PRIMARY KEY (id);
alter table public.acc_holders add constraint acc_holders_capital_check CHECK ((capital >= (0)::numeric));
alter table public.acc_holders add constraint acc_holders_name_check CHECK (((char_length(name) >= 2) AND (char_length(name) <= 80)));
alter table public.acc_holders add constraint acc_holders_pct_check CHECK (((pct > (0)::numeric) AND (pct <= (100)::numeric)));
alter table public.acc_holders add constraint acc_holders_pkey PRIMARY KEY (id);
alter table public.agent_entries_history add constraint agent_entries_history_pkey PRIMARY KEY (id);
alter table public.agent_entries add constraint agent_entries_amount_check CHECK (((amount > (0)::numeric) OR (pending AND (amount = (0)::numeric))));
alter table public.agent_entries add constraint agent_entries_cat_check CHECK ((cat = ANY (ARRAY['new'::text, 'exp'::text, 'named'::text, 'male'::text])));
alter table public.agent_entries add constraint agent_entries_kind_check CHECK ((kind = ANY (ARRAY['charge'::text, 'fee'::text, 'payment'::text, 'credit'::text, 'return'::text])));
alter table public.agent_entries add constraint agent_entries_method_check CHECK (((method IS NULL) OR (method = ANY (ARRAY['تحويل'::text, 'كاش'::text, 'أخرى'::text]))));
alter table public.agent_entries add constraint agent_entries_pkey PRIMARY KEY (id);
alter table public.agent_entries add constraint agent_entries_sar_amount_check CHECK (((sar_amount IS NULL) OR (sar_amount >= (0)::numeric)));
alter table public.agent_entries add constraint agent_entries_src_order_key UNIQUE (src_order);
alter table public.agent_entries add constraint agent_entries_src_req_key UNIQUE (src_req);
alter table public.agents add constraint agents_currency_check CHECK ((currency ~ '^[A-Z]{3}$'::text));
alter table public.agents add constraint agents_name_check CHECK (((length(TRIM(BOTH FROM name)) >= 2) AND (length(TRIM(BOTH FROM name)) <= 80)));
alter table public.agents add constraint agents_name_key UNIQUE (name);
alter table public.agents add constraint agents_pkey PRIMARY KEY (id);
alter table public.audit_log add constraint audit_log_pkey PRIMARY KEY (id);
alter table public.conversations add constraint conversations_kind_check CHECK ((kind = ANY (ARRAY['dm'::text, 'team'::text])));
alter table public.conversations add constraint conversations_pkey PRIMARY KEY (id);
alter table public.conversations add constraint dm_pair CHECK ((((kind = 'team'::text) AND (a IS NULL) AND (b IS NULL)) OR ((kind = 'dm'::text) AND (a IS NOT NULL) AND (b IS NOT NULL) AND (a < b))));
alter table public.conversations add constraint dm_unique UNIQUE (a, b);
alter table public.cust_accounts add constraint cust_accounts_dob_check CHECK (((dob IS NULL) OR (dob ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'::text)));
alter table public.cust_accounts add constraint cust_accounts_name_check CHECK (((char_length(name) >= 3) AND (char_length(name) <= 80)));
alter table public.cust_accounts add constraint cust_accounts_nid_check CHECK ((nid ~ '^[12][0-9]{9}$'::text));
alter table public.cust_accounts add constraint cust_accounts_nid_key UNIQUE (nid);
alter table public.cust_accounts add constraint cust_accounts_ph_check CHECK ((ph ~ '^05[0-9]{8}$'::text));
alter table public.cust_accounts add constraint cust_accounts_pkey PRIMARY KEY (ph);
alter table public.cust_accounts add constraint cust_accounts_profile_check CHECK ((pg_column_size(profile) < 8000));
alter table public.cust_requests add constraint cust_requests_data_check CHECK ((pg_column_size(data) < 6000));
alter table public.cust_requests add constraint cust_requests_kind_check CHECK ((kind = ANY (ARRAY['tafweed'::text, 'named'::text, 'corporate'::text])));
alter table public.cust_requests add constraint cust_requests_passport_path_check CHECK (((passport_path IS NULL) OR (char_length(passport_path) < 200)));
alter table public.cust_requests add constraint cust_requests_pkey PRIMARY KEY (id);
alter table public.cust_requests add constraint cust_requests_staff_note_check CHECK (((staff_note IS NULL) OR (char_length(staff_note) < 1000)));
alter table public.cust_requests add constraint cust_requests_status_check CHECK ((status = ANY (ARRAY['new'::text, 'contacted'::text, 'done'::text, 'cancelled'::text])));
alter table public.cvs add constraint cvs_co_check CHECK (((char_length(co) >= 2) AND (char_length(co) <= 40)));
alter table public.cvs add constraint cvs_n_check CHECK (((char_length(n) >= 2) AND (char_length(n) <= 80)));
alter table public.cvs add constraint cvs_pkey PRIMARY KEY (id);
alter table public.cvs add constraint cvs_rel_check CHECK (((rel IS NULL) OR (rel = ANY (ARRAY['مسلمة'::text, 'مسيحية'::text, 'غير مسلمة'::text]))));
alter table public.cvs add constraint cvs_sal_check CHECK ((sal >= (0)::numeric));
alter table public.hr_advances add constraint hr_advances_amount_check CHECK ((amount > (0)::numeric));
alter table public.hr_advances add constraint hr_advances_monthly_check CHECK ((monthly > (0)::numeric));
alter table public.hr_advances add constraint hr_advances_pkey PRIMARY KEY (id);
alter table public.hr_advances add constraint hr_advances_start_month_check CHECK ((start_month ~ '^\d{4}-\d{2}$'::text));
alter table public.hr_bonus_events add constraint hr_bonus_events_amount_check CHECK ((amount >= (0)::numeric));
alter table public.hr_bonus_events add constraint hr_bonus_events_month_check CHECK ((month ~ '^\d{4}-\d{2}$'::text));
alter table public.hr_bonus_events add constraint hr_bonus_events_pkey PRIMARY KEY (id);
alter table public.hr_bonus_events add constraint hr_bonus_events_source_check CHECK ((source = ANY (ARRAY['rent'::text, 'rec'::text, 'named'::text, 'tafweed'::text])));
alter table public.hr_bonus_events add constraint hr_bonus_events_source_ref_id_key UNIQUE (source, ref_id);
alter table public.hr_employees add constraint hr_employees_basic_check CHECK ((basic >= (0)::numeric));
alter table public.hr_employees add constraint hr_employees_gosi_cat_check CHECK ((gosi_cat = ANY (ARRAY['saudi_old'::text, 'saudi_new'::text, 'non_saudi'::text, 'none'::text])));
alter table public.hr_employees add constraint hr_employees_housing_check CHECK ((housing >= (0)::numeric));
alter table public.hr_employees add constraint hr_employees_name_check CHECK ((length(TRIM(BOTH FROM name)) > 0));
alter table public.hr_employees add constraint hr_employees_other_allow_check CHECK ((other_allow >= (0)::numeric));
alter table public.hr_employees add constraint hr_employees_pkey PRIMARY KEY (id);
alter table public.hr_employees add constraint hr_employees_transport_check CHECK ((transport >= (0)::numeric));
alter table public.hr_items add constraint hr_items_amount_check CHECK ((amount > (0)::numeric));
alter table public.hr_items add constraint hr_items_kind_check CHECK ((kind = ANY (ARRAY['incentive'::text, 'commission'::text, 'overtime'::text, 'absence'::text, 'deduction'::text])));
alter table public.hr_items add constraint hr_items_month_check CHECK ((month ~ '^\d{4}-\d{2}$'::text));
alter table public.hr_items add constraint hr_items_pkey PRIMARY KEY (id);
alter table public.hr_payroll_lines add constraint hr_payroll_lines_pkey PRIMARY KEY (payroll_id, emp_id);
alter table public.hr_payroll add constraint hr_payroll_month_check CHECK ((month ~ '^\d{4}-\d{2}$'::text));
alter table public.hr_payroll add constraint hr_payroll_month_key UNIQUE (month);
alter table public.hr_payroll add constraint hr_payroll_pkey PRIMARY KEY (id);
alter table public.hr_payroll add constraint hr_payroll_status_check CHECK ((status = ANY (ARRAY['approved'::text, 'paid'::text])));
alter table public.mandoobs add constraint mandoobs_city_check CHECK ((char_length(city) <= 60));
alter table public.mandoobs add constraint mandoobs_name_check CHECK (((char_length(name) >= 2) AND (char_length(name) <= 80)));
alter table public.mandoobs add constraint mandoobs_note_check CHECK ((char_length(note) <= 300));
alter table public.mandoobs add constraint mandoobs_phone_check CHECK ((phone ~ '^05[0-9]{8}$'::text));
alter table public.mandoobs add constraint mandoobs_pkey PRIMARY KEY (id);
alter table public.mandoobs add constraint mandoobs_spec_check CHECK ((char_length(spec) <= 80));
alter table public.mandoobs add constraint mandoobs_stars_check CHECK (((stars >= 0) AND (stars <= 5)));
alter table public.messages add constraint messages_body_check CHECK ((char_length(body) <= 4000));
alter table public.messages add constraint messages_pkey PRIMARY KEY (id);
alter table public.messages add constraint msg_not_empty CHECK (((char_length(body) > 0) OR (att_path IS NOT NULL)));
alter table public.notice_recipients add constraint notice_recipients_pkey PRIMARY KEY (notice_id, staff_id);
alter table public.notices add constraint notices_body_check CHECK (((length(body) >= 1) AND (length(body) <= 3000)));
alter table public.notices add constraint notices_pkey PRIMARY KEY (id);
alter table public.reads add constraint reads_pkey PRIMARY KEY (conv_id, user_id);
alter table public.rec_orders add constraint rec_orders_cust_due_check CHECK ((cust_due >= (0)::numeric));
alter table public.rec_orders add constraint rec_orders_cust_due_note_check CHECK ((char_length(cust_due_note) <= 200));
alter table public.rec_orders add constraint rec_orders_flight_city_chk CHECK (((flight_city IS NULL) OR (flight_city = ANY (ARRAY['الرياض'::text, 'جدة'::text, 'الدمام'::text, 'أبها'::text, 'نجران'::text]))));
alter table public.rec_orders add constraint rec_orders_pkey PRIMARY KEY (id);
alter table public.rec_orders add constraint rec_orders_receipt_method_chk CHECK (((receipt_method IS NULL) OR (receipt_method = ANY (ARRAY['delivery'::text, 'office'::text, 'sat'::text]))));
alter table public.rec_orders add constraint rec_orders_ref_key UNIQUE (ref);
alter table public.rec_orders add constraint rec_orders_stage_check CHECK (((stage >= 0) AND (stage <= 9)));
alter table public.rec_orders add constraint rec_orders_status_check CHECK ((status = ANY (ARRAY['new'::text, 'paid'::text, 'cancelled'::text])));
alter table public.removed_workers add constraint removed_workers_pkey PRIMARY KEY (worker, nat);
alter table public.rent_bookings add constraint rent_bookings_cust_nid_chk CHECK (((cust_nid IS NULL) OR (cust_nid ~ '^[12][0-9]{9}$'::text)));
alter table public.rent_bookings add constraint rent_bookings_dur_check CHECK ((dur = ANY (ARRAY['h'::text, 'd'::text, 'w'::text, 'm'::text])));
alter table public.rent_bookings add constraint rent_bookings_pkey PRIMARY KEY (id);
alter table public.rent_bookings add constraint rent_bookings_ref_key UNIQUE (ref);
alter table public.rent_bookings add constraint rent_bookings_status_check CHECK ((status = ANY (ARRAY['new'::text, 'approved'::text, 'active'::text, 'done'::text, 'cancelled'::text])));
alter table public.rent_workers add constraint rent_workers_age_check CHECK (((age >= 18) AND (age <= 70)));
alter table public.rent_workers add constraint rent_workers_name_check CHECK (((char_length(name) >= 2) AND (char_length(name) <= 60)));
alter table public.rent_workers add constraint rent_workers_pkey PRIMARY KEY (id);
alter table public.rent_workers add constraint rent_workers_rating_check CHECK (((rating >= (0)::numeric) AND (rating <= (5)::numeric)));
alter table public.rent_workers add constraint rent_workers_status_check CHECK ((status = ANY (ARRAY['available'::text, 'rented'::text, 'leave'::text, 'stopped'::text])));
alter table public.reviews add constraint reviews_comment_check CHECK (((char_length(comment) >= 3) AND (char_length(comment) <= 500)));
alter table public.reviews add constraint reviews_phone_key UNIQUE (phone);
alter table public.reviews add constraint reviews_pkey PRIMARY KEY (id);
alter table public.reviews add constraint reviews_rating_check CHECK (((rating >= 1) AND (rating <= 5)));
alter table public.shelter_attachments add constraint shelter_attachments_pkey PRIMARY KEY (id);
alter table public.shelter_legacy_warranty add constraint shelter_legacy_warranty_pkey PRIMARY KEY (id);
alter table public.shelter_residents add constraint shelter_residents_archive_kind_check CHECK ((archive_kind = ANY (ARRAY['inside'::text, 'outside'::text, 'returned'::text, 'transferred'::text])));
alter table public.shelter_residents add constraint shelter_residents_floot_slot_key UNIQUE (floot_slot);
alter table public.shelter_residents add constraint shelter_residents_pkey PRIMARY KEY (slot);
alter table public.site_settings add constraint site_settings_key_check CHECK ((key ~ '^[a-z_]{2,40}$'::text));
alter table public.site_settings add constraint site_settings_pkey PRIMARY KEY (key);
alter table public.site_settings add constraint site_settings_value_check CHECK ((pg_column_size(value) < 20000));
alter table public.staff add constraint staff_chat_check CHECK ((chat = ANY (ARRAY['full'::text, 'view'::text, 'none'::text])));
alter table public.staff add constraint staff_name_key UNIQUE (name);
alter table public.staff add constraint staff_pkey PRIMARY KEY (id);
alter table public.staff add constraint staff_username_key UNIQUE (username);
alter table public.tafweed_sheet add constraint tafweed_sheet_pkey PRIMARY KEY (id);
alter table public.tafweed_sheet add constraint tafweed_sheet_req_id_key UNIQUE (req_id);

-- ═══ الروابط بين الجداول ═══
alter table asayel_booking.audit add constraint audit_booking_fkey FOREIGN KEY (booking) REFERENCES asayel_booking.holds(id);
alter table asayel_booking.medical_permissions add constraint medical_permissions_employee_fkey FOREIGN KEY (employee) REFERENCES staff(id) ON DELETE CASCADE;
alter table asayel_booking.medical add constraint medical_order_id_fkey FOREIGN KEY (order_id) REFERENCES rec_orders(id);
alter table asayel_booking.permissions add constraint permissions_employee_fkey FOREIGN KEY (employee) REFERENCES staff(id) ON DELETE CASCADE;
alter table asayel_booking.rejected add constraint rejected_order_id_fkey FOREIGN KEY (order_id) REFERENCES rec_orders(id);
alter table private.cust_sessions add constraint cust_sessions_ph_fkey FOREIGN KEY (ph) REFERENCES cust_accounts(ph) ON DELETE CASCADE;
alter table public.acc_entries add constraint acc_entries_order_id_fkey FOREIGN KEY (order_id) REFERENCES rec_orders(id) ON DELETE SET NULL;
alter table public.agent_entries add constraint agent_entries_agent_id_fkey FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE RESTRICT;
alter table public.agent_entries add constraint agent_entries_ref_entry_fkey FOREIGN KEY (ref_entry) REFERENCES agent_entries(id);
alter table public.agent_entries add constraint agent_entries_src_order_fkey FOREIGN KEY (src_order) REFERENCES rec_orders(id) ON DELETE SET NULL;
alter table public.conversations add constraint conversations_a_fkey FOREIGN KEY (a) REFERENCES staff(id) ON DELETE CASCADE;
alter table public.conversations add constraint conversations_b_fkey FOREIGN KEY (b) REFERENCES staff(id) ON DELETE CASCADE;
alter table public.cust_requests add constraint cust_requests_handled_by_fkey FOREIGN KEY (handled_by) REFERENCES staff(id) ON DELETE SET NULL;
alter table public.hr_advances add constraint hr_advances_emp_id_fkey FOREIGN KEY (emp_id) REFERENCES hr_employees(id);
alter table public.hr_bonus_events add constraint hr_bonus_events_emp_id_fkey FOREIGN KEY (emp_id) REFERENCES hr_employees(id);
alter table public.hr_bonus_events add constraint hr_bonus_events_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE SET NULL;
alter table public.hr_employees add constraint hr_employees_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE SET NULL;
alter table public.hr_items add constraint hr_items_emp_id_fkey FOREIGN KEY (emp_id) REFERENCES hr_employees(id);
alter table public.hr_payroll_lines add constraint hr_payroll_lines_emp_id_fkey FOREIGN KEY (emp_id) REFERENCES hr_employees(id);
alter table public.hr_payroll_lines add constraint hr_payroll_lines_payroll_id_fkey FOREIGN KEY (payroll_id) REFERENCES hr_payroll(id) ON DELETE CASCADE;
alter table public.messages add constraint messages_conv_id_fkey FOREIGN KEY (conv_id) REFERENCES conversations(id) ON DELETE CASCADE;
alter table public.messages add constraint messages_sender_fkey FOREIGN KEY (sender) REFERENCES staff(id) ON DELETE CASCADE;
alter table public.notice_recipients add constraint notice_recipients_notice_id_fkey FOREIGN KEY (notice_id) REFERENCES notices(id) ON DELETE CASCADE;
alter table public.reads add constraint reads_conv_id_fkey FOREIGN KEY (conv_id) REFERENCES conversations(id) ON DELETE CASCADE;
alter table public.reads add constraint reads_user_id_fkey FOREIGN KEY (user_id) REFERENCES staff(id) ON DELETE CASCADE;
alter table public.rec_orders add constraint rec_orders_src_req_fkey FOREIGN KEY (src_req) REFERENCES cust_requests(id) ON DELETE SET NULL;
alter table public.rent_bookings add constraint rent_bookings_worker_id_fkey FOREIGN KEY (worker_id) REFERENCES rent_workers(id) ON DELETE SET NULL;
alter table public.shelter_attachments add constraint shelter_attachments_resident_slot_fkey FOREIGN KEY (resident_slot) REFERENCES shelter_residents(slot) ON DELETE CASCADE;
alter table public.staff add constraint staff_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.tafweed_sheet add constraint tafweed_sheet_req_id_fkey FOREIGN KEY (req_id) REFERENCES cust_requests(id) ON DELETE SET NULL;

-- ═══ الفهارس ═══
CREATE INDEX acc_entries_at_idx ON public.acc_entries USING btree (at);
CREATE INDEX agent_entries_agent_idx ON public.agent_entries USING btree (agent_id, entry_date);
CREATE UNIQUE INDEX conversations_one_team ON public.conversations USING btree (kind) WHERE (kind = 'team'::text);
CREATE INDEX cust_requests_time ON public.cust_requests USING btree (created_at DESC);
CREATE INDEX cust_sessions_ph ON private.cust_sessions USING btree (ph);
CREATE UNIQUE INDEX cvs_pp_uniq ON public.cvs USING btree (upper(pp)) WHERE ((pp IS NOT NULL) AND (pp <> ''::text));
CREATE INDEX holds_worker_nationality_expires_idx ON asayel_booking.holds USING btree (worker, nationality, expires);
CREATE INDEX hr_advances_emp_id_idx ON public.hr_advances USING btree (emp_id);
CREATE INDEX hr_bonus_events_month_idx ON public.hr_bonus_events USING btree (month);
CREATE INDEX hr_bonus_events_staff_id_idx ON public.hr_bonus_events USING btree (staff_id);
CREATE INDEX hr_items_emp_id_month_idx ON public.hr_items USING btree (emp_id, month);
CREATE INDEX hr_payroll_lines_emp_id_idx ON public.hr_payroll_lines USING btree (emp_id);
CREATE INDEX messages_conv_time ON public.messages USING btree (conv_id, created_at);
CREATE INDEX messages_sender ON public.messages USING btree (sender);
CREATE INDEX notice_recipients_staff ON public.notice_recipients USING btree (staff_id, read_at);
CREATE INDEX reads_user ON public.reads USING btree (user_id);
CREATE UNIQUE INDEX rec_orders_src_req_uq ON public.rec_orders USING btree (src_req) WHERE (src_req IS NOT NULL);
CREATE INDEX rent_bookings_worker_dates ON public.rent_bookings USING btree (worker_id, start_date, end_date);
CREATE INDEX shelter_residents_passport ON public.shelter_residents USING btree (regexp_replace(upper((record ->> 'passport'::text)), '[[:space:]]'::text, ''::text, 'g'::text));

-- ═══ المشغّلات ═══
CREATE TRIGGER agent_entries_audit BEFORE UPDATE ON public.agent_entries FOR EACH ROW EXECUTE FUNCTION private.agent_entries_audit();
CREATE TRIGGER agent_fill_pending AFTER UPDATE OF rates, male_rates ON public.agents FOR EACH ROW EXECUTE FUNCTION private.agent_fill_pending();
CREATE TRIGGER agent_req_cust BEFORE INSERT OR UPDATE ON public.agent_entries FOR EACH ROW EXECUTE FUNCTION private.agent_req_cust();
CREATE TRIGGER creq_guard BEFORE UPDATE ON public.cust_requests FOR EACH ROW EXECUTE FUNCTION private.creq_guard();
CREATE TRIGGER guard_recruitment_order BEFORE INSERT OR UPDATE OF worker_name, nat, worker_passport, visa, status ON public.rec_orders FOR EACH ROW EXECUTE FUNCTION asayel_booking.guard_order();
CREATE TRIGGER hold_linked_sync AFTER UPDATE OF linked_at ON asayel_booking.holds FOR EACH ROW EXECUTE FUNCTION private.hold_linked_sync();
CREATE TRIGGER hr_be_lock BEFORE UPDATE ON public.hr_bonus_events FOR EACH ROW EXECUTE FUNCTION private.hr_be_lock();
CREATE TRIGGER hr_bonus AFTER UPDATE OF status ON public.rec_orders FOR EACH ROW EXECUTE FUNCTION private.hr_bonus_trg();
CREATE TRIGGER hr_bonus AFTER UPDATE OF status ON public.rent_bookings FOR EACH ROW EXECUTE FUNCTION private.hr_bonus_trg();
CREATE TRIGGER hr_bonus AFTER UPDATE OF status ON public.cust_requests FOR EACH ROW EXECUTE FUNCTION private.hr_bonus_trg();
CREATE TRIGGER hr_emp_link AFTER INSERT OR UPDATE OF staff_id ON public.hr_employees FOR EACH ROW EXECUTE FUNCTION private.hr_emp_link();
CREATE TRIGGER hr_emp_touch BEFORE UPDATE ON public.hr_employees FOR EACH ROW EXECUTE FUNCTION private.hr_touch();
CREATE TRIGGER hr_items_lock BEFORE INSERT OR UPDATE ON public.hr_items FOR EACH ROW EXECUTE FUNCTION private.hr_lock();
CREATE TRIGGER hr_name_to_staff AFTER UPDATE OF name ON public.hr_employees FOR EACH ROW EXECUTE FUNCTION private.hr_name_to_staff();
CREATE TRIGGER named_to_agent AFTER INSERT OR UPDATE OF pricing, status, track, data ON public.cust_requests FOR EACH ROW EXECUTE FUNCTION private.named_to_agent();
CREATE TRIGGER rec_dates BEFORE UPDATE OF stage ON public.rec_orders FOR EACH ROW EXECUTE FUNCTION private.rec_dates();
CREATE TRIGGER rec_to_agent AFTER UPDATE OF stage, status ON public.rec_orders FOR EACH ROW EXECUTE FUNCTION private.rec_to_agent();
CREATE TRIGGER recorder_guard BEFORE UPDATE ON public.rec_orders FOR EACH ROW EXECUTE FUNCTION private.recorder_guard();
CREATE TRIGGER staff_perm_sync BEFORE UPDATE ON public.staff FOR EACH ROW EXECUTE FUNCTION private.staff_perm_sync();
CREATE TRIGGER staff_perm_tables AFTER INSERT OR UPDATE OF perms ON public.staff FOR EACH ROW EXECUTE FUNCTION private.staff_perm_tables();
CREATE TRIGGER staff_to_hr AFTER INSERT OR UPDATE OF name ON public.staff FOR EACH ROW EXECUTE FUNCTION private.staff_to_hr();
CREATE TRIGGER visa_format BEFORE INSERT OR UPDATE OF visa ON public.agent_entries FOR EACH ROW EXECUTE FUNCTION private.visa_col_guard();
CREATE TRIGGER visa_format BEFORE INSERT OR UPDATE OF visa ON public.tafweed_sheet FOR EACH ROW EXECUTE FUNCTION private.visa_col_guard();
CREATE TRIGGER visa_format BEFORE INSERT OR UPDATE OF data ON public.cust_requests FOR EACH ROW EXECUTE FUNCTION private.creq_visa_guard();
CREATE TRIGGER visa_format BEFORE INSERT OR UPDATE OF visa ON asayel_booking.holds FOR EACH ROW EXECUTE FUNCTION private.hold_visa_guard();

-- ═══ تفعيل حماية الصفوف ═══
alter table public.acc_entries enable row level security;
alter table public.acc_holders enable row level security;
alter table public.agent_entries enable row level security;
alter table public.agent_entries_history enable row level security;
alter table public.agents enable row level security;
alter table public.audit_log enable row level security;
alter table public.conversations enable row level security;
alter table public.cust_accounts enable row level security;
alter table public.cust_requests enable row level security;
alter table public.cvs enable row level security;
alter table public.hr_advances enable row level security;
alter table public.hr_bonus_events enable row level security;
alter table public.hr_employees enable row level security;
alter table public.hr_items enable row level security;
alter table public.hr_payroll enable row level security;
alter table public.hr_payroll_lines enable row level security;
alter table public.mandoobs enable row level security;
alter table public.messages enable row level security;
alter table public.notice_recipients enable row level security;
alter table public.notices enable row level security;
alter table public.reads enable row level security;
alter table public.rec_orders enable row level security;
alter table public.removed_workers enable row level security;
alter table public.rent_bookings enable row level security;
alter table public.rent_workers enable row level security;
alter table public.reviews enable row level security;
alter table public.shelter_attachments enable row level security;
alter table public.shelter_legacy_warranty enable row level security;
alter table public.shelter_residents enable row level security;
alter table public.site_settings enable row level security;
alter table public.staff enable row level security;
alter table public.tafweed_sheet enable row level security;

-- ═══ سياسات الوصول (الجداول والتخزين) ═══
create policy aeh_mgr_select on public.agent_entries_history as PERMISSIVE for SELECT to authenticated using (( SELECT private.can_stage('ag_admin'::text) AS can_stage));
create policy ae_mgr_update on public.agent_entries as PERMISSIVE for UPDATE to authenticated using (( SELECT private.can_stage('ag_admin'::text) AS can_stage)) with check (( SELECT private.can_stage('ag_admin'::text) AS can_stage));
create policy ae_staff_insert on public.agent_entries as PERMISSIVE for INSERT to authenticated with check (((void = false) AND (( SELECT private.can_stage('ag_entry'::text) AS can_stage) OR ((kind = 'charge'::text) AND ( SELECT private.can_stage('v2'::text) AS can_stage)))));
create policy ae_staff_select on public.agent_entries as PERMISSIVE for SELECT to authenticated using (( SELECT private.is_staff() AS is_staff));
create policy ag_mgr_insert on public.agents as PERMISSIVE for INSERT to authenticated with check (( SELECT private.can_stage('ag_admin'::text) AS can_stage));
create policy ag_mgr_update on public.agents as PERMISSIVE for UPDATE to authenticated using (( SELECT private.can_stage('ag_admin'::text) AS can_stage)) with check (( SELECT private.can_stage('ag_admin'::text) AS can_stage));
create policy ag_staff_select on public.agents as PERMISSIVE for SELECT to authenticated using (( SELECT private.is_staff() AS is_staff));
create policy audit_sel on public.audit_log as PERMISSIVE for SELECT to authenticated using (( SELECT private.can_stage('audit'::text) AS can_stage));
create policy conv_select on public.conversations as PERMISSIVE for SELECT to authenticated using (private.is_member(id));
create policy creq_insert on public.cust_requests as PERMISSIVE for INSERT to anon, authenticated with check (((status = 'new'::text) AND (handled_by IS NULL) AND (staff_note IS NULL) AND (pricing IS NULL) AND (track IS NULL)));
create policy creq_staff_select on public.cust_requests as PERMISSIVE for SELECT to authenticated using (( SELECT private.is_staff() AS is_staff));
create policy creq_staff_update on public.cust_requests as PERMISSIVE for UPDATE to authenticated using (( SELECT private.is_staff() AS is_staff)) with check (( SELECT private.is_staff() AS is_staff));
create policy cvs_del on public.cvs as PERMISSIVE for DELETE to authenticated using (( SELECT private.can_stage('cv_delete'::text) AS can_stage));
create policy cvs_edit on public.cvs as PERMISSIVE for UPDATE to authenticated using ((( SELECT private.can_stage('cv_edit'::text) AS can_stage) OR ( SELECT private.is_manager() AS is_manager))) with check ((( SELECT private.can_stage('cv_edit'::text) AS can_stage) OR ( SELECT private.is_manager() AS is_manager)));
create policy cvs_staff_add on public.cvs as PERMISSIVE for INSERT to authenticated with check (( SELECT private.is_staff() AS is_staff));
create policy cvs_staff_read on public.cvs as PERMISSIVE for SELECT to authenticated using (( SELECT private.is_staff() AS is_staff));
create policy hr_adv_ins on public.hr_advances as PERMISSIVE for INSERT to authenticated with check (( SELECT private.can_payroll() AS can_payroll));
create policy hr_adv_sel on public.hr_advances as PERMISSIVE for SELECT to authenticated using (( SELECT private.can_payroll() AS can_payroll));
create policy hr_adv_upd on public.hr_advances as PERMISSIVE for UPDATE to authenticated using (( SELECT private.can_payroll() AS can_payroll)) with check (( SELECT private.can_payroll() AS can_payroll));
create policy hr_be_sel on public.hr_bonus_events as PERMISSIVE for SELECT to authenticated using (( SELECT private.can_payroll() AS can_payroll));
create policy hr_be_upd on public.hr_bonus_events as PERMISSIVE for UPDATE to authenticated using (( SELECT private.can_payroll() AS can_payroll)) with check (( SELECT private.can_payroll() AS can_payroll));
create policy hr_emp_ins on public.hr_employees as PERMISSIVE for INSERT to authenticated with check (( SELECT private.can_payroll() AS can_payroll));
create policy hr_emp_sel on public.hr_employees as PERMISSIVE for SELECT to authenticated using (( SELECT private.can_payroll() AS can_payroll));
create policy hr_emp_upd on public.hr_employees as PERMISSIVE for UPDATE to authenticated using (( SELECT private.can_payroll() AS can_payroll)) with check (( SELECT private.can_payroll() AS can_payroll));
create policy hr_it_ins on public.hr_items as PERMISSIVE for INSERT to authenticated with check (( SELECT private.can_payroll() AS can_payroll));
create policy hr_it_sel on public.hr_items as PERMISSIVE for SELECT to authenticated using (( SELECT private.can_payroll() AS can_payroll));
create policy hr_it_upd on public.hr_items as PERMISSIVE for UPDATE to authenticated using (( SELECT private.can_payroll() AS can_payroll)) with check (( SELECT private.can_payroll() AS can_payroll));
create policy hr_ln_ins on public.hr_payroll_lines as PERMISSIVE for INSERT to authenticated with check ((( SELECT private.is_manager() AS is_manager) AND (EXISTS ( SELECT 1
   FROM hr_payroll p
  WHERE ((p.id = hr_payroll_lines.payroll_id) AND (p.status = 'approved'::text))))));
create policy hr_ln_sel on public.hr_payroll_lines as PERMISSIVE for SELECT to authenticated using (( SELECT private.can_payroll() AS can_payroll));
create policy hr_pay_del on public.hr_payroll as PERMISSIVE for DELETE to authenticated using ((( SELECT private.is_manager() AS is_manager) AND (status = 'approved'::text)));
create policy hr_pay_ins on public.hr_payroll as PERMISSIVE for INSERT to authenticated with check (( SELECT private.is_manager() AS is_manager));
create policy hr_pay_sel on public.hr_payroll as PERMISSIVE for SELECT to authenticated using (( SELECT private.can_payroll() AS can_payroll));
create policy hr_pay_upd on public.hr_payroll as PERMISSIVE for UPDATE to authenticated using (( SELECT private.can_payroll() AS can_payroll)) with check (( SELECT private.can_payroll() AS can_payroll));
create policy msg_insert on public.messages as PERMISSIVE for INSERT to authenticated with check (((sender = ( SELECT auth.uid() AS uid)) AND (hidden_at IS NULL) AND private.is_member(conv_id) AND ((private.conv_kind(conv_id) = 'dm'::text) OR (( SELECT private.my_chat() AS my_chat) = 'full'::text))));
create policy msg_select on public.messages as PERMISSIVE for SELECT to authenticated using ((private.is_member(conv_id) AND ((hidden_at IS NULL) OR (private.conv_kind(conv_id) = 'dm'::text) OR ( SELECT private.my_archive() AS my_archive))));
create policy reads_insert on public.reads as PERMISSIVE for INSERT to authenticated with check (((user_id = ( SELECT auth.uid() AS uid)) AND private.is_member(conv_id)));
create policy reads_select on public.reads as PERMISSIVE for SELECT to authenticated using ((user_id = ( SELECT auth.uid() AS uid)));
create policy reads_update on public.reads as PERMISSIVE for UPDATE to authenticated using ((user_id = ( SELECT auth.uid() AS uid))) with check (((user_id = ( SELECT auth.uid() AS uid)) AND private.is_member(conv_id)));
create policy ro_staff_read on public.rec_orders as PERMISSIVE for SELECT to authenticated using (( SELECT private.is_staff() AS is_staff));
create policy ro_staff_update on public.rec_orders as PERMISSIVE for UPDATE to authenticated using (( SELECT private.is_staff() AS is_staff)) with check (( SELECT private.is_staff() AS is_staff));
create policy rmw_read on public.removed_workers as PERMISSIVE for SELECT to anon, authenticated using (true);
create policy rb_staff_read on public.rent_bookings as PERMISSIVE for SELECT to authenticated using (( SELECT private.is_staff() AS is_staff));
create policy rb_staff_update on public.rent_bookings as PERMISSIVE for UPDATE to authenticated using (( SELECT private.can_stage('rent_ok'::text) AS can_stage)) with check (( SELECT private.can_stage('rent_ok'::text) AS can_stage));
create policy rw_public_read on public.rent_workers as PERMISSIVE for SELECT to public using (((status = ANY (ARRAY['available'::text, 'rented'::text])) OR ( SELECT private.is_staff() AS is_staff)));
create policy rw_staff_delete on public.rent_workers as PERMISSIVE for DELETE to authenticated using (( SELECT private.can_stage('rent_workers'::text) AS can_stage));
create policy rw_staff_insert on public.rent_workers as PERMISSIVE for INSERT to authenticated with check (( SELECT private.can_stage('rent_workers'::text) AS can_stage));
create policy rw_staff_update on public.rent_workers as PERMISSIVE for UPDATE to authenticated using ((( SELECT private.can_stage('rent_workers'::text) AS can_stage) OR ( SELECT private.can_stage('rent_ok'::text) AS can_stage))) with check ((( SELECT private.can_stage('rent_workers'::text) AS can_stage) OR ( SELECT private.can_stage('rent_ok'::text) AS can_stage)));
create policy sh_att_read on public.shelter_attachments as PERMISSIVE for SELECT to authenticated using (( SELECT private.sh_can('view'::text) AS sh_can));
create policy sh_legacy_read on public.shelter_legacy_warranty as PERMISSIVE for SELECT to authenticated using (( SELECT private.sh_can('view'::text) AS sh_can));
create policy sh_read on public.shelter_residents as PERMISSIVE for SELECT to authenticated using (( SELECT private.sh_can('view'::text) AS sh_can));
create policy sset_mgr_insert on public.site_settings as PERMISSIVE for INSERT to authenticated with check ((( SELECT private.is_manager() AS is_manager) OR ((key = 'rec_prices'::text) AND ( SELECT private.can_stage('set_rec_prices'::text) AS can_stage)) OR ((key = ANY (ARRAY['tafweed'::text, 'policy'::text, 'faq'::text])) AND ( SELECT private.can_stage('set_policy'::text) AS can_stage)) OR ((key = 'named_cfg'::text) AND (( SELECT private.can_stage('set_named'::text) AS can_stage) OR ( SELECT private.can_stage('ag_admin'::text) AS can_stage))) OR ((key = 'rent_prices'::text) AND ( SELECT private.can_stage('set_rent_prices'::text) AS can_stage)) OR ((key = 'payroll_cfg'::text) AND ( SELECT private.can_stage('hr_rates'::text) AS can_stage))));
create policy sset_mgr_write on public.site_settings as PERMISSIVE for UPDATE to authenticated using ((( SELECT private.is_manager() AS is_manager) OR ((key = 'rec_prices'::text) AND ( SELECT private.can_stage('set_rec_prices'::text) AS can_stage)) OR ((key = ANY (ARRAY['tafweed'::text, 'policy'::text, 'faq'::text])) AND ( SELECT private.can_stage('set_policy'::text) AS can_stage)) OR ((key = 'named_cfg'::text) AND (( SELECT private.can_stage('set_named'::text) AS can_stage) OR ( SELECT private.can_stage('ag_admin'::text) AS can_stage))) OR ((key = 'rent_prices'::text) AND ( SELECT private.can_stage('set_rent_prices'::text) AS can_stage)) OR ((key = 'payroll_cfg'::text) AND ( SELECT private.can_stage('hr_rates'::text) AS can_stage)))) with check ((( SELECT private.is_manager() AS is_manager) OR ((key = 'rec_prices'::text) AND ( SELECT private.can_stage('set_rec_prices'::text) AS can_stage)) OR ((key = ANY (ARRAY['tafweed'::text, 'policy'::text, 'faq'::text])) AND ( SELECT private.can_stage('set_policy'::text) AS can_stage)) OR ((key = 'named_cfg'::text) AND (( SELECT private.can_stage('set_named'::text) AS can_stage) OR ( SELECT private.can_stage('ag_admin'::text) AS can_stage))) OR ((key = 'rent_prices'::text) AND ( SELECT private.can_stage('set_rent_prices'::text) AS can_stage)) OR ((key = 'payroll_cfg'::text) AND ( SELECT private.can_stage('hr_rates'::text) AS can_stage))));
create policy sset_read on public.site_settings as PERMISSIVE for SELECT to anon, authenticated using (true);
create policy staff_select on public.staff as PERMISSIVE for SELECT to authenticated using (((id = ( SELECT auth.uid() AS uid)) OR ((chat <> 'none'::text) AND (( SELECT private.my_chat() AS my_chat) <> 'none'::text))));
create policy staff_update_mgr on public.staff as PERMISSIVE for UPDATE to authenticated using (( SELECT private.is_manager() AS is_manager)) with check (( SELECT private.is_manager() AS is_manager));
create policy tsh_staff_delete on public.tafweed_sheet as PERMISSIVE for DELETE to authenticated using (( SELECT private.can_stage('taf_edit'::text) AS can_stage));
create policy tsh_staff_insert on public.tafweed_sheet as PERMISSIVE for INSERT to authenticated with check ((( SELECT private.can_stage('taf_edit'::text) AS can_stage) OR ( SELECT private.can_stage('nm_paid'::text) AS can_stage)));
create policy tsh_staff_select on public.tafweed_sheet as PERMISSIVE for SELECT to authenticated using (( SELECT private.is_staff() AS is_staff));
create policy tsh_staff_update on public.tafweed_sheet as PERMISSIVE for UPDATE to authenticated using ((( SELECT private.can_stage('taf_edit'::text) AS can_stage) OR ( SELECT private.can_stage('nm_paid'::text) AS can_stage))) with check ((( SELECT private.can_stage('taf_edit'::text) AS can_stage) OR ( SELECT private.can_stage('nm_paid'::text) AS can_stage)));
create policy agentdocs_staff_insert on storage.objects as PERMISSIVE for INSERT to authenticated with check (((bucket_id = 'agentdocs'::text) AND ( SELECT private.is_staff() AS is_staff)));
create policy agentdocs_staff_select on storage.objects as PERMISSIVE for SELECT to authenticated using (((bucket_id = 'agentdocs'::text) AND ( SELECT private.is_staff() AS is_staff)));
create policy chat_obj_read on storage.objects as PERMISSIVE for SELECT to authenticated using (((bucket_id = 'chat'::text) AND private.is_member(private.path_conv(name))));
create policy chat_obj_write on storage.objects as PERMISSIVE for INSERT to authenticated with check (((bucket_id = 'chat'::text) AND private.is_member(private.path_conv(name)) AND ((private.conv_kind(private.path_conv(name)) = 'dm'::text) OR (private.my_chat() = 'full'::text))));
create policy cvs_files_add on storage.objects as PERMISSIVE for INSERT to authenticated with check (((bucket_id = 'cvs'::text) AND ( SELECT private.is_staff() AS is_staff)));
create policy cvs_files_del on storage.objects as PERMISSIVE for DELETE to authenticated using (((bucket_id = 'cvs'::text) AND ( SELECT private.can_stage('cv_delete'::text) AS can_stage)));
create policy cvs_files_edit on storage.objects as PERMISSIVE for UPDATE to authenticated using (((bucket_id = 'cvs'::text) AND (( SELECT private.can_stage('cv_edit'::text) AS can_stage) OR ( SELECT private.is_manager() AS is_manager))));
create policy cvs_files_staff_list on storage.objects as PERMISSIVE for SELECT to authenticated using (((bucket_id = 'cvs'::text) AND ( SELECT private.is_staff() AS is_staff)));
create policy nt_files_delete on storage.objects as PERMISSIVE for DELETE to authenticated using (((bucket_id = 'notices'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text) AND (NOT (EXISTS ( SELECT 1
   FROM notices n
  WHERE (n.media @> jsonb_build_array(jsonb_build_object('path', objects.name))))))));
create policy nt_files_read on storage.objects as PERMISSIVE for SELECT to authenticated using (((bucket_id = 'notices'::text) AND (((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text) OR (EXISTS ( SELECT 1
   FROM (notices n
     JOIN notice_recipients r ON ((r.notice_id = n.id)))
  WHERE ((r.staff_id = ( SELECT auth.uid() AS uid)) AND (n.media @> jsonb_build_array(jsonb_build_object('path', objects.name)))))))));
create policy nt_files_write on storage.objects as PERMISSIVE for INSERT to authenticated with check (((bucket_id = 'notices'::text) AND ( SELECT private.nt_can_send() AS nt_can_send) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text)));
create policy sh_files_read on storage.objects as PERMISSIVE for SELECT to authenticated using (((bucket_id = 'shelter'::text) AND ( SELECT private.sh_can('view'::text) AS sh_can)));
create policy sh_files_sync on storage.objects as PERMISSIVE for INSERT to authenticated with check (((bucket_id = 'shelter'::text) AND (auth.uid() = ( SELECT private.sh_sync_uid() AS sh_sync_uid))));
create policy site_mgr_insert on storage.objects as PERMISSIVE for INSERT to authenticated with check (((bucket_id = 'site'::text) AND ( SELECT private.is_manager() AS is_manager)));
create policy site_mgr_select on storage.objects as PERMISSIVE for SELECT to authenticated using (((bucket_id = 'site'::text) AND ( SELECT private.is_manager() AS is_manager)));
create policy site_mgr_update on storage.objects as PERMISSIVE for UPDATE to authenticated using (((bucket_id = 'site'::text) AND ( SELECT private.is_manager() AS is_manager))) with check (((bucket_id = 'site'::text) AND ( SELECT private.is_manager() AS is_manager)));
create policy sreq_staff_read on storage.objects as PERMISSIVE for SELECT to authenticated using (((bucket_id = 'sreq'::text) AND ( SELECT private.is_staff() AS is_staff)));
create policy sreq_upload on storage.objects as PERMISSIVE for INSERT to anon, authenticated with check (((bucket_id = 'sreq'::text) AND (name ~ '^[0-9a-f-]{36}/passport\.(jpg|jpeg|png|webp|heic|pdf)$'::text)));

-- ═══ صلاحيات المخططات ═══
grant usage on schema private to authenticated;
grant usage on schema private to anon;

-- ═══ صلاحيات الجداول ═══
revoke all on table asayel_booking.audit from anon, authenticated, service_role;
revoke all on table asayel_booking.holds from anon, authenticated, service_role;
revoke all on table asayel_booking.medical from anon, authenticated, service_role;
revoke all on table asayel_booking.medical_permissions from anon, authenticated, service_role;
revoke all on table asayel_booking.permissions from anon, authenticated, service_role;
revoke all on table asayel_booking.profiles from anon, authenticated, service_role;
revoke all on table asayel_booking.rejected from anon, authenticated, service_role;
revoke all on table private.cust_sessions from anon, authenticated, service_role;
revoke all on table private.shelter_sync_log from anon, authenticated, service_role;
revoke all on table public.acc_entries from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.acc_entries to service_role;
revoke all on table public.acc_holders from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.acc_holders to service_role;
revoke all on table public.agent_entries from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.agent_entries to service_role; grant insert, select, update, truncate, references, trigger, maintain on table public.agent_entries to authenticated;
revoke all on table public.agent_entries_history from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.agent_entries_history to service_role; grant insert, select, update, truncate, references, trigger, maintain on table public.agent_entries_history to authenticated;
revoke all on table public.agents from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.agents to service_role; grant insert, select, update, truncate, references, trigger, maintain on table public.agents to authenticated;
revoke all on table public.audit_log from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.audit_log to service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.audit_log to authenticated; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.audit_log to anon;
revoke all on table public.conversations from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.conversations to service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.conversations to authenticated; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.conversations to anon;
revoke all on table public.cust_accounts from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.cust_accounts to service_role;
revoke all on table public.cust_requests from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.cust_requests to service_role; grant insert, select, delete, truncate, references, trigger, maintain on table public.cust_requests to authenticated; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.cust_requests to anon;
revoke all on table public.cvs from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.cvs to service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.cvs to authenticated; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.cvs to anon;
revoke all on table public.hr_advances from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.hr_advances to service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.hr_advances to authenticated; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.hr_advances to anon;
revoke all on table public.hr_bonus_events from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.hr_bonus_events to service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.hr_bonus_events to authenticated; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.hr_bonus_events to anon;
revoke all on table public.hr_employees from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.hr_employees to service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.hr_employees to authenticated; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.hr_employees to anon;
revoke all on table public.hr_items from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.hr_items to service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.hr_items to authenticated; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.hr_items to anon;
revoke all on table public.hr_payroll from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.hr_payroll to service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.hr_payroll to authenticated; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.hr_payroll to anon;
revoke all on table public.hr_payroll_lines from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.hr_payroll_lines to service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.hr_payroll_lines to authenticated; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.hr_payroll_lines to anon;
revoke all on table public.mandoobs from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.mandoobs to service_role;
revoke all on table public.messages from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.messages to service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.messages to authenticated; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.messages to anon;
revoke all on table public.notice_recipients from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.notice_recipients to service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.notice_recipients to authenticated; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.notice_recipients to anon;
revoke all on table public.notices from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.notices to service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.notices to authenticated; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.notices to anon;
revoke all on table public.reads from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.reads to service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.reads to authenticated; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.reads to anon;
revoke all on table public.rec_orders from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.rec_orders to service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.rec_orders to authenticated; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.rec_orders to anon;
revoke all on table public.removed_workers from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.removed_workers to service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.removed_workers to authenticated; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.removed_workers to anon;
revoke all on table public.rent_bookings from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.rent_bookings to service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.rent_bookings to authenticated; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.rent_bookings to anon;
revoke all on table public.rent_workers from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.rent_workers to service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.rent_workers to authenticated; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.rent_workers to anon;
revoke all on table public.reviews from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.reviews to service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.reviews to authenticated; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.reviews to anon;
revoke all on table public.shelter_attachments from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.shelter_attachments to service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.shelter_attachments to authenticated; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.shelter_attachments to anon;
revoke all on table public.shelter_legacy_warranty from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.shelter_legacy_warranty to service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.shelter_legacy_warranty to authenticated; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.shelter_legacy_warranty to anon;
revoke all on table public.shelter_residents from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.shelter_residents to service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.shelter_residents to authenticated; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.shelter_residents to anon;
revoke all on table public.site_settings from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.site_settings to service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.site_settings to authenticated; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.site_settings to anon;
revoke all on table public.staff from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.staff to service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.staff to authenticated; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.staff to anon;
revoke all on table public.tafweed_sheet from anon, authenticated, service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.tafweed_sheet to service_role; grant insert, select, update, delete, truncate, references, trigger, maintain on table public.tafweed_sheet to authenticated;

-- ═══ صلاحيات الدوال ═══
revoke all on function asayel_booking.actor() from public, anon, authenticated;
revoke all on function private.agent_entries_audit() from public, anon, authenticated; grant execute on function private.agent_entries_audit() to public;
revoke all on function private.agent_fill_pending() from public, anon, authenticated; grant execute on function private.agent_fill_pending() to public;
revoke all on function private.agent_find(text,text) from public, anon, authenticated; grant execute on function private.agent_find(text,text) to public;
revoke all on function private.agent_rate(jsonb,jsonb,text,text) from public, anon, authenticated; grant execute on function private.agent_rate(jsonb,jsonb,text,text) to public;
revoke all on function private.agent_req_cust() from public, anon, authenticated; grant execute on function private.agent_req_cust() to public;
revoke all on function agent_set_arrival(uuid,date) from public, anon, authenticated; grant execute on function agent_set_arrival(uuid,date) to authenticated; grant execute on function agent_set_arrival(uuid,date) to service_role;
revoke all on function agent_set_info(uuid,date,text,text,date) from public, anon, authenticated; grant execute on function agent_set_info(uuid,date,text,text,date) to authenticated; grant execute on function agent_set_info(uuid,date,text,text,date) to service_role;
revoke all on function asayel_availability() from public, anon, authenticated; grant execute on function asayel_availability() to public; grant execute on function asayel_availability() to anon; grant execute on function asayel_availability() to authenticated; grant execute on function asayel_availability() to service_role;
revoke all on function asayel_cancel_booking(uuid,uuid) from public, anon, authenticated; grant execute on function asayel_cancel_booking(uuid,uuid) to anon; grant execute on function asayel_cancel_booking(uuid,uuid) to authenticated; grant execute on function asayel_cancel_booking(uuid,uuid) to service_role;
revoke all on function asayel_desk(text,uuid,boolean) from public, anon, authenticated; grant execute on function asayel_desk(text,uuid,boolean) to service_role; grant execute on function asayel_desk(text,uuid,boolean) to authenticated;
revoke all on function asayel_medical(text,uuid,text,jsonb) from public, anon, authenticated; grant execute on function asayel_medical(text,uuid,text,jsonb) to authenticated; grant execute on function asayel_medical(text,uuid,text,jsonb) to service_role;
revoke all on function asayel_my_bookings(uuid) from public, anon, authenticated; grant execute on function asayel_my_bookings(uuid) to public; grant execute on function asayel_my_bookings(uuid) to anon; grant execute on function asayel_my_bookings(uuid) to authenticated; grant execute on function asayel_my_bookings(uuid) to service_role;
revoke all on function asayel_reserve(uuid,text,text,text,text,text) from public, anon, authenticated; grant execute on function asayel_reserve(uuid,text,text,text,text,text) to service_role; grant execute on function asayel_reserve(uuid,text,text,text,text,text) to anon; grant execute on function asayel_reserve(uuid,text,text,text,text,text) to authenticated;
revoke all on function asayel_resume_legacy(uuid[],text,uuid) from public, anon, authenticated; grant execute on function asayel_resume_legacy(uuid[],text,uuid) to anon; grant execute on function asayel_resume_legacy(uuid[],text,uuid) to authenticated; grant execute on function asayel_resume_legacy(uuid[],text,uuid) to service_role;
revoke all on function asayel_swap_worker(uuid,text,text,text) from public, anon, authenticated; grant execute on function asayel_swap_worker(uuid,text,text,text) to authenticated; grant execute on function asayel_swap_worker(uuid,text,text,text) to service_role;
revoke all on function asayel_visa(text,text,uuid,text) from public, anon, authenticated; grant execute on function asayel_visa(text,text,uuid,text) to service_role; grant execute on function asayel_visa(text,text,uuid,text) to anon; grant execute on function asayel_visa(text,text,uuid,text) to authenticated;
revoke all on function private.audit(text,text,text,text,text) from public, anon, authenticated; grant execute on function private.audit(text,text,text,text,text) to public;
revoke all on function bot_rec_status(text,text) from public, anon, authenticated; grant execute on function bot_rec_status(text,text) to anon; grant execute on function bot_rec_status(text,text) to authenticated; grant execute on function bot_rec_status(text,text) to service_role;
revoke all on function private.can_payroll() from public, anon, authenticated; grant execute on function private.can_payroll() to public; grant execute on function private.can_payroll() to authenticated;
revoke all on function private.can_stage(text) from public, anon, authenticated; grant execute on function private.can_stage(text) to public;
revoke all on function private.can_stage_nat(text,text) from public, anon, authenticated; grant execute on function private.can_stage_nat(text,text) to public;
revoke all on function private.conv_kind(uuid) from public, anon, authenticated; grant execute on function private.conv_kind(uuid) to public; grant execute on function private.conv_kind(uuid) to authenticated;
revoke all on function private.creq_guard() from public, anon, authenticated; grant execute on function private.creq_guard() to public;
revoke all on function private.creq_visa_guard() from public, anon, authenticated; grant execute on function private.creq_visa_guard() to public;
revoke all on function cust_login(text,text) from public, anon, authenticated; grant execute on function cust_login(text,text) to anon; grant execute on function cust_login(text,text) to authenticated; grant execute on function cust_login(text,text) to service_role;
revoke all on function cust_medical_options(uuid,uuid) from public, anon, authenticated; grant execute on function cust_medical_options(uuid,uuid) to anon; grant execute on function cust_medical_options(uuid,uuid) to authenticated; grant execute on function cust_medical_options(uuid,uuid) to service_role;
revoke all on function cust_medical_pick(uuid,uuid,uuid) from public, anon, authenticated; grant execute on function cust_medical_pick(uuid,uuid,uuid) to anon; grant execute on function cust_medical_pick(uuid,uuid,uuid) to authenticated; grant execute on function cust_medical_pick(uuid,uuid,uuid) to service_role;
revoke all on function cust_my_orders(text) from public, anon, authenticated; grant execute on function cust_my_orders(text) to anon; grant execute on function cust_my_orders(text) to authenticated; grant execute on function cust_my_orders(text) to service_role;
revoke all on function private.cust_new_session(text) from public, anon, authenticated;
revoke all on function private.cust_pw_ok(text) from public, anon, authenticated;
revoke all on function cust_recover(text,text,text,text) from public, anon, authenticated; grant execute on function cust_recover(text,text,text,text) to anon; grant execute on function cust_recover(text,text,text,text) to authenticated; grant execute on function cust_recover(text,text,text,text) to service_role;
revoke all on function cust_register(text,text,text,text,text,jsonb) from public, anon, authenticated; grant execute on function cust_register(text,text,text,text,text,jsonb) to anon; grant execute on function cust_register(text,text,text,text,text,jsonb) to authenticated; grant execute on function cust_register(text,text,text,text,text,jsonb) to service_role;
revoke all on function cust_save(text,jsonb) from public, anon, authenticated; grant execute on function cust_save(text,jsonb) to anon; grant execute on function cust_save(text,jsonb) to authenticated; grant execute on function cust_save(text,jsonb) to service_role;
revoke all on function private.cust_view(cust_accounts) from public, anon, authenticated;
revoke all on function cvs_public() from public, anon, authenticated; grant execute on function cvs_public() to public; grant execute on function cvs_public() to anon; grant execute on function cvs_public() to authenticated; grant execute on function cvs_public() to service_role;
revoke all on function asayel_booking.guard_order() from public, anon, authenticated; grant execute on function asayel_booking.guard_order() to public;
revoke all on function private.hold_linked_sync() from public, anon, authenticated; grant execute on function private.hold_linked_sync() to public;
revoke all on function private.hold_visa_guard() from public, anon, authenticated; grant execute on function private.hold_visa_guard() to public;
revoke all on function hr_access() from public, anon, authenticated; grant execute on function hr_access() to authenticated; grant execute on function hr_access() to service_role;
revoke all on function private.hr_be_lock() from public, anon, authenticated; grant execute on function private.hr_be_lock() to public;
revoke all on function private.hr_bonus_cancel(text,uuid) from public, anon, authenticated; grant execute on function private.hr_bonus_cancel(text,uuid) to public;
revoke all on function private.hr_bonus_month() from public, anon, authenticated; grant execute on function private.hr_bonus_month() to public;
revoke all on function private.hr_bonus_record(text,uuid,text,text) from public, anon, authenticated; grant execute on function private.hr_bonus_record(text,uuid,text,text) to public;
revoke all on function private.hr_bonus_trg() from public, anon, authenticated; grant execute on function private.hr_bonus_trg() to public;
revoke all on function hr_delete_employee(uuid) from public, anon, authenticated; grant execute on function hr_delete_employee(uuid) to authenticated; grant execute on function hr_delete_employee(uuid) to service_role;
revoke all on function private.hr_emp_link() from public, anon, authenticated; grant execute on function private.hr_emp_link() to public;
revoke all on function private.hr_lock() from public, anon, authenticated; grant execute on function private.hr_lock() to public;
revoke all on function hr_my(text) from public, anon, authenticated; grant execute on function hr_my(text) to authenticated; grant execute on function hr_my(text) to service_role;
revoke all on function private.hr_name_to_staff() from public, anon, authenticated; grant execute on function private.hr_name_to_staff() to public;
revoke all on function hr_set_access(uuid,boolean) from public, anon, authenticated; grant execute on function hr_set_access(uuid,boolean) to authenticated; grant execute on function hr_set_access(uuid,boolean) to service_role;
revoke all on function private.hr_touch() from public, anon, authenticated; grant execute on function private.hr_touch() to public;
revoke all on function private.is_manager() from public, anon, authenticated; grant execute on function private.is_manager() to public; grant execute on function private.is_manager() to authenticated;
revoke all on function private.is_member(uuid) from public, anon, authenticated; grant execute on function private.is_member(uuid) to public; grant execute on function private.is_member(uuid) to authenticated;
revoke all on function private.is_staff() from public, anon, authenticated; grant execute on function private.is_staff() to public; grant execute on function private.is_staff() to authenticated; grant execute on function private.is_staff() to anon;
revoke all on function private.med_options(rec_orders) from public, anon, authenticated;
revoke all on function my_access() from public, anon, authenticated; grant execute on function my_access() to authenticated; grant execute on function my_access() to service_role;
revoke all on function private.my_archive() from public, anon, authenticated; grant execute on function private.my_archive() to public; grant execute on function private.my_archive() to authenticated;
revoke all on function private.my_chat() from public, anon, authenticated; grant execute on function private.my_chat() to public; grant execute on function private.my_chat() to authenticated;
revoke all on function my_perms() from public, anon, authenticated; grant execute on function my_perms() to authenticated; grant execute on function my_perms() to service_role;
revoke all on function named_confirm(uuid) from public, anon, authenticated; grant execute on function named_confirm(uuid) to anon; grant execute on function named_confirm(uuid) to authenticated; grant execute on function named_confirm(uuid) to service_role;
revoke all on function named_status(uuid[],text) from public, anon, authenticated; grant execute on function named_status(uuid[],text) to anon; grant execute on function named_status(uuid[],text) to authenticated; grant execute on function named_status(uuid[],text) to service_role;
revoke all on function private.named_to_agent() from public, anon, authenticated; grant execute on function private.named_to_agent() to public;
revoke all on function named_to_rec(uuid,uuid,text,text,text,text,text,date,text) from public, anon, authenticated; grant execute on function named_to_rec(uuid,uuid,text,text,text,text,text,date,text) to authenticated; grant execute on function named_to_rec(uuid,uuid,text,text,text,text,text,date,text) to service_role;
revoke all on function private.nat_norm(text) from public, anon, authenticated; grant execute on function private.nat_norm(text) to public;
revoke all on function notice_list() from public, anon, authenticated; grant execute on function notice_list() to authenticated; grant execute on function notice_list() to service_role;
revoke all on function notice_read(bigint) from public, anon, authenticated; grant execute on function notice_read(bigint) to authenticated; grant execute on function notice_read(bigint) to service_role;
revoke all on function notice_send(text,uuid[],jsonb,timestamp with time zone) from public, anon, authenticated; grant execute on function notice_send(text,uuid[],jsonb,timestamp with time zone) to authenticated; grant execute on function notice_send(text,uuid[],jsonb,timestamp with time zone) to service_role;
revoke all on function private.nt_can_send() from public, anon, authenticated; grant execute on function private.nt_can_send() to public;
revoke all on function private.nt_staff() from public, anon, authenticated; grant execute on function private.nt_staff() to public;
revoke all on function asayel_booking.occupied() from public, anon, authenticated; grant execute on function asayel_booking.occupied() to public;
revoke all on function private.path_conv(text) from public, anon, authenticated; grant execute on function private.path_conv(text) to public; grant execute on function private.path_conv(text) to authenticated;
revoke all on function private.perm_keys() from public, anon, authenticated; grant execute on function private.perm_keys() to public;
revoke all on function rec_arrived(uuid,text) from public, anon, authenticated; grant execute on function rec_arrived(uuid,text) to authenticated; grant execute on function rec_arrived(uuid,text) to service_role;
revoke all on function rec_board() from public, anon, authenticated; grant execute on function rec_board() to authenticated; grant execute on function rec_board() to service_role;
revoke all on function rec_cancel(uuid) from public, anon, authenticated; grant execute on function rec_cancel(uuid) to anon; grant execute on function rec_cancel(uuid) to authenticated; grant execute on function rec_cancel(uuid) to service_role;
revoke all on function rec_contract(uuid) from public, anon, authenticated; grant execute on function rec_contract(uuid) to authenticated; grant execute on function rec_contract(uuid) to service_role;
revoke all on function rec_cv_by_passport(text) from public, anon, authenticated; grant execute on function rec_cv_by_passport(text) to authenticated; grant execute on function rec_cv_by_passport(text) to service_role;
revoke all on function private.rec_dates() from public, anon, authenticated; grant execute on function private.rec_dates() to public;
revoke all on function rec_legacy_report() from public, anon, authenticated; grant execute on function rec_legacy_report() to authenticated; grant execute on function rec_legacy_report() to service_role;
revoke all on function rec_medical_fail(uuid,text) from public, anon, authenticated; grant execute on function rec_medical_fail(uuid,text) to authenticated; grant execute on function rec_medical_fail(uuid,text) to service_role;
revoke all on function rec_medical_swap(uuid,text,text,text) from public, anon, authenticated; grant execute on function rec_medical_swap(uuid,text,text,text) to authenticated; grant execute on function rec_medical_swap(uuid,text,text,text) to service_role;
revoke all on function rec_quote(text,text,text,text,text,text,text) from public, anon, authenticated; grant execute on function rec_quote(text,text,text,text,text,text,text) to public; grant execute on function rec_quote(text,text,text,text,text,text,text) to anon; grant execute on function rec_quote(text,text,text,text,text,text,text) to authenticated; grant execute on function rec_quote(text,text,text,text,text,text,text) to service_role;
revoke all on function rec_replacements(uuid[]) from public, anon, authenticated; grant execute on function rec_replacements(uuid[]) to public; grant execute on function rec_replacements(uuid[]) to anon; grant execute on function rec_replacements(uuid[]) to authenticated; grant execute on function rec_replacements(uuid[]) to service_role;
revoke all on function rec_set_due(uuid,numeric,text) from public, anon, authenticated; grant execute on function rec_set_due(uuid,numeric,text) to authenticated; grant execute on function rec_set_due(uuid,numeric,text) to service_role;
revoke all on function rec_sheet() from public, anon, authenticated; grant execute on function rec_sheet() to authenticated; grant execute on function rec_sheet() to service_role;
revoke all on function rec_stage(uuid,integer) from public, anon, authenticated; grant execute on function rec_stage(uuid,integer) to authenticated; grant execute on function rec_stage(uuid,integer) to service_role;
revoke all on function rec_status(uuid[]) from public, anon, authenticated; grant execute on function rec_status(uuid[]) to anon; grant execute on function rec_status(uuid[]) to authenticated; grant execute on function rec_status(uuid[]) to service_role;
revoke all on function rec_taken() from public, anon, authenticated; grant execute on function rec_taken() to public; grant execute on function rec_taken() to anon; grant execute on function rec_taken() to authenticated; grant execute on function rec_taken() to service_role;
revoke all on function rec_ticket(uuid,date,text) from public, anon, authenticated; grant execute on function rec_ticket(uuid,date,text) to authenticated; grant execute on function rec_ticket(uuid,date,text) to service_role;
revoke all on function private.rec_to_agent() from public, anon, authenticated; grant execute on function private.rec_to_agent() to public;
revoke all on function private.recorder_guard() from public, anon, authenticated; grant execute on function private.recorder_guard() to public;
revoke all on function rent_book(uuid,text,text,text,text,integer,date,text,text,text[],text) from public, anon, authenticated; grant execute on function rent_book(uuid,text,text,text,text,integer,date,text,text,text[],text) to anon; grant execute on function rent_book(uuid,text,text,text,text,integer,date,text,text,text[],text) to authenticated; grant execute on function rent_book(uuid,text,text,text,text,integer,date,text,text,text[],text) to service_role;
revoke all on function rent_busy() from public, anon, authenticated; grant execute on function rent_busy() to anon; grant execute on function rent_busy() to authenticated; grant execute on function rent_busy() to service_role;
revoke all on function rent_status(uuid[]) from public, anon, authenticated; grant execute on function rent_status(uuid[]) to anon; grant execute on function rent_status(uuid[]) to authenticated; grant execute on function rent_status(uuid[]) to service_role;
revoke all on function review_add(text,text,integer,text) from public, anon, authenticated; grant execute on function review_add(text,text,integer,text) to service_role;
revoke all on function review_hide(uuid,boolean) from public, anon, authenticated; grant execute on function review_hide(uuid,boolean) to authenticated; grant execute on function review_hide(uuid,boolean) to service_role;
revoke all on function review_post(text,integer,text) from public, anon, authenticated; grant execute on function review_post(text,integer,text) to anon; grant execute on function review_post(text,integer,text) to authenticated; grant execute on function review_post(text,integer,text) to service_role;
revoke all on function reviews_admin() from public, anon, authenticated; grant execute on function reviews_admin() to authenticated; grant execute on function reviews_admin() to service_role;
revoke all on function reviews_public() from public, anon, authenticated; grant execute on function reviews_public() to public; grant execute on function reviews_public() to anon; grant execute on function reviews_public() to authenticated; grant execute on function reviews_public() to service_role;
revoke all on function set_stage_perms(uuid,text[],text[]) from public, anon, authenticated; grant execute on function set_stage_perms(uuid,text[],text[]) to authenticated; grant execute on function set_stage_perms(uuid,text[],text[]) to service_role;
revoke all on function private.sh_archive_departures() from public, anon, authenticated; grant execute on function private.sh_archive_departures() to public;
revoke all on function private.sh_bot(text,text) from public, anon, authenticated; grant execute on function private.sh_bot(text,text) to public;
revoke all on function private.sh_can(text) from public, anon, authenticated; grant execute on function private.sh_can(text) to public;
revoke all on function private.sh_pp(text) from public, anon, authenticated; grant execute on function private.sh_pp(text) to public;
revoke all on function private.sh_sync_uid() from public, anon, authenticated; grant execute on function private.sh_sync_uid() to public;
revoke all on function private.sh_who() from public, anon, authenticated; grant execute on function private.sh_who() to public;
revoke all on function shelter_archive(text,date,date,text,text) from public, anon, authenticated; grant execute on function shelter_archive(text,date,date,text,text) to authenticated; grant execute on function shelter_archive(text,date,date,text,text) to service_role;
revoke all on function shelter_attach(integer,text,text,text,integer) from public, anon, authenticated; grant execute on function shelter_attach(integer,text,text,text,integer) to service_role;
revoke all on function shelter_delete(integer,integer) from public, anon, authenticated; grant execute on function shelter_delete(integer,integer) to service_role;
revoke all on function shelter_last_sync() from public, anon, authenticated; grant execute on function shelter_last_sync() to public; grant execute on function shelter_last_sync() to anon; grant execute on function shelter_last_sync() to authenticated; grant execute on function shelter_last_sync() to service_role;
revoke all on function shelter_passport(text) from public, anon, authenticated; grant execute on function shelter_passport(text) to service_role;
revoke all on function shelter_restore(integer,integer) from public, anon, authenticated; grant execute on function shelter_restore(integer,integer) to service_role;
revoke all on function shelter_rows() from public, anon, authenticated; grant execute on function shelter_rows() to authenticated; grant execute on function shelter_rows() to service_role;
revoke all on function shelter_save(integer,integer,jsonb) from public, anon, authenticated; grant execute on function shelter_save(integer,integer,jsonb) to service_role;
revoke all on function shelter_search(text) from public, anon, authenticated; grant execute on function shelter_search(text) to authenticated; grant execute on function shelter_search(text) to service_role;
revoke all on function shelter_sync(jsonb,jsonb,jsonb) from public, anon, authenticated; grant execute on function shelter_sync(jsonb,jsonb,jsonb) to authenticated; grant execute on function shelter_sync(jsonb,jsonb,jsonb) to service_role;
revoke all on function shelter_sync_state() from public, anon, authenticated; grant execute on function shelter_sync_state() to authenticated; grant execute on function shelter_sync_state() to service_role;
revoke all on function shelter_transfers() from public, anon, authenticated; grant execute on function shelter_transfers() to authenticated; grant execute on function shelter_transfers() to service_role;
revoke all on function staff_acc_add(text,date,numeric,text,text,uuid) from public, anon, authenticated; grant execute on function staff_acc_add(text,date,numeric,text,text,uuid) to authenticated; grant execute on function staff_acc_add(text,date,numeric,text,text,uuid) to service_role;
revoke all on function staff_acc_del(uuid) from public, anon, authenticated; grant execute on function staff_acc_del(uuid) to authenticated; grant execute on function staff_acc_del(uuid) to service_role;
revoke all on function staff_acc_holder(uuid,text,numeric,numeric) from public, anon, authenticated; grant execute on function staff_acc_holder(uuid,text,numeric,numeric) to authenticated; grant execute on function staff_acc_holder(uuid,text,numeric,numeric) to service_role;
revoke all on function staff_acc_holder_del(uuid) from public, anon, authenticated; grant execute on function staff_acc_holder_del(uuid) to authenticated; grant execute on function staff_acc_holder_del(uuid) to service_role;
revoke all on function staff_accounts(text) from public, anon, authenticated; grant execute on function staff_accounts(text) to authenticated; grant execute on function staff_accounts(text) to service_role;
revoke all on function staff_change_my_password(text,text) from public, anon, authenticated; grant execute on function staff_change_my_password(text,text) to authenticated; grant execute on function staff_change_my_password(text,text) to service_role;
revoke all on function staff_create(text,text,text) from public, anon, authenticated; grant execute on function staff_create(text,text,text) to authenticated; grant execute on function staff_create(text,text,text) to service_role;
revoke all on function staff_cust_can() from public, anon, authenticated; grant execute on function staff_cust_can() to authenticated; grant execute on function staff_cust_can() to service_role;
revoke all on function staff_cust_link(text,text,text) from public, anon, authenticated; grant execute on function staff_cust_link(text,text,text) to authenticated; grant execute on function staff_cust_link(text,text,text) to service_role;
revoke all on function staff_cust_list() from public, anon, authenticated; grant execute on function staff_cust_list() to authenticated; grant execute on function staff_cust_list() to service_role;
revoke all on function staff_cust_set(text,text,text) from public, anon, authenticated; grant execute on function staff_cust_set(text,text,text) to authenticated; grant execute on function staff_cust_set(text,text,text) to service_role;
revoke all on function staff_logins() from public, anon, authenticated; grant execute on function staff_logins() to public; grant execute on function staff_logins() to anon; grant execute on function staff_logins() to authenticated; grant execute on function staff_logins() to service_role;
revoke all on function staff_mandoob_add(text,text,text,text,text) from public, anon, authenticated; grant execute on function staff_mandoob_add(text,text,text,text,text) to authenticated; grant execute on function staff_mandoob_add(text,text,text,text,text) to service_role;
revoke all on function staff_mandoob_del(uuid) from public, anon, authenticated; grant execute on function staff_mandoob_del(uuid) to authenticated; grant execute on function staff_mandoob_del(uuid) to service_role;
revoke all on function staff_mandoob_rate(uuid,integer) from public, anon, authenticated; grant execute on function staff_mandoob_rate(uuid,integer) to authenticated; grant execute on function staff_mandoob_rate(uuid,integer) to service_role;
revoke all on function staff_mandoobs() from public, anon, authenticated; grant execute on function staff_mandoobs() to authenticated; grant execute on function staff_mandoobs() to service_role;
revoke all on function private.staff_perm_sync() from public, anon, authenticated; grant execute on function private.staff_perm_sync() to public;
revoke all on function private.staff_perm_tables() from public, anon, authenticated; grant execute on function private.staff_perm_tables() to public;
revoke all on function staff_reports() from public, anon, authenticated; grant execute on function staff_reports() to authenticated; grant execute on function staff_reports() to service_role;
revoke all on function staff_set_active(uuid,boolean) from public, anon, authenticated; grant execute on function staff_set_active(uuid,boolean) to authenticated; grant execute on function staff_set_active(uuid,boolean) to service_role;
revoke all on function staff_set_password(uuid,text) from public, anon, authenticated; grant execute on function staff_set_password(uuid,text) to authenticated; grant execute on function staff_set_password(uuid,text) to service_role;
revoke all on function private.staff_to_hr() from public, anon, authenticated; grant execute on function private.staff_to_hr() to public;
revoke all on function private.stage_name(integer) from public, anon, authenticated; grant execute on function private.stage_name(integer) to public;
revoke all on function stage_perms() from public, anon, authenticated; grant execute on function stage_perms() to authenticated; grant execute on function stage_perms() to service_role;
revoke all on function start_dm(uuid) from public, anon, authenticated; grant execute on function start_dm(uuid) to authenticated; grant execute on function start_dm(uuid) to service_role;
revoke all on function tmp_z15_cleanup() from public, anon, authenticated; grant execute on function tmp_z15_cleanup() to service_role;
revoke all on function asayel_booking.view_hold(asayel_booking.holds) from public, anon, authenticated;
revoke all on function private.visa_check(text) from public, anon, authenticated; grant execute on function private.visa_check(text) to public;
revoke all on function private.visa_col_guard() from public, anon, authenticated; grant execute on function private.visa_col_guard() to public;
revoke all on function private.visa_norm(text) from public, anon, authenticated; grant execute on function private.visa_norm(text) to public;
revoke all on function private.vstep(integer) from public, anon, authenticated; grant execute on function private.vstep(integer) to public;

-- ═══ مجلدات التخزين ═══
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('agentdocs', 'agentdocs', false, 5242880, '{image/jpeg,image/png,image/webp,image/heic,application/pdf}'::text[]) on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('chat', 'chat', false, 10485760, null) on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('cvs', 'cvs', true, null, null) on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('notices', 'notices', false, 4194304, '{image/jpeg,image/png,image/webp,application/pdf,text/plain,audio/webm,audio/mp4,audio/ogg}'::text[]) on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('shelter', 'shelter', false, 4194304, null) on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('site', 'site', true, 2097152, '{application/javascript,text/javascript,text/css}'::text[]) on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('sreq', 'sreq', false, 5242880, '{image/jpeg,image/png,image/webp,image/heic,application/pdf}'::text[]) on conflict (id) do nothing;

-- ═══ التحديث الفوري للمحادثات ═══
alter publication supabase_realtime add table public.messages;

-- ═══ المهام المجدولة ═══
select cron.schedule('weekly-team-wipe', '0 2 * * 5', '
  update public.messages m set hidden_at = now()
  from public.conversations c
  where c.id = m.conv_id and c.kind = ''team'' and m.hidden_at is null ');

commit;
