-- ربط أسماء «الموظفون» في الدخول بقائمة الموظفين في «الرواتب والحوافز» (طلب علي 2026-12-08)
-- تغيير الاسم في الرواتب يغيّره في شاشة الدخول والعكس، وكل موظف جديد يُضاف تلقائيًا لقائمة الرواتب

create or replace function private.hr_name_to_staff()
 returns trigger language plpgsql security definer set search_path to ''
as $f$
declare nm text := left(trim(new.name), 60);
begin
  if new.staff_id is null or new.name is not distinct from old.name then return new; end if;
  if exists (select 1 from public.staff s where s.name = nm and s.id <> new.staff_id) then
    raise exception 'الاسم «%» مستخدم لموظف آخر في البرنامج · اختر اسمًا مختلفًا', nm;
  end if;
  update public.staff set name = nm where id = new.staff_id and name is distinct from nm;
  return new;
end $f$;
drop trigger if exists hr_name_to_staff on public.hr_employees;
create trigger hr_name_to_staff after update of name on public.hr_employees
  for each row execute function private.hr_name_to_staff();

create or replace function private.staff_to_hr()
 returns trigger language plpgsql security definer set search_path to ''
as $f$
begin
  if tg_op = 'INSERT' then
    if not new.is_manager and not exists (select 1 from public.hr_employees e where e.staff_id = new.id) then
      insert into public.hr_employees (staff_id, name, by_name) values (new.id, new.name, 'تلقائي من حسابات الدخول');
    end if;
  elsif new.name is distinct from old.name then
    update public.hr_employees set name = new.name where staff_id = new.id and name is distinct from new.name;
  end if;
  return new;
end $f$;
drop trigger if exists staff_to_hr on public.staff;
create trigger staff_to_hr after insert or update of name on public.staff
  for each row execute function private.staff_to_hr();
