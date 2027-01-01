create table profiles (
  id uuid primary key default gen_random_uuid(),
  google_identity text unique,
  full_name text not null,
  email text,
  avatar_url text,
  year integer,
  filiere text,
  student_group text,
  role text not null default 'student'
);
create table subjects (
  id text primary key,
  name text not null
);
create table exams (
  id text primary key,
  subject_id text not null references subjects(id),
  year integer not null,
  title text not null,
  source text not null,
  groups jsonb not null default '[]',
  published boolean not null default false,
  duration_minutes integer
);
create table questions (
  id text primary key,
  exam_id text not null references exams(id),
  position integer not null,
  kind text not null,
  prompt text not null,
  explanation text,
  points numeric,
  source_data jsonb not null,
  unique (exam_id, position)
);
create table question_options (
  question_id text not null references questions(id),
  position integer not null,
  content text not null,
  primary key (question_id, position)
);
create table attempts (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id),
  exam_id text not null references exams(id),
  mode text not null,
  position integer not null default 0,
  elapsed_seconds integer not null default 0,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  earned_points numeric,
  possible_points numeric
);
create table attempt_answers (
  attempt_id uuid not null references attempts(id),
  question_id text not null references questions(id),
  value jsonb,
  flagged boolean not null default false,
  primary key (attempt_id, question_id)
);
create table daily_activity (
  profile_id uuid not null references profiles(id),
  activity_date date not null,
  primary key (profile_id, activity_date)
);
create table achievements (
  id text primary key,
  title text not null,
  description text not null
);
create table student_achievements (
  profile_id uuid not null references profiles(id),
  achievement_id text not null references achievements(id),
  earned_at timestamptz not null default now(),
  primary key (profile_id, achievement_id)
);
