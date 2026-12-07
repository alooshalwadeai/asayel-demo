-- 1) استعادة كلمة المرور: تقبل التاريخ المسجّل (ميلادي) أو الهجري الأصلي المحفوظ في profile.dob_h
--    ولغير السعودي (هوية تبدأ بـ 2) يكون التاريخ هو تاريخ انتهاء الإقامة
create or replace function public.cust_recover(p_ph text, p_nid text, p_dob text, p_pw text)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare a public.cust_accounts;
begin
  if not private.cust_pw_ok(p_pw) then raise exception 'كلمة المرور الجديدة 8 أرقام، ولا يتكرر نفس الرقم أكثر من 4 مرات'; end if;
  select * into a from public.cust_accounts where ph = p_ph for update;
  if a.ph is null then raise exception 'هذا الجوال غير مسجّل · سجّل حسابًا جديدًا'; end if;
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
end $function$;

-- 2) منع حجز العاملة مرتين: الاعتماد على رقم الجواز وليس الاسم
--    (إذا لم يتوفر جواز في الطلب ولا في سيرتها يُرجع للاسم كما كان)
create or replace function asayel_booking.guard_order()
 returns trigger language plpgsql set search_path to ''
as $function$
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
end $function$;

drop trigger guard_recruitment_order on public.rec_orders;
create trigger guard_recruitment_order before insert or update of worker_name, nat, worker_passport, visa, status on public.rec_orders
  for each row execute function asayel_booking.guard_order();
