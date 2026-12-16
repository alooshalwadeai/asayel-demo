-- صفحة «الواتساب والرد الآلي» = صندوق محادثات المكتب (طلب المالك 16/12/2026). تعتمد على 20261216150000 و20261216210000.
-- قبل ربط الرقم الرسمي: محادثات أمثلة (demo) وتجارب الموظف (try) فقط، ولا يُرسل شيء لأي عميل. الربط يضيف لاحقًا محادثات wa بنفس الجداول.
-- الجداول مقفلة تمامًا: الوصول من الدوال فقط. الإعدادات في wb_cfg وليست في site_settings لأنها ليست للعميل.

create table if not exists public.wb_chats (
  id bigint generated always as identity primary key, src text not null check (src in ('demo', 'try', 'wa')),
  name text not null, ph text not null, info jsonb, st text not null default 'new' check (st in ('new', 'wait', 'bot', 'open', 'done')),
  bot boolean not null default true, who text, unread int not null default 0, wait_at timestamptz, in_at timestamptz, last_at timestamptz not null default now(), created_at timestamptz not null default now());
create index if not exists wb_chats_last on public.wb_chats (last_at desc);
create table if not exists public.wb_msgs (
  id bigint generated always as identity primary key, chat_id bigint not null references public.wb_chats(id) on delete cascade,
  dir text not null check (dir in ('in', 'bot', 'out', 'note', 'sys')), body text not null, by_name text, state text, wait_s int, at timestamptz not null default now());
create index if not exists wb_msgs_chat on public.wb_msgs (chat_id, id);
create table if not exists public.wb_cfg (k text primary key, v jsonb not null);
alter table public.wb_chats enable row level security;
alter table public.wb_msgs enable row level security;
alter table public.wb_cfg enable row level security;
revoke all on public.wb_chats, public.wb_msgs, public.wb_cfg from public, anon, authenticated;

create or replace function private.wb_me() returns text language sql stable security definer set search_path to '' as $$ select s.name from public.staff s where s.id = auth.uid() $$;
create or replace function private.wb_get(p_id bigint) returns public.wb_chats language plpgsql security definer set search_path to '' as $$
declare c public.wb_chats;
begin
  perform private.bot_guard();
  select * into c from public.wb_chats where id = p_id for update;
  if c.id is null then raise exception 'حُذفت هذه المحادثة · حدّث الصفحة'; end if;
  return c;
end $$;
revoke all on function private.wb_me(), private.wb_get(bigint) from public, anon, authenticated;

create or replace function public.wb_page() returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare m0 timestamptz := (date_trunc('month', now() at time zone 'Asia/Riyadh')) at time zone 'Asia/Riyadh';
begin
  perform private.bot_guard();
  return jsonb_build_object('me', private.wb_me(), 'mgr', private.is_manager(),
    'cfg', coalesce((select jsonb_object_agg(k, v) from public.wb_cfg), '{}'),
    'staff', coalesce((select jsonb_agg(jsonb_build_object('name', s.name, 'spec', s.spec) order by s.ord, s.id) from public.co_staff s where s."on"), '[]'),
    'chats', coalesce((select jsonb_agg(to_jsonb(c) || jsonb_build_object('last', (select jsonb_build_object('d', m.dir, 'b', left(m.body, 120)) from public.wb_msgs m where m.chat_id = c.id and m.dir in ('in', 'bot', 'out') order by m.id desc limit 1)) order by c.last_at desc)
      from (select * from public.wb_chats order by last_at desc limit 300) c), '[]'),
    'rep', jsonb_build_object(
      'chats', (select count(*) from public.wb_chats c where c.last_at >= m0),
      'bot', (select count(*) from public.wb_chats c where c.last_at >= m0 and exists (select 1 from public.wb_msgs m where m.chat_id = c.id and m.dir = 'bot') and not exists (select 1 from public.wb_msgs m where m.chat_id = c.id and m.dir = 'out')),
      'avg', (select round(avg(m.wait_s)) from public.wb_msgs m where m.at >= m0 and m.wait_s is not null),
      'sent', (select count(*) from public.wb_msgs m where m.at >= m0 and m.dir in ('bot', 'out')),
      'who', coalesce((select jsonb_agg(jsonb_build_object('n', n, 'c', c, 'a', a) order by c desc) from (select m.by_name n, count(distinct m.chat_id) c, round(avg(m.wait_s)) a from public.wb_msgs m where m.at >= m0 and m.dir = 'out' and m.by_name is not null group by 1) x), '[]'),
      'q', coalesce((select jsonb_agg(jsonb_build_object('q', q, 'n', n) order by n desc, q) from (select min(m.body) q, count(*) n from public.wb_msgs m where m.at >= m0 and m.dir = 'in' and length(m.body) between 6 and 120 group by private.bot_norm(m.body) order by 2 desc, 1 limit 8) x), '[]')));
end $$;

create or replace function public.wb_chat(p_id bigint) returns jsonb language plpgsql security definer set search_path to '' as $$
declare c public.wb_chats := private.wb_get(p_id);
begin
  if c.unread > 0 then update public.wb_chats set unread = 0 where id = p_id; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'd', m.dir, 'b', m.body, 'by', m.by_name, 's', m.state, 'at', m.at) order by m.id) from (select * from public.wb_msgs where chat_id = p_id order by id desc limit 300) m), '[]');
end $$;

-- تجربة: الموظف يكتب كأنه العميل، ورد جيجي يُحسب في الصفحة نفسها. لا تدخل منها محادثة عميل حقيقي
create or replace function public.wb_try(p_id bigint, p_ph text, p_text text, p_bot text, p_human boolean, p_stop boolean) returns bigint language plpgsql security definer set search_path to '' as $$
declare c public.wb_chats; v_t text := left(btrim(coalesce(p_text, '')), 1000); v_b text := left(btrim(coalesce(p_bot, '')), 4000); v_ph text := private.co_phone(p_ph); n bigint;
begin
  perform private.bot_guard();
  if v_t = '' then raise exception 'اكتب رسالة العميل'; end if;
  if p_id is null then
    if coalesce(p_ph, '') <> '' and v_ph !~ '^05[0-9]{8}$' then raise exception 'رقم الجوال لازم يبدأ بـ 05 ويكون 10 أرقام'; end if;
    delete from public.wb_chats where src = 'try' and last_at < now() - interval '7 days';
    if (select count(*) from public.wb_chats where src = 'try') >= 50 then raise exception 'التجارب كثيرة · اضغط «إعادة الأمثلة من جديد» ثم جرّب'; end if;
    insert into public.wb_chats(src, name, ph) values ('try', 'تجربة ' || coalesce(private.wb_me(), 'موظف'), v_ph) returning * into c;
  else
    c := private.wb_get(p_id);
    if c.src = 'wa' then raise exception 'هذه محادثة عميل حقيقي · التجربة لا تكتب فيها'; end if;
  end if;
  insert into public.wb_msgs(chat_id, dir, body) values (c.id, 'in', v_t);
  if v_b <> '' then insert into public.wb_msgs(chat_id, dir, body, by_name, state) values (c.id, 'bot', v_b, 'جيجي', 'تجربة'); end if;
  if p_human and c.bot and p_stop then insert into public.wb_msgs(chat_id, dir, body) values (c.id, 'sys', 'توقفت جيجي، والمحادثة بانتظار موظف'); end if;
  update public.wb_chats set st = case when p_human then 'wait' when v_b <> '' then 'bot' else 'wait' end, bot = bot and not (p_human and p_stop),
    wait_at = case when p_human or v_b = '' then coalesce(wait_at, now()) end, unread = unread + 1, in_at = now(), last_at = now() where id = c.id;
  return c.id;
end $$;

create or replace function public.wb_send(p_id bigint, p_text text, p_note boolean) returns void language plpgsql security definer set search_path to '' as $$
declare c public.wb_chats := private.wb_get(p_id); v text := left(btrim(coalesce(p_text, '')), 2000);
begin
  if v = '' then raise exception '%', case when p_note then 'اكتب الملاحظة' else 'اكتب الرد' end; end if;
  if p_note then insert into public.wb_msgs(chat_id, dir, body, by_name) values (p_id, 'note', v, private.wb_me()); return; end if;
  if c.src = 'wa' then raise exception 'لم يُربط رقم الواتساب الرسمي بعد'; end if;
  if c.in_at is null or c.in_at < now() - interval '24 hours' then raise exception 'انتهت 24 ساعة من آخر رسالة للعميل · واتساب لا يسمح بالرد المباشر'; end if;
  insert into public.wb_msgs(chat_id, dir, body, by_name, state, wait_s) values (p_id, 'out', v, private.wb_me(), 'تجربة', case when c.wait_at is not null then extract(epoch from now() - c.wait_at)::int end);
  update public.wb_chats set st = 'open', bot = false, wait_at = null, unread = 0, who = coalesce(who, private.wb_me()), last_at = now() where id = p_id;
end $$;

create or replace function public.wb_to(p_id bigint, p_who text) returns void language plpgsql security definer set search_path to '' as $$
declare c public.wb_chats := private.wb_get(p_id); w text := coalesce(nullif(btrim(p_who), ''), private.wb_me());
begin
  if w <> private.wb_me() and not exists (select 1 from public.co_staff s where s.name = w and s."on") then raise exception 'هذا الموظف غير موجود في «موظفو التواصل»'; end if;
  if c.who is not distinct from w then return; end if;
  update public.wb_chats set who = w where id = p_id;
  insert into public.wb_msgs(chat_id, dir, body, by_name) values (p_id, 'sys', case when w = private.wb_me() then w || ' استلم المحادثة' else private.wb_me() || ' حوّل المحادثة إلى ' || w end, private.wb_me());
end $$;

-- الإنهاء يرجع الرد لجيجي في المحادثة القادمة
create or replace function public.wb_done(p_id bigint, p_done boolean) returns void language plpgsql security definer set search_path to '' as $$
declare c public.wb_chats := private.wb_get(p_id);
begin
  if (c.st = 'done') = p_done then return; end if;
  update public.wb_chats set st = case when p_done then 'done' else 'open' end, bot = p_done, wait_at = null, unread = 0 where id = p_id;
  insert into public.wb_msgs(chat_id, dir, body, by_name) values (p_id, 'sys', private.wb_me() || case when p_done then ' أنهى المحادثة' else ' أعاد فتح المحادثة' end, private.wb_me());
end $$;

-- الأمثلة: تُجهَّز أول مرة، أو من جديد بطلب الموظف (تحذف الأمثلة والتجارب فقط)
create or replace function public.wb_demo(p_again boolean) returns void language plpgsql security definer set search_path to '' as $$
declare i bigint; me text;
begin
  perform private.bot_guard(); me := private.wb_me();
  perform pg_advisory_xact_lock(3, hashtext('wb_demo'));
  if p_again then delete from public.wb_chats where src in ('demo', 'try'); elsif exists (select 1 from public.wb_chats) then return; end if;
  insert into public.wb_chats(src, name, ph, info, st, unread, in_at, last_at) values ('demo', 'عميل تجريبي 3', '0500000003', '{"t":"استقدام · بنغلاديش","s":"تم التسليم","d":0}', 'done', 0, now() - interval '26 hours', now() - interval '26 hours') returning id into i;
  insert into public.wb_msgs(chat_id, dir, body, by_name, state, wait_s, at) values (i, 'in', 'وصلت العاملة الحمد لله، شكرًا لكم', null, null, null, now() - interval '26 hours'), (i, 'out', 'الله يسعدك، وإحنا في خدمتك طول فترة الضمان.', me, 'تجربة', 180, now() - interval '25 hours 57 minutes');
  insert into public.wb_chats(src, name, ph, st, unread, in_at, last_at) values ('demo', 'رقم جديد', '0500000004', 'bot', 1, now() - interval '50 minutes', now() - interval '50 minutes') returning id into i;
  insert into public.wb_msgs(chat_id, dir, body, by_name, state, at) values (i, 'in', 'وين موقعكم؟', null, null, now() - interval '50 minutes'), (i, 'bot', 'حياك الله 🌷 مكتبنا في نجران، حي الفيصلية، شارع الملك فيصل بن عبدالعزيز.', 'جيجي', 'تجربة', now() - interval '50 minutes');
  insert into public.wb_chats(src, name, ph, info, st, unread, in_at, last_at) values ('demo', 'عميل تجريبي 2', '0500000002', '{"t":"استقدام · كينيا","s":"تصريح السفر","d":0}', 'bot', 1, now() - interval '25 minutes', now() - interval '25 minutes') returning id into i;
  insert into public.wb_msgs(chat_id, dir, body, by_name, state, at) values (i, 'in', 'وين وصل طلبي؟', null, null, now() - interval '25 minutes'), (i, 'bot', 'طلبك في مرحلة: تصريح السفر. ونبلغك أول ما ينتقل للمرحلة التالية 🌷', 'جيجي', 'تجربة', now() - interval '25 minutes');
  insert into public.wb_chats(src, name, ph, info, st, bot, unread, wait_at, in_at, last_at) values ('demo', 'عميل تجريبي 1', '0500000001', '{"t":"استقدام · إثيوبيا","s":"التفييز","d":1500}', 'wait', false, 1, now() - interval '12 minutes', now() - interval '12 minutes', now() - interval '12 minutes') returning id into i;
  insert into public.wb_msgs(chat_id, dir, body, by_name, state, at) values (i, 'in', 'وين وصل طلبي؟', null, null, now() - interval '14 minutes'), (i, 'bot', 'طلبك في مرحلة: التفييز. ونبلغك أول ما ينتقل للمرحلة التالية 🌷', 'جيجي', 'تجربة', now() - interval '14 minutes'), (i, 'in', 'أبي أكلّم موظف', null, null, now() - interval '12 minutes'), (i, 'sys', 'توقفت جيجي، والمحادثة بانتظار موظف', null, null, now() - interval '12 minutes');
end $$;

-- الإعدادات: bot (الرد الآلي) · auto (الرسائل التلقائية والحد الشهري) · link (خطوات الربط، وهي علامات للمتابعة فقط)
create or replace function public.wb_cfg_save(p_k text, p jsonb) returns void language plpgsql security definer set search_path to '' as $$
declare v jsonb; was jsonb; n numeric; x text;
begin
  perform private.bot_guard();
  if p_k = 'bot' then
    if btrim(coalesce(p->>'hi', '')) = '' or btrim(coalesce(p->>'away', '')) = '' then raise exception 'اكتب رسالة الترحيب ورسالة خارج الدوام'; end if;
    if coalesce(p->>'late', '') !~ '^\d{1,3}$' or (p->>'late')::int not between 1 and 240 then raise exception 'دقائق التنبيه من 1 إلى 240'; end if;
    v := jsonb_build_object('hi', left(btrim(p->>'hi'), 600), 'away', left(btrim(p->>'away'), 600), 'jiji', coalesce((p->>'jiji')::boolean, true), 'stop', coalesce((p->>'stop')::boolean, true), 'late', (p->>'late')::int);
  elsif p_k = 'auto' then
    if coalesce(p->>'cap', '') !~ '^\d{1,6}$' then raise exception 'اكتب الحد الشهري بالأرقام'; end if;
    v := jsonb_build_object('cap', (p->>'cap')::int);
    foreach x in array array['contract', 'visa', 'ticket', 'arrive', 'offer'] loop v := v || jsonb_build_object(x, coalesce((p->>x)::boolean, false)); end loop;
    foreach x in array array['t_contract', 't_visa'] loop
      if btrim(coalesce(p->>x, '')) <> '' then v := v || jsonb_build_object(x, left(btrim(p->>x), 1000)); end if;
    end loop;
  elsif p_k = 'link' then
    n := (p->>'i')::int; if n is null or n not between 1 and 6 then raise exception 'خطوة غير معروفة'; end if;
    select c.v into v from public.wb_cfg c where c.k = 'link' for update; v := coalesce(v, '{}');
    v := case when (p->>'on')::boolean then v || jsonb_build_object(n::int::text, jsonb_build_object('by', private.wb_me(), 'at', now())) else v - n::int::text end;
  else raise exception 'إعداد غير معروف'; end if;
  select c.v into was from public.wb_cfg c where c.k = p_k;
  insert into public.wb_cfg(k, v) values (p_k, v) on conflict (k) do update set v = excluded.v;
  perform private.audit('تعديل', 'الواتساب والرد الآلي', case p_k when 'bot' then 'إعدادات الرد الآلي' when 'auto' then 'الرسائل التلقائية' else 'خطوات الربط' end, was::text, v::text);
end $$;

revoke all on function public.wb_page(), public.wb_chat(bigint), public.wb_try(bigint, text, text, text, boolean, boolean), public.wb_send(bigint, text, boolean), public.wb_to(bigint, text), public.wb_done(bigint, boolean), public.wb_demo(boolean), public.wb_cfg_save(text, jsonb) from public, anon, authenticated;
grant execute on function public.wb_page(), public.wb_chat(bigint), public.wb_try(bigint, text, text, text, boolean, boolean), public.wb_send(bigint, text, boolean), public.wb_to(bigint, text), public.wb_done(bigint, boolean), public.wb_demo(boolean), public.wb_cfg_save(text, jsonb) to authenticated;
