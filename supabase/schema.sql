-- =====================================================================
--  24CS2003 Cloud and Edge Computing — Course Coordination Portal
--  Karunya Institute of Technology and Sciences
--  Run this ONCE in Supabase → SQL Editor (whole file).
--  Then edit the coordinator email at the bottom (section 8) and run it.
-- =====================================================================

-- 1. ROSTER: only emails listed here (and ending in @karunya.edu) can use the portal
create table if not exists public.allowed_users (
  email       text primary key check (email ~* '^[^@]+@karunya\.edu$'),
  full_name   text,
  role        text not null default 'faculty' check (role in ('coordinator','faculty')),
  sections    text,                       -- e.g. "CSE-A, CSE-B"
  added_at    timestamptz not null default now()
);

-- Helper functions (security definer so RLS on allowed_users doesn't recurse)
create or replace function public.my_email() returns text
language sql stable as $$ select lower(coalesce(auth.jwt() ->> 'email','')) $$;

create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select public.my_email() like '%@karunya.edu'
     and exists (select 1 from public.allowed_users where lower(email) = public.my_email());
$$;

create or replace function public.is_coordinator() returns boolean
language sql stable security definer set search_path = public as $$
  select public.my_email() like '%@karunya.edu'
     and exists (select 1 from public.allowed_users
                 where lower(email) = public.my_email() and role = 'coordinator');
$$;

-- 2. COURSE MATERIALS (PPT, notes, lab, question bank, syllabus copies, links)
create table if not exists public.materials (
  id            bigint generated always as identity primary key,
  module        int  not null default 0 check (module between 0 and 6),   -- 0 = general
  category      text not null,
  title         text not null,
  description   text,
  file_path     text,          -- path inside storage bucket 'course-files'
  file_name     text,
  file_size     bigint,
  link_url      text check (link_url is null or link_url ~* '^https://'),
  uploaded_by   uuid not null default auth.uid(),
  uploader_email text not null default public.my_email(),
  uploader_name text,
  created_at    timestamptz not null default now()
);

-- 3. ANNOUNCEMENTS (coordinator → all faculty)
create table if not exists public.announcements (
  id           bigint generated always as identity primary key,
  title        text not null,
  body         text not null,
  pinned       boolean not null default false,
  due_date     date,
  author_email text not null default public.my_email(),
  author_name  text,
  created_at   timestamptz not null default now()
);

-- 4. DISCUSSION FORUM
create table if not exists public.threads (
  id            bigint generated always as identity primary key,
  title         text not null,
  body          text not null,
  module        int not null default 0 check (module between 0 and 6),
  author_id     uuid not null default auth.uid(),
  author_email  text not null default public.my_email(),
  author_name   text,
  reply_count   int not null default 0,
  last_activity timestamptz not null default now(),
  created_at    timestamptz not null default now()
);

create table if not exists public.posts (
  id           bigint generated always as identity primary key,
  thread_id    bigint not null references public.threads(id) on delete cascade,
  body         text not null,
  author_id    uuid not null default auth.uid(),
  author_email text not null default public.my_email(),
  author_name  text,
  created_at   timestamptz not null default now()
);

create or replace function public.bump_thread() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update threads set reply_count = reply_count + 1, last_activity = now() where id = new.thread_id;
  elsif tg_op = 'DELETE' then
    update threads set reply_count = greatest(reply_count - 1, 0) where id = old.thread_id;
  end if;
  return null;
end $$;
drop trigger if exists trg_bump_thread on public.posts;
create trigger trg_bump_thread after insert or delete on public.posts
  for each row execute function public.bump_thread();

-- 5. SYLLABUS COVERAGE TRACKER (each faculty, per module, per section)
create table if not exists public.coverage (
  email      text not null default public.my_email(),
  section    text not null default '',
  module     int  not null check (module between 1 and 6),
  status     text not null default 'not_started' check (status in ('not_started','in_progress','completed')),
  hours      int  not null default 0 check (hours between 0 and 20),
  updated_at timestamptz not null default now(),
  primary key (email, section, module)
);

-- 6. ROW LEVEL SECURITY
alter table public.allowed_users enable row level security;
alter table public.materials     enable row level security;
alter table public.announcements enable row level security;
alter table public.threads       enable row level security;
alter table public.posts         enable row level security;
alter table public.coverage      enable row level security;

-- roster
drop policy if exists roster_read  on public.allowed_users;
drop policy if exists roster_write on public.allowed_users;
create policy roster_read  on public.allowed_users for select using (public.is_member());
create policy roster_write on public.allowed_users for all
  using (public.is_coordinator()) with check (public.is_coordinator());

-- materials
drop policy if exists mat_read on public.materials;
drop policy if exists mat_ins  on public.materials;
drop policy if exists mat_mod  on public.materials;
drop policy if exists mat_del  on public.materials;
create policy mat_read on public.materials for select using (public.is_member());
create policy mat_ins  on public.materials for insert with check (public.is_member() and uploaded_by = auth.uid());
create policy mat_mod  on public.materials for update using (uploaded_by = auth.uid() or public.is_coordinator());
create policy mat_del  on public.materials for delete using (uploaded_by = auth.uid() or public.is_coordinator());

-- announcements
drop policy if exists ann_read  on public.announcements;
drop policy if exists ann_write on public.announcements;
create policy ann_read  on public.announcements for select using (public.is_member());
create policy ann_write on public.announcements for all
  using (public.is_coordinator()) with check (public.is_coordinator());

-- forum
drop policy if exists thr_read on public.threads;
drop policy if exists thr_ins  on public.threads;
drop policy if exists thr_del  on public.threads;
create policy thr_read on public.threads for select using (public.is_member());
create policy thr_ins  on public.threads for insert with check (public.is_member() and author_id = auth.uid());
create policy thr_del  on public.threads for delete using (author_id = auth.uid() or public.is_coordinator());

drop policy if exists post_read on public.posts;
drop policy if exists post_ins  on public.posts;
drop policy if exists post_del  on public.posts;
create policy post_read on public.posts for select using (public.is_member());
create policy post_ins  on public.posts for insert with check (public.is_member() and author_id = auth.uid());
create policy post_del  on public.posts for delete using (author_id = auth.uid() or public.is_coordinator());

-- coverage
drop policy if exists cov_read  on public.coverage;
drop policy if exists cov_write on public.coverage;
create policy cov_read  on public.coverage for select using (public.is_member());
create policy cov_write on public.coverage for all
  using (public.is_member() and email = public.my_email())
  with check (public.is_member() and email = public.my_email());

-- 7. FILE STORAGE (private bucket, 50 MB per file)
insert into storage.buckets (id, name, public, file_size_limit)
values ('course-files', 'course-files', false, 52428800)
on conflict (id) do update set file_size_limit = excluded.file_size_limit;

drop policy if exists cf_read on storage.objects;
drop policy if exists cf_ins  on storage.objects;
drop policy if exists cf_del  on storage.objects;
create policy cf_read on storage.objects for select
  using (bucket_id = 'course-files' and public.is_member());
create policy cf_ins on storage.objects for insert
  with check (bucket_id = 'course-files' and public.is_member());
create policy cf_del on storage.objects for delete
  using (bucket_id = 'course-files' and (owner = auth.uid() or public.is_coordinator()));

-- 8. SEED THE COURSE COORDINATOR  ← change the email to your own kmail, then run
insert into public.allowed_users (email, full_name, role, sections)
values ('nwengineer@karunya.edu', 'Dr. M. Manicka Raja', 'coordinator', '')
on conflict (email) do update set role = 'coordinator';
