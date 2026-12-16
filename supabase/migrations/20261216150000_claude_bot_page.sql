-- صفحة «الواتساب الذكي وجيجي» (طلب المالك 16/12/2026)
-- الأسئلة التي لم تعرفها جيجي · طلبات التحدث مع موظف · سجل فتح رسائل الواتساب · ردود جيجي والقوالب (site_settings: bot_cfg و wa_tpl).
-- الجداول مقفلة تمامًا: الوصول من الدوال فقط.

create table if not exists public.bot_asks (
  id bigint generated always as identity primary key, q text not null, norm text not null unique, n int not null default 1,
  status text not null default 'new' check (status in ('new', 'answered', 'ignored')), first_at timestamptz not null default now(), last_at timestamptz not null default now());
create table if not exists public.bot_calls (
  id bigint generated always as identity primary key, name text not null, ph text not null, q text not null default '', verified boolean not null default false,
  created_at timestamptz not null default now(), by_id uuid, by_name text, taken_at timestamptz, done_at timestamptz);
create unique index if not exists bot_calls_open on public.bot_calls (ph) where done_at is null;
create table if not exists public.wa_log (
  id bigint generated always as identity primary key, order_id uuid not null, kind text not null check (kind in ('ticket', 'swap', 'arrive', 'deliver')),
  staff_id uuid not null, staff_name text not null, at timestamptz not null default now());
create index if not exists wa_log_order on public.wa_log (order_id, kind, at desc);
alter table public.bot_asks enable row level security;
alter table public.bot_calls enable row level security;
alter table public.wa_log enable row level security;
revoke all on public.bot_asks, public.bot_calls, public.wa_log from public, anon, authenticated;

create or replace function private.bot_guard() returns void language plpgsql stable security definer set search_path to '' as $$
begin if not (private.nt_staff() and private.can_stage('marketing')) then raise exception 'ليس لديك صلاحية «الرد الآلي والدعاية»'; end if; end $$;
create or replace function private.bot_norm(t text) returns text language sql immutable set search_path to '' as $$
  select btrim(regexp_replace(translate(regexp_replace(lower(coalesce(t, '')), '[ًٌٍَُِّْـ]', '', 'g'), 'أإآةى؟?!.,،؛:', 'اااهي        '), '\s+', ' ', 'g')) $$;
revoke all on function private.bot_guard(), private.bot_norm(text) from public, anon, authenticated;

-- ===== العميل (بدون دخول) =====
-- سؤال لم تعرفه جيجي: الأرقام الطويلة (هوية، جوال) لا تُحفظ
create or replace function public.bot_miss(p_q text) returns void language plpgsql security definer set search_path to '' as $$
declare v text; k text;
begin
  v := left(btrim(regexp_replace(regexp_replace(coalesce(p_q, ''), '[0-9٠-٩۰-۹][0-9٠-٩۰-۹ -]{5,}', '•••', 'g'), '\s+', ' ', 'g')), 200);
  k := private.bot_norm(v);
  if length(k) < 4 or k !~ '[a-zء-ي]{3}' then return; end if;
  update public.bot_asks set n = n + 1, last_at = now(), status = case when status = 'answered' then 'new' else status end where norm = k;
  if found then return; end if;
  if (select count(*) from public.bot_asks where first_at > now() - interval '1 hour') >= 100 or (select count(*) from public.bot_asks where status = 'new') >= 1000 then return; end if;
  insert into public.bot_asks(q, norm) values (v, k) on conflict (norm) do update set n = public.bot_asks.n + 1, last_at = now();
end $$;

-- «خلّ الموظف يتواصل معي»: المسجّل دخوله يؤخذ اسمه وجواله من حسابه
create or replace function public.bot_call(p_token text, p_name text, p_phone text, p_q text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_ph text; v_nm text; ok boolean := false; v_q text := left(btrim(coalesce(p_q, '')), 300); nid bigint; cid bigint;
begin
  if coalesce(p_token, '') <> '' then
    select a.ph, a.name into v_ph, v_nm from private.cust_sessions s join public.cust_accounts a on a.ph = s.ph
      where s.token_hash = extensions.digest(p_token, 'sha256') and s.expires_at > now();
    ok := v_ph is not null;
  end if;
  if not ok then
    v_nm := left(btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')), 60);
    v_ph := regexp_replace(translate(coalesce(p_phone, ''), '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789'), '\D', '', 'g');
    v_ph := regexp_replace(v_ph, '^(00966|966)', '0'); v_ph := regexp_replace(v_ph, '^00?5', '05');
    if length(v_nm) < 2 then raise exception 'اكتب اسمك'; end if;
    if v_ph !~ '^05[0-9]{8}$' then raise exception 'رقم الجوال لازم يبدأ بـ 05 ويكون 10 أرقام'; end if;
  end if;
  perform pg_advisory_xact_lock(3, hashtext(v_ph));
  if exists (select 1 from public.bot_calls c where c.ph = v_ph and c.done_at is null) then
    if ok and v_q <> '' then update public.bot_calls set q = v_q where ph = v_ph and done_at is null; end if;
    return jsonb_build_object('ok', true, 'again', true);
  end if;
  if (select count(*) from public.bot_calls c where c.ph = v_ph and c.created_at > now() - interval '1 day') >= 5
     or (not ok and (select count(*) from public.bot_calls c where not c.verified and c.created_at > now() - interval '1 hour') >= 20) then
    raise exception 'الطلبات كثيرة الآن · كلّم المكتب على واتساب';
  end if;
  insert into public.bot_calls(name, ph, q, verified) values (coalesce(nullif(v_nm, ''), 'عميل'), v_ph, v_q, ok) returning id into cid;
  insert into public.notices(sender, sender_name, body) values ('00000000-0000-0000-0000-000000000000', 'جيجي',
    left('🙋 عميل يريد التحدث مع موظف: ' || coalesce(nullif(v_nm, ''), 'عميل') || E'\n' || 'الجوال: ' || v_ph || coalesce(E'\n' || 'سؤاله: ' || nullif(v_q, ''), '') || E'\n' || 'استلم الطلب من صفحة «الواتساب الذكي وجيجي».', 3000)) returning id into nid;
  insert into public.notice_recipients(notice_id, staff_id) select nid, s.id from public.staff s where s.active and (s.is_manager or 'all' = any(s.perms) or 'marketing' = any(s.perms));
  return jsonb_build_object('ok', true);
end $$;

-- ===== الموظف =====
create or replace function public.bot_page() returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin
  perform private.bot_guard();
  return jsonb_build_object('me', auth.uid(), 'mgr', private.is_manager(),
    'asks', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'q', a.q, 'n', a.n, 'at', a.last_at) order by a.n desc, a.last_at desc) from (select * from public.bot_asks where status = 'new' order by n desc, last_at desc limit 200) a), '[]'),
    'calls', coalesce((select jsonb_agg(to_jsonb(c) order by (c.by_id is not null), c.created_at) from public.bot_calls c where c.done_at is null), '[]'),
    'log', coalesce((select jsonb_agg(jsonb_build_object('o', l.order_id, 'k', l.kind, 'by', l.staff_name, 'at', l.at)) from (select distinct on (w.order_id, w.kind) w.* from public.wa_log w join public.rec_orders o on o.id = w.order_id and o.status = 'paid' and o.stage < 9 order by w.order_id, w.kind, w.at desc) l), '[]'),
    'cfg', coalesce((select value from public.site_settings where key = 'bot_cfg'), '{}'), 'tpl', coalesce((select value from public.site_settings where key = 'wa_tpl'), '{}'));
end $$;

create or replace function public.bot_call_take(p_id bigint) returns void language plpgsql security definer set search_path to '' as $$
declare c public.bot_calls;
begin
  perform private.bot_guard();
  select * into c from public.bot_calls where id = p_id for update;
  if c.id is null or c.done_at is not null then raise exception 'انتهى هذا الطلب'; end if;
  if c.by_id is not null then raise exception 'استلمه قبلك: %', c.by_name; end if;
  update public.bot_calls set by_id = auth.uid(), by_name = (select s.name from public.staff s where s.id = auth.uid()), taken_at = now() where id = p_id;
end $$;
create or replace function public.bot_call_done(p_id bigint) returns void language plpgsql security definer set search_path to '' as $$
declare c public.bot_calls;
begin
  perform private.bot_guard();
  select * into c from public.bot_calls where id = p_id for update;
  if c.id is null or c.done_at is not null then raise exception 'انتهى هذا الطلب'; end if;
  if c.by_id is distinct from auth.uid() and not private.is_manager() then raise exception 'ينهيه من استلمه أو المدير'; end if;
  update public.bot_calls set done_at = now() where id = p_id;
  perform private.audit('تم الرد', 'الواتساب الذكي وجيجي', 'طلب التحدث مع موظف · ' || c.name || ' · ' || c.ph, c.by_name, null);
end $$;

-- ردود جيجي · الأصلية تُعرف بسؤالها (over)، والمضافة برقم (add)
create or replace function public.bot_answer_save(p_id text, p_q text, p_a text, p_alt text, p_off boolean, p_ask bigint default null) returns jsonb language plpgsql security definer set search_path to '' as $$
declare c jsonb; v_q text := left(btrim(coalesce(p_q, '')), 200); v_a text := left(btrim(coalesce(p_a, '')), 1500); it jsonb; was jsonb;
begin
  perform private.bot_guard();
  if v_q = '' then raise exception 'اكتب السؤال'; end if;
  insert into public.site_settings(key, value) values ('bot_cfg', '{"over":{},"add":[]}') on conflict (key) do nothing;
  select value into c from public.site_settings where key = 'bot_cfg' for update;
  if p_id is null then -- رد أصلي: نص فارغ يعني النص الأصلي
    was := c #> array['over', v_q];
    it := jsonb_strip_nulls(jsonb_build_object('a', nullif(v_a, ''), 'off', case when p_off then true end));
    c := jsonb_set(c, '{over}', case when it = '{}' then (c->'over') - v_q else (c->'over') || jsonb_build_object(v_q, it) end);
  else
    if v_a = '' then raise exception 'اكتب الجواب'; end if;
    select e into was from jsonb_array_elements(c->'add') e where e->>'id' = p_id;
    it := jsonb_build_object('id', case when p_id = '' then replace(gen_random_uuid()::text, '-', '') else p_id end, 'q', v_q, 'a', v_a, 'alt', left(coalesce(p_alt, ''), 600), 'off', coalesce(p_off, false));
    if p_id = '' then
      if jsonb_array_length(c->'add') >= 200 then raise exception 'وصلت الحد الأعلى للأسئلة المضافة (200)'; end if;
      c := jsonb_set(c, '{add}', (c->'add') || jsonb_build_array(it));
    elsif was is null then raise exception 'حُذف هذا السؤال · حدّث الصفحة';
    else c := jsonb_set(c, '{add}', (select jsonb_agg(case when e->>'id' = p_id then it else e end order by i) from jsonb_array_elements(c->'add') with ordinality x(e, i))); end if;
  end if;
  update public.site_settings set value = c, updated_at = now() where key = 'bot_cfg';
  if p_ask is not null then update public.bot_asks set status = 'answered' where id = p_ask; end if;
  perform private.audit('تعديل', 'الواتساب الذكي وجيجي', 'رد جيجي · ' || v_q, was::text, it::text);
  return c;
end $$;
create or replace function public.bot_answer_del(p_id text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare c jsonb; was jsonb;
begin
  perform private.bot_guard();
  select value into c from public.site_settings where key = 'bot_cfg' for update;
  select e into was from jsonb_array_elements(c->'add') e where e->>'id' = p_id;
  if was is null then raise exception 'حُذف هذا السؤال من قبل'; end if;
  c := jsonb_set(c, '{add}', coalesce((select jsonb_agg(e order by i) from jsonb_array_elements(c->'add') with ordinality x(e, i) where e->>'id' <> p_id), '[]'));
  update public.site_settings set value = c, updated_at = now() where key = 'bot_cfg';
  perform private.audit('حذف', 'الواتساب الذكي وجيجي', 'رد جيجي · ' || (was->>'q'), was::text, null);
  return c;
end $$;
create or replace function public.bot_ask_ignore(p_id bigint) returns void language plpgsql security definer set search_path to '' as $$
begin perform private.bot_guard(); update public.bot_asks set status = 'ignored' where id = p_id; end $$;

-- قوالب الرسائل: نص فارغ يعني النص الأصلي
create or replace function public.wa_tpl_save(p_kind text, p_text text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare c jsonb; v text := btrim(coalesce(p_text, ''), E' \n\r\t'); bad text;
begin
  perform private.bot_guard();
  if p_kind not in ('ticket', 'swap', 'arrive', 'deliver') then raise exception 'قالب غير معروف'; end if;
  if length(v) > 1500 then raise exception 'الرسالة طويلة · الحد 1500 حرف'; end if;
  select m[1] into bad from regexp_matches(v, '\{([^}]*)\}', 'g') m where m[1] not in ('اسم العميل', 'اسم العاملة', 'رقم الطلب', 'المبلغ', 'رابط البرنامج', 'المطار', 'طريقة الاستلام') limit 1;
  if bad is not null then raise exception 'الكلمة {%} غير معروفة · استخدم الأزرار', bad; end if;
  insert into public.site_settings(key, value) values ('wa_tpl', '{}') on conflict (key) do nothing;
  select value into c from public.site_settings where key = 'wa_tpl' for update;
  perform private.audit('تعديل', 'الواتساب الذكي وجيجي', 'قالب رسالة · ' || p_kind, c->>p_kind, nullif(v, ''));
  c := case when v = '' then c - p_kind else c || jsonb_build_object(p_kind, v) end;
  update public.site_settings set value = c, updated_at = now() where key = 'wa_tpl';
  return c;
end $$;

-- فتح رسالة واتساب (من أي صفحة): أي موظف نشط
create or replace function public.wa_opened(p_order uuid, p_kind text) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not private.nt_staff() then raise exception 'للموظفين فقط'; end if;
  if not exists (select 1 from public.rec_orders where id = p_order) then return; end if;
  insert into public.wa_log(order_id, kind, staff_id, staff_name) select p_order, p_kind, s.id, s.name from public.staff s where s.id = auth.uid();
end $$;

revoke all on function public.bot_miss(text), public.bot_call(text, text, text, text), public.bot_page(), public.bot_call_take(bigint), public.bot_call_done(bigint),
  public.bot_answer_save(text, text, text, text, boolean, bigint), public.bot_answer_del(text), public.bot_ask_ignore(bigint), public.wa_tpl_save(text, text), public.wa_opened(uuid, text) from public, anon, authenticated;
grant execute on function public.bot_miss(text), public.bot_call(text, text, text, text) to anon, authenticated;
grant execute on function public.bot_page(), public.bot_call_take(bigint), public.bot_call_done(bigint), public.bot_answer_save(text, text, text, text, boolean, bigint),
  public.bot_answer_del(text), public.bot_ask_ignore(bigint), public.wa_tpl_save(text, text), public.wa_opened(uuid, text) to authenticated;
