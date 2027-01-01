import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { modules } from '../lib/academics.ts';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exams = JSON.parse(fs.readFileSync(path.join(root, 'data/exams.json'), 'utf8'));
const quote = v => v == null ? 'null' : "'" + String(v).replace(/'/g, "''") + "'";
const json = v => quote(JSON.stringify(v)) + '::jsonb';
const sql = ['begin;'];
sql.push("insert into academic_years (id,slug,name) values (1,'gi','1re année GI'),(2,'giia2','2e année GIIA2') on conflict (id) do update set slug=excluded.slug,name=excluded.name;");
sql.push("insert into semesters (id,academic_year,name) values (1,1,'S1'),(2,1,'S2'),(3,2,'S3'),(4,2,'S4') on conflict (id) do update set academic_year=excluded.academic_year,name=excluded.name;");
for (const m of modules) sql.push('insert into modules (slug,semester_id,name,display_order,icon) values (' +
  [quote(m.slug), m.semester, quote(m.name), m.order, quote(m.icon)].join(',') +
  ') on conflict (slug) do update set semester_id=excluded.semester_id,name=excluded.name,display_order=excluded.display_order,icon=excluded.icon;');
for (const e of exams) {
  const academicModule = modules.find(m => m.exams.includes(e.id));
  if (!academicModule) throw new Error('Module absent pour ' + e.id);
  sql.push('insert into exams (id,module_id,title,source,groups,published) values (' +
    [quote(e.id), quote(academicModule.slug), quote(e.title), quote(e.source), json(e.groups), 'true'].join(',') +
    ') on conflict (id) do update set module_id=excluded.module_id,title=excluded.title,source=excluded.source,groups=excluded.groups;');
  for (const q of e.questions) {
    const id = e.id + ':' + q.id;
    sql.push('insert into questions (id,exam_id,position,kind,prompt,explanation,points,source_data) values (' +
      [quote(id), quote(e.id), q.id, quote(q.type), quote(q.prompt), quote(q.why), q.points ?? 'null', json(q.raw)].join(',') +
      ') on conflict (id) do update set kind=excluded.kind,prompt=excluded.prompt,explanation=excluded.explanation,points=excluded.points,source_data=excluded.source_data;');
    q.options.forEach((o, i) => sql.push('insert into question_options (question_id,position,content) values (' +
      [quote(id), i, quote(o)].join(',') + ') on conflict (question_id,position) do update set content=excluded.content;'));
  }
}
for (const [id, title, desc] of [['first','Premier pas','Terminer un examen'],['streak','En rythme','Réviser trois jours de suite'],['explorer','Explorateur','Terminer cinq examens différents']])
  sql.push('insert into achievements (id,title,description) values (' + [id,title,desc].map(quote).join(',') + ') on conflict (id) do update set title=excluded.title,description=excluded.description;');
sql.push('commit;');
fs.writeFileSync(path.join(root, 'supabase/seed.sql'), sql.join('\n') + '\n');
