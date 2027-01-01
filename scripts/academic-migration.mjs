import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { modules } from '../lib/academics.ts';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const quote = s => "'" + String(s).replace(/'/g, "''") + "'";
const lines = [
  '-- Academic catalog migration. Existing exam identifiers and attempt references remain unchanged.',
  'begin;',
  'create table academic_years (\n  id integer primary key,\n  slug text not null unique,\n  name text not null\n);',
  'create table semesters (\n  id integer primary key,\n  academic_year integer not null references academic_years(id),\n  name text not null,\n  unique (academic_year, id),\n  check ((academic_year = 1 and id in (1,2)) or (academic_year = 2 and id in (3,4)))\n);',
  'create table modules (\n  slug text primary key,\n  semester_id integer not null references semesters(id),\n  name text not null,\n  display_order integer not null,\n  icon text not null,\n  published boolean not null default true,\n  unique (semester_id, display_order)\n);',
  "insert into academic_years values (1,'gi','1re année GI'),(2,'giia2','2e année GIIA2');",
  "insert into semesters values (1,1,'S1'),(2,1,'S2'),(3,2,'S3'),(4,2,'S4');",
];
for (const m of modules) lines.push('insert into modules (slug,semester_id,name,display_order,icon) values (' +
  [quote(m.slug), m.semester, quote(m.name), m.order, quote(m.icon)].join(',') + ') on conflict (slug) do nothing;');
lines.push('alter table exams add column module_id text references modules(slug);');
for (const m of modules) for (const exam of m.exams) lines.push('update exams set module_id=' + quote(m.slug) + ' where id=' + quote(exam) + ';');
lines.push(
  'alter table exams alter column module_id set not null;',
  'create index exams_module_idx on exams(module_id);',
  'create index modules_semester_idx on modules(semester_id);',
  'alter table exams drop column year;',
  'alter table exams drop column subject_id;',
  'alter table profiles add column cohort_start integer, add column promoted_at timestamptz, add column first_name text, add column last_name text;',
  "comment on column profiles.student_group is 'Deprecated legacy field; no longer used by the application.';",
  'commit;'
);
fs.writeFileSync(path.join(root, 'supabase/migrations/202701010002_academic_catalog.sql'), lines.join('\n') + '\n');
