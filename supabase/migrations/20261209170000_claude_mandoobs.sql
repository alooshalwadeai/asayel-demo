-- «المناديب» في الإدارة تحت «التقارير والطباعة» (طلب علي 09/12/2026).
-- الاسم والجوال والتخصص والمدينة والملاحظات، وتقييم من 0 إلى 5 نجوم.
-- لمن يملك صلاحية صفحة التقارير (pg_reports) أو المدير. كل إضافة وتقييم وحذف يُسجَّل في سجل الحركة.

create table if not exists public.mandoobs (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  phone text not null check (phone ~ '^05[0-9]{8}$'),
  spec text not null default '' check (char_length(spec) <= 80),
  city text not null default '' check (char_length(city) <= 60),
  note text not null default '' check (char_length(note) <= 300),
  stars smallint not null default 0 check (stars between 0 and 5),
  by_name text not null default '',
  created_at timestamptz not null default now()
);
alter table public.mandoobs enable row level security;
revoke all on public.mandoobs from anon, authenticated;

create or replace function public.staff_mandoobs()
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
begin
  if not private.can_stage('pg_reports') then raise exception 'المناديب لمن يمنحه المدير صلاحية صفحة التقارير'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'phone', m.phone, 'spec', m.spec, 'city', m.city,
    'note', m.note, 'stars', m.stars) order by m.created_at desc) from public.mandoobs m), '[]'::jsonb);
end $$;
revoke all on function public.staff_mandoobs() from public, anon;
grant execute on function public.staff_mandoobs() to authenticated;

create or replace function public.staff_mandoob_add(p_name text, p_phone text, p_spec text, p_city text, p_note text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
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
end $$;
revoke all on function public.staff_mandoob_add(text, text, text, text, text) from public, anon;
grant execute on function public.staff_mandoob_add(text, text, text, text, text) to authenticated;

create or replace function public.staff_mandoob_rate(p_id uuid, p_stars int)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare m public.mandoobs;
begin
  if not private.can_stage('pg_reports') then raise exception 'المناديب لمن يمنحه المدير صلاحية صفحة التقارير'; end if;
  if p_stars is null or p_stars < 0 or p_stars > 5 then raise exception 'التقييم من 1 إلى 5 نجوم'; end if;
  select * into m from public.mandoobs where id = p_id for update;
  if m.id is null then raise exception 'المندوب غير موجود'; end if;
  update public.mandoobs set stars = p_stars where id = p_id;
  perform private.audit('تقييم', 'المناديب', m.name, m.stars::text || ' نجوم', p_stars::text || ' نجوم');
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.staff_mandoob_rate(uuid, int) from public, anon;
grant execute on function public.staff_mandoob_rate(uuid, int) to authenticated;

create or replace function public.staff_mandoob_del(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare m public.mandoobs;
begin
  if not private.can_stage('pg_reports') then raise exception 'المناديب لمن يمنحه المدير صلاحية صفحة التقارير'; end if;
  delete from public.mandoobs where id = p_id returning * into m;
  if m.id is null then raise exception 'المندوب غير موجود'; end if;
  perform private.audit('حذف', 'المناديب', m.name || ' · ' || m.phone, null, null);
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.staff_mandoob_del(uuid) from public, anon;
grant execute on function public.staff_mandoob_del(uuid) to authenticated;
