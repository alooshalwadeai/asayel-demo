-- الاستغناء عن Floot (قرار علي 13/12/2026 بعد انتهاء رصيد استضافة Floot):
-- التعديل في الإيواء صار من برنامجنا فقط. يتوقف استقبال الربط من Floot، وتعود دوال الحفظ والحذف والاسترجاع والمرفقات.
-- shelter_save يطابق آخر نسخة من Floot، ومعها: عند تغيير الحالة من «تحت إجراءات النقل» إلى حالة أخرى
-- تُلغى التجربة ويُحفظ trialEnd = {date, to, from, sponsor} لتبقى العاملة في التقارير مع «تحولت بتاريخ … إلى …».

-- 1) إيقاف الربط من Floot (يبقى الحساب والدوال للرجوع فقط)
revoke execute on function public.shelter_sync(jsonb, jsonb, jsonb), public.shelter_sync_state() from authenticated;
drop policy if exists sh_files_sync on storage.objects;

-- 2) الحفظ
create or replace function public.shelter_save(p_slot int, p_version int, p_record jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare ex public.shelter_residents; old jsonb; r jsonb := p_record; today date := (now() at time zone 'Asia/Riyadh')::date; n int; hist jsonb; saved public.shelter_residents; arch timestamptz; kind text; m text[];
begin
  if not private.sh_can('edit') then raise exception 'no_perm' using hint = 'ليست لديك صلاحية تعديل الإيواء'; end if;
  perform pg_advisory_xact_lock(923892);
  if coalesce(p_slot, 0) > 0 then
    select * into ex from public.shelter_residents where slot = p_slot for update;
    if ex.slot is null or ex.version <> p_version or ex.archived_at is not null or ex.deleted_at is not null then raise exception 'السجل تغيّر أو انتقل للأرشيف؛ حدّث الصفحة.'; end if;
    old := ex.record;
  end if;
  if not private.sh_can('admin') and coalesce(r->>'direction', '') <> coalesce(old->>'direction', '') then raise exception 'توجيه المدير لمن لديه صلاحية مدير الإيواء فقط'; end if;
  -- توحيد البيانات كما في Floot
  r := jsonb_set(r, '{passport}', to_jsonb(private.sh_pp(r->>'passport')));
  r := jsonb_set(r, '{name}', to_jsonb(btrim(coalesce(r->>'name', ''))));
  if r->>'status' = 'shelter' and coalesce((r->>'trial')::boolean, false) then r := jsonb_set(r, '{status}', '"transfer"'); end if;
  if coalesce(r->>'status', '') not in ('shelter','wants_transfer','transfer','exit','returned') then r := jsonb_set(r, '{status}', '"shelter"'); end if;
  r := jsonb_set(r, '{trial}', to_jsonb(r->>'status' = 'transfer'));
  m := regexp_match(coalesce(r->>'office', ''), '^(.*?)\s+([0-9٠-٩]+)$');
  if m is not null then r := r || jsonb_build_object('office', btrim(m[1]), 'officeNumber', coalesce(nullif(r->>'officeNumber', ''), m[2])); end if;
  if jsonb_typeof(r->'unpaidDays') = 'number' then r := jsonb_set(r, '{dues}', to_jsonb(ceil((r->>'unpaidDays')::numeric * 1000 / 30))); end if;
  if (jsonb_typeof(r->'receivedAmount') = 'number') <> (coalesce(r->>'receivedFrom', '') in ('sponsor', 'worker')) then raise exception 'أدخل المبلغ المستلم وحدد الاستلام من الكفيل أو العاملة، أو اترك الحقلين فارغين.'; end if;
  if btrim(coalesce(r->>'name', '')) = '' then raise exception 'أدخل اسم العاملة'; end if;
  if coalesce(r->>'passport', '') = '' then raise exception 'أدخل رقم الجواز؛ فهو الرقم الموحد للعاملة'; end if;
  if coalesce(r->>'arrival', '') <> '' and (r->>'arrival')::date > today then raise exception 'تاريخ دخول المملكة لا يكون في المستقبل'; end if;
  if coalesce(r->>'shelter', '') <> '' and (r->>'shelter')::date > today then raise exception 'تاريخ الإيواء لا يكون في المستقبل'; end if;
  if coalesce(r->>'shelter', '') <> '' and (coalesce(r->>'arrival', '') = '' or (r->>'shelter')::date < (r->>'arrival')::date) then raise exception 'أدخل تاريخ الدخول أولًا؛ الإيواء لا يسبق الدخول'; end if;
  if coalesce((r->>'transferDeposit')::numeric, 0) > coalesce((r->>'transferCost')::numeric, 0) then raise exception 'مقدم النقل لا يتجاوز تكلفة النقل'; end if;
  if coalesce((r->>'ticket')::boolean, false) and coalesce(r->>'ticketValidUntil', '') = '' then raise exception 'أدخل آخر يوم ساري للتذكرة'; end if;
  if coalesce((r->>'ticket')::boolean, false) and (coalesce(r->>'arrival', '') = '' or (coalesce(r->>'ticketDate', '') = '' and not (ex.slot is not null and (private.sh_can('admin') or (coalesce((old->>'ticket')::boolean, false) and coalesce(old->>'ticketDate', '') = ''))))) then raise exception 'أدخل تاريخ السفر وتاريخ دخول المملكة'; end if;
  if coalesce((r->>'transferCompleted')::boolean, false) and r->>'status' <> 'transfer' then raise exception 'اختر حالة «تحت إجراءات النقل» قبل إتمام النقل'; end if;
  if coalesce((r->>'transferCompleted')::boolean, false) and (coalesce(r->>'transferCompletedDate', '') = '' or btrim(coalesce(r->>'newSponsorName', '')) = '' or btrim(coalesce(r->>'newSponsorPhone', '')) = '') then raise exception 'أدخل اسم الكفيل الجديد وجواله وتاريخ النقل قبل الحفظ'; end if;
  if coalesce((r->>'returnCompleted')::boolean, false) and coalesce((r->>'transferCompleted')::boolean, false) then raise exception 'لا يمكن إتمام النقل والعودة في الوقت نفسه'; end if;
  if coalesce((r->>'returnCompleted')::boolean, false) and r->>'status' <> 'returned' then raise exception 'اختر حالة «للإصلاح والعودة إلى الكفيل» أولًا'; end if;
  if coalesce((r->>'returnCompleted')::boolean, false) and coalesce(r->>'shelter', '') = '' then raise exception 'أدخل تاريخ الإيواء لحساب مدة البقاء'; end if;
  -- تجربة النقل (طلب علي 13/12/2026)
  if r->>'status' = 'transfer' then r := jsonb_set(r, '{trialEnd}', 'null');
  elsif old is not null and old->>'status' = 'transfer' and not coalesce((r->>'transferCompleted')::boolean, false) then
    r := r || jsonb_build_object('trial', false, 'trialEnd', jsonb_build_object('date', today::text, 'to', r->>'status', 'from', coalesce(old->>'transferDate', ''), 'sponsor', coalesce(old->>'newSponsorName', '')));
  else r := jsonb_set(r, '{trialEnd}', coalesce(nullif(r->'trialEnd', 'null'::jsonb), old->'trialEnd', 'null'::jsonb));
  end if;
  if ex.slot is null then
    select count(*) into n from public.shelter_residents where archive_kind = 'returned' and deleted_at is null and private.sh_pp(record->>'passport') = r->>'passport';
    r := jsonb_set(r, '{visits}', to_jsonb(greatest(coalesce((r->>'visits')::int, 0), n + 1)));
    if n > 0 then
      select jsonb_build_object('name', r->>'name', 'count', n, 'visits', coalesce(jsonb_agg(jsonb_build_object('reason', coalesce(nullif(h.record->>'reason', ''), 'لم يسجل السبب'), 'date', coalesce(nullif(h.record->>'shelter', ''), (h.visit_started_at at time zone 'Asia/Riyadh')::date::text))), '[]'::jsonb))
        into hist from (select * from public.shelter_residents where archive_kind = 'returned' and deleted_at is null and private.sh_pp(record->>'passport') = r->>'passport' order by visit_started_at desc limit 2) h;
    end if;
  end if;
  if coalesce((r->>'transferCompleted')::boolean, false) then
    r := r || jsonb_build_object('previousSponsor', coalesce(nullif(old->>'sponsor', ''), r->>'sponsor'), 'previousSponsorIdentity', coalesce(nullif(old->>'identity', ''), r->>'identity'),
      'previousSponsorPhone', coalesce(nullif(old->>'phone', ''), r->>'phone'), 'previousArrival', coalesce(nullif(old->>'arrival', ''), r->>'arrival'), 'previousShelter', coalesce(nullif(old->>'shelter', ''), r->>'shelter'),
      'sponsor', r->>'newSponsorName', 'phone', r->>'newSponsorPhone', 'identity', r->>'newSponsorIdentity', 'office', 'نقل كفالة');
  end if;
  if coalesce((r->>'returnCompleted')::boolean, false) or coalesce((r->>'transferCompleted')::boolean, false) then arch := now(); kind := case when (r->>'transferCompleted')::boolean then 'transferred' else 'returned' end; end if;
  if ex.slot is null then
    insert into public.shelter_residents(record, created_by_name, archived_at, archive_kind) values (r, private.sh_who(), arch, kind) returning * into saved;
  else
    update public.shelter_residents set record = r, version = version + 1, updated_at = now(), archived_at = arch, archive_kind = kind where slot = ex.slot returning * into saved;
  end if;
  perform private.audit(case when ex.slot is null then 'إضافة' else 'تعديل' end, 'الإيواء', 'عاملة ' || (r->>'name') || ' · جواز ' || (r->>'passport'), coalesce(old->>'status', '—'), coalesce(kind, r->>'status'));
  return jsonb_build_object('row', jsonb_build_object('slot', saved.slot, 'version', saved.version, 'record', saved.record, 'createdByName', saved.created_by_name), 'archived', saved.archived_at is not null, 'previousVisitAlert', hist);
end $$;

-- 3) قراءة سجل واحد للتعديل (الحالي أو الأرشيف) مع الصلاحيات
create or replace function public.shelter_get(p_slot int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare x public.shelter_residents;
begin
  if not private.sh_can('view') then raise exception 'no_perm' using hint = 'ليست لديك صلاحية الإيواء'; end if;
  select * into x from public.shelter_residents where slot = p_slot and deleted_at is null;
  if x.slot is null then return null; end if;
  return jsonb_build_object('slot', x.slot, 'version', x.version, 'record', x.record, 'archiveKind', x.archive_kind, 'archived', x.archived_at is not null,
    'can', jsonb_build_object('edit', private.sh_can('edit'), 'admin', private.sh_can('admin')));
end $$;

-- 4) إعادة تشغيل دوال التعديل ورفع المرفقات
revoke all on function public.shelter_get(int) from public, anon;
grant execute on function public.shelter_save(int, int, jsonb), public.shelter_delete(int, int), public.shelter_restore(int, int), public.shelter_attach(int, text, text, text, int), public.shelter_passport(text), public.shelter_get(int) to authenticated;
drop policy if exists sh_files_write on storage.objects;
create policy sh_files_write on storage.objects for insert to authenticated with check (bucket_id = 'shelter' and (select private.sh_can('edit')));
