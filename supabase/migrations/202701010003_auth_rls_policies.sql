-- Enable RLS on all tables
alter table profiles enable row level security;
alter table academic_years enable row level security;
alter table semesters enable row level security;
alter table modules enable row level security;
alter table exams enable row level security;
alter table questions enable row level security;
alter table question_options enable row level security;
alter table attempts enable row level security;
alter table attempt_answers enable row level security;
alter table daily_activity enable row level security;
alter table achievements enable row level security;
alter table student_achievements enable row level security;

-- Profiles: students can read/update their own profile
create policy "Users can read own profile" on profiles for select using (auth.uid() = id);
create policy "Users can update own name" on profiles for update using (auth.uid() = id)
  with check (auth.uid() = id and year = (select year from profiles where id = auth.uid()) and filiere = (select filiere from profiles where id = auth.uid()));
create policy "Service role manages profiles" on profiles for all using (auth.jwt() ->> 'role' = 'service_role');

-- Academic catalog: everyone reads
create policy "Everyone reads academic_years" on academic_years for select using (true);
create policy "Everyone reads semesters" on semesters for select using (true);
create policy "Everyone reads modules" on modules for select using (true);
create policy "Everyone reads published exams" on exams for select using (published = true);
create policy "Everyone reads questions" on questions for select using (
  exists (select 1 from exams where exams.id = questions.exam_id and exams.published = true)
);
create policy "Everyone reads question_options" on question_options for select using (
  exists (select 1 from questions q join exams e on e.id = q.exam_id where q.id = question_options.question_id and e.published = true)
);

-- Attempts: students can manage their own, filtered by year
create policy "Students read own attempts" on attempts for select using (profile_id = auth.uid());
create policy "Students create own attempts" on attempts for insert with check (
  profile_id = auth.uid()
  and exists (
    select 1 from exams e
    join modules m on m.slug = e.module_id
    join semesters s on s.id = m.semester_id
    join profiles p on p.id = auth.uid()
    where e.id = attempts.exam_id
    and s.academic_year = p.year
    and e.published = true
  )
);
create policy "Students update own attempts" on attempts for update using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- Attempt answers
create policy "Students read own answers" on attempt_answers for select using (
  exists (select 1 from attempts where attempts.id = attempt_answers.attempt_id and attempts.profile_id = auth.uid())
);
create policy "Students write own answers" on attempt_answers for insert with check (
  exists (select 1 from attempts where attempts.id = attempt_answers.attempt_id and attempts.profile_id = auth.uid())
);
create policy "Students update own answers" on attempt_answers for update using (
  exists (select 1 from attempts where attempts.id = attempt_answers.attempt_id and attempts.profile_id = auth.uid())
);

-- Daily activity
create policy "Students manage own activity" on daily_activity for all using (profile_id = auth.uid());

-- Achievements: everyone reads definitions
create policy "Everyone reads achievements" on achievements for select using (true);
create policy "Students read own achievements" on student_achievements for select using (profile_id = auth.uid());

-- Email logs table (admin only via service role)
create table if not exists email_logs (
  id uuid primary key default gen_random_uuid(),
  recipient_email text not null,
  subject text not null,
  status text not null default 'pending',
  resend_id text,
  error text,
  sent_at timestamptz default now()
);
alter table email_logs enable row level security;

-- Audit logs table (admin only via service role)
create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references profiles(id),
  action text not null,
  target_type text,
  target_id text,
  reason text,
  metadata jsonb default '{}',
  ip text,
  user_agent text,
  created_at timestamptz default now()
);
alter table audit_logs enable row level security;

-- XP and streak tracking
alter table profiles add column if not exists xp integer not null default 0;
alter table profiles add column if not exists current_streak integer not null default 0;
alter table profiles add column if not exists is_active boolean not null default true;

-- Handle new user profile creation via trigger
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into profiles (id, email, full_name, first_name, last_name, year, filiere, cohort_start, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'first_name', '') || ' ' || coalesce(new.raw_user_meta_data ->> 'last_name', ''),
    new.raw_user_meta_data ->> 'first_name',
    new.raw_user_meta_data ->> 'last_name',
    (new.raw_user_meta_data ->> 'year')::integer,
    case when (new.raw_user_meta_data ->> 'year') = '1' then 'GI' else 'GIIA2' end,
    case when extract(month from now()) >= 7 then extract(year from now())::integer else (extract(year from now()) - 1)::integer end,
    'student'
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = case when profiles.full_name is null or profiles.full_name = '' then excluded.full_name else profiles.full_name end;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- Promotion function (scheduled or called manually)
create or replace function promote_students()
returns void as $$
begin
  update profiles
  set year = 2,
      filiere = 'GIIA2',
      promoted_at = now()
  where year = 1
    and cohort_start is not null
    and (cohort_start + 1) * 10000 + 701 <= (extract(year from now() at time zone 'Africa/Casablanca')::integer * 10000
      + extract(month from now() at time zone 'Africa/Casablanca')::integer * 100
      + extract(day from now() at time zone 'Africa/Casablanca')::integer)
    and promoted_at is null;
end;
$$ language plpgsql security definer;
