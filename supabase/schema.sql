-- CHILLMAI database (Supabase / Postgres). Volunteers + volunteer hours + certificates, and cycling routes sent in by riders.
-- Run once in Supabase → SQL Editor → New query → paste this file → Run. Safe to run again (it only adds what is missing).
--
-- Who can do what
--   • Anyone (the public pages, "anon" key): only through the functions below (register_volunteer, check_in, my_record,
--     get_certificate, list_open_events, submit_route, public_routes). They can never read the tables directly, so
--     students' phone numbers, schools and guardians stay private.
--   • Team members (signed in on admin.html, and listed in cm_staff): read and edit everything.

create extension if not exists pgcrypto with schema extensions;

-- ── team ─────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists cm_staff(
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text,
  added_at timestamptz not null default now()
);
create or replace function cm_is_staff() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from cm_staff where user_id=auth.uid()) $$;

-- short random codes without look-alike letters (no 0/O, 1/I/L)
create or replace function cm_code(n int) returns text language sql volatile set search_path=public as $$
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789',(get_byte(b,i)%31)+1,1),'')
  from (select extensions.gen_random_bytes(n) b) x, generate_series(0,n-1) i $$;

-- ── volunteers ───────────────────────────────────────────────────────────────────────────────────────
create table if not exists cm_volunteers(
  id bigint generated always as identity primary key,
  code text not null unique default cm_code(8),          -- personal code: check-in, own record, certificate
  first_name text not null check (length(first_name) between 1 and 80),
  last_name  text not null check (length(last_name)  between 1 and 80),
  nickname   text check (length(nickname)<=40),
  school     text not null check (length(school) between 1 and 160),
  school_type text not null check (school_type in ('รัฐบาล','เอกชน','มหาวิทยาลัย/อาชีวะ','อื่น ๆ')),
  grade      text check (length(grade)<=40),
  age        int  check (age between 10 and 80),
  funding    text not null check (funding in ('กยศ.','นักเรียนทุน','ไม่ได้รับทุน')),
  phone      text not null check (length(phone) between 6 and 20),
  email      text check (length(email)<=120),
  line_id    text check (length(line_id)<=60),
  guardian_name  text check (length(guardian_name)<=120),
  guardian_phone text check (length(guardian_phone)<=20),
  consent_at timestamptz not null,                       -- PDPA consent (and the guardian's, for under 18)
  guardian_consent boolean not null default false,
  note text check (length(note)<=500),
  created_at timestamptz not null default now()
);

-- ── events (one QR per event for check-in) ──────────────────────────────────────────────────────────
create table if not exists cm_events(
  id bigint generated always as identity primary key,
  code text not null unique default cm_code(6),          -- goes in the check-in QR: checkin.html?e=CODE
  title text not null,
  kind text not null default 'จิตอาสา',                  -- e.g. ปลูกต้นไม้, ติดตั้งร่มเงา, Heat Hunt, อบรม
  place text,
  starts_at timestamptz not null,
  ends_at   timestamptz not null check (ends_at>starts_at),
  hours numeric(4,1) not null check (hours>0 and hours<=24), -- hours credited to each person who checks in
  open_minutes int not null default 60,                  -- check-in also allowed this long before start / after end
  is_public boolean not null default true,               -- listed on volunteer.html for sign-ups
  created_at timestamptz not null default now()
);

create table if not exists cm_attendance(
  id bigint generated always as identity primary key,
  event_id bigint not null references cm_events(id) on delete cascade,
  volunteer_id bigint not null references cm_volunteers(id) on delete cascade,
  checked_in_at timestamptz not null default now(),
  hours numeric(4,1) not null check (hours>=0 and hours<=24), -- copied from the event; staff can change it
  note text,
  unique(event_id,volunteer_id)
);

-- ── cycling routes sent in by riders ─────────────────────────────────────────────────────────────────
create table if not exists cm_routes(
  id bigint generated always as identity primary key,
  name text not null check (length(name) between 1 and 120),
  rider text check (length(rider)<=80),                  -- display name or club, shown on the map
  contact text check (length(contact)<=120),             -- private: only the team sees it
  how_often text check (length(how_often)<=60),
  time_of_day text check (length(time_of_day)<=60),
  note text check (length(note)<=600),
  geom jsonb not null,                                   -- GeoJSON LineString / MultiLineString (lon,lat), simplified in the browser
  length_km numeric(6,2),
  status text not null default 'รอตรวจ' check (status in ('รอตรวจ','อนุมัติ','ไม่ใช้')),
  created_at timestamptz not null default now()
);

-- ── row level security: tables are closed to the public; the team (cm_staff) can do everything ──────
alter table cm_staff enable row level security;
alter table cm_volunteers enable row level security;
alter table cm_events enable row level security;
alter table cm_attendance enable row level security;
alter table cm_routes enable row level security;
do $$ declare t text; begin
  foreach t in array array['cm_volunteers','cm_events','cm_attendance','cm_routes'] loop
    execute format('drop policy if exists staff_all on %I',t);
    execute format('create policy staff_all on %I for all to authenticated using (cm_is_staff()) with check (cm_is_staff())',t);
  end loop;
  drop policy if exists staff_read on cm_staff;
  create policy staff_read on cm_staff for select to authenticated using (cm_is_staff());
end $$;
revoke all on cm_staff,cm_volunteers,cm_events,cm_attendance,cm_routes from anon;  -- Supabase grants new tables to anon by default

-- ── public functions (the only way in for visitors) ──────────────────────────────────────────────────
create or replace function register_volunteer(p jsonb) returns jsonb language plpgsql volatile security definer set search_path=public as $$
declare v cm_volunteers; a int := nullif(p->>'age','')::int;
begin
  if coalesce(p->>'website','')<>'' then raise exception 'spam'; end if;    -- hidden honeypot field
  if not coalesce((p->>'consent')::boolean,false) then raise exception 'ต้องยินยอมให้เก็บข้อมูลก่อน'; end if;
  if a is not null and a<18 and (coalesce(p->>'guardian_name','')='' or coalesce(p->>'guardian_phone','')=''
     or not coalesce((p->>'guardian_consent')::boolean,false)) then
    raise exception 'ผู้สมัครอายุต่ำกว่า 18 ปี ต้องมีชื่อ เบอร์ และความยินยอมของผู้ปกครอง'; end if;
  insert into cm_volunteers(first_name,last_name,nickname,school,school_type,grade,age,funding,phone,email,line_id,
                            guardian_name,guardian_phone,guardian_consent,consent_at,note)
  values(trim(p->>'first_name'),trim(p->>'last_name'),nullif(trim(p->>'nickname'),''),trim(p->>'school'),p->>'school_type',
         nullif(trim(p->>'grade'),''),a,p->>'funding',trim(p->>'phone'),nullif(trim(p->>'email'),''),nullif(trim(p->>'line_id'),''),
         nullif(trim(p->>'guardian_name'),''),nullif(trim(p->>'guardian_phone'),''),coalesce((p->>'guardian_consent')::boolean,false),
         now(),nullif(trim(p->>'note'),''))
  returning * into v;
  return jsonb_build_object('code',v.code,'first_name',v.first_name);
end $$;

-- upcoming public events for the sign-up page (no check-in codes)
create or replace function list_open_events() returns table(title text,kind text,place text,starts_at timestamptz,ends_at timestamptz,hours numeric)
language sql stable security definer set search_path=public as $$
  select title,kind,place,starts_at,ends_at,hours from cm_events where is_public and ends_at>now()-interval '1 day' order by starts_at $$;

-- what the check-in page shows after the QR is scanned
create or replace function event_info(event_code text) returns jsonb language sql stable security definer set search_path=public as $$
  select jsonb_build_object('title',title,'kind',kind,'place',place,'starts_at',starts_at,'ends_at',ends_at,'hours',hours,
    'open',now() between starts_at-make_interval(mins=>open_minutes) and ends_at+make_interval(mins=>open_minutes))
  from cm_events where code=upper(trim(event_code)) $$;

create or replace function check_in(event_code text,volunteer_code text) returns jsonb language plpgsql volatile security definer set search_path=public as $$
declare e cm_events; v cm_volunteers; done boolean;
begin
  select * into e from cm_events where code=upper(trim(event_code));
  if e.id is null then raise exception 'ไม่พบกิจกรรมนี้ ลองสแกน QR ใหม่'; end if;
  if now() not between e.starts_at-make_interval(mins=>e.open_minutes) and e.ends_at+make_interval(mins=>e.open_minutes) then
    raise exception 'ยังไม่ถึงเวลาหรือหมดเวลาเช็กอินของกิจกรรมนี้'; end if;
  select * into v from cm_volunteers where code=upper(trim(volunteer_code));
  if v.id is null then raise exception 'ไม่พบรหัสจิตอาสานี้ ตรวจรหัสอีกครั้งหรือสมัครก่อน'; end if;
  insert into cm_attendance(event_id,volunteer_id,hours) values(e.id,v.id,e.hours)
  on conflict(event_id,volunteer_id) do nothing;
  get diagnostics done = row_count;
  return jsonb_build_object('name',v.first_name||' '||v.last_name,'event',e.title,'hours',e.hours,'already',not done,
    'total',(select coalesce(sum(hours),0) from cm_attendance where volunteer_id=v.id));
end $$;

-- a volunteer's own record / certificate, by personal code. Shows only what is printed on the certificate.
create or replace function get_certificate(volunteer_code text) returns jsonb language sql stable security definer set search_path=public as $$
  select jsonb_build_object('code',v.code,'name',v.first_name||' '||v.last_name,'school',v.school,'since',v.created_at,
    'total',coalesce((select sum(a.hours) from cm_attendance a where a.volunteer_id=v.id),0),
    'events',coalesce((select jsonb_agg(jsonb_build_object('title',e.title,'kind',e.kind,'place',e.place,'date',e.starts_at,'hours',a.hours) order by e.starts_at)
               from cm_attendance a join cm_events e on e.id=a.event_id where a.volunteer_id=v.id),'[]'::jsonb))
  from cm_volunteers v where v.code=upper(trim(volunteer_code)) $$;

create or replace function submit_route(p jsonb) returns bigint language plpgsql volatile security definer set search_path=public as $$
declare g jsonb := p->'geom'; n int; rid bigint;
begin
  if coalesce(p->>'website','')<>'' then raise exception 'spam'; end if;
  if g->>'type' not in ('LineString','MultiLineString') then raise exception 'เส้นทางต้องเป็นเส้น (LineString)'; end if;
  n := case g->>'type' when 'LineString' then jsonb_array_length(g->'coordinates')
       else (select sum(jsonb_array_length(x))::int from jsonb_array_elements(g->'coordinates') x) end;
  if n<2 or n>3000 then raise exception 'จำนวนจุดของเส้นทางต้องอยู่ระหว่าง 2–3,000 จุด'; end if;
  if length(g::text)>200000 then raise exception 'เส้นทางใหญ่เกินไป'; end if;
  insert into cm_routes(name,rider,contact,how_often,time_of_day,note,geom,length_km)
  values(trim(p->>'name'),nullif(trim(p->>'rider'),''),nullif(trim(p->>'contact'),''),nullif(p->>'how_often',''),
         nullif(p->>'time_of_day',''),nullif(trim(p->>'note'),''),g,nullif(p->>'length_km','')::numeric)
  returning id into rid;
  return rid;
end $$;

-- approved rider routes as GeoJSON for routes.html (no contact details)
create or replace function public_routes() returns jsonb language sql stable security definer set search_path=public as $$
  select jsonb_build_object('type','FeatureCollection','features',coalesce(jsonb_agg(jsonb_build_object('type','Feature','geometry',geom,
    'properties',jsonb_build_object('id',id,'name',name,'rider',rider,'how_often',how_often,'time_of_day',time_of_day,'length_km',length_km))
    order by id),'[]'::jsonb))
  from cm_routes where status='อนุมัติ' $$;

-- staff summary: hours per volunteer
create or replace view cm_volunteer_hours with (security_invoker=true) as
  select v.*, coalesce(sum(a.hours),0) total_hours, count(a.id) events
  from cm_volunteers v left join cm_attendance a on a.volunteer_id=v.id group by v.id;

revoke all on function register_volunteer(jsonb),list_open_events(),event_info(text),check_in(text,text),get_certificate(text),
  submit_route(jsonb),public_routes(),cm_code(int),cm_is_staff() from public;
revoke all on function cm_code(int),cm_is_staff() from anon;
revoke all on cm_volunteer_hours from anon;
grant execute on function register_volunteer(jsonb),list_open_events(),event_info(text),check_in(text,text),get_certificate(text),
  submit_route(jsonb),public_routes() to anon,authenticated;
grant execute on function cm_is_staff(),cm_code(int) to authenticated;
grant select,insert,update,delete on cm_volunteers,cm_events,cm_attendance,cm_routes to authenticated;
grant select on cm_staff,cm_volunteer_hours to authenticated;
