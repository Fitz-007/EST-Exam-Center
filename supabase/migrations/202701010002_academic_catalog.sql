-- Academic catalog migration. Existing exam identifiers and attempt references remain unchanged.
begin;
create table academic_years (
  id integer primary key,
  slug text not null unique,
  name text not null
);
create table semesters (
  id integer primary key,
  academic_year integer not null references academic_years(id),
  name text not null,
  unique (academic_year, id),
  check ((academic_year = 1 and id in (1,2)) or (academic_year = 2 and id in (3,4)))
);
create table modules (
  slug text primary key,
  semester_id integer not null references semesters(id),
  name text not null,
  display_order integer not null,
  icon text not null,
  published boolean not null default true,
  unique (semester_id, display_order)
);
insert into academic_years values (1,'gi','1re année GI'),(2,'giia2','2e année GIIA2');
insert into semesters values (1,1,'S1'),(2,1,'S2'),(3,2,'S3'),(4,2,'S4');
insert into modules (slug,semester_id,name,display_order,icon) values ('algorithmique',1,'Algorithmique',0,'⌘') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('analyse',1,'Analyse',1,'∑') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('architecture',1,'Architecture des ordinateurs',2,'▦') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('competences-numeriques',1,'Compétences numériques',3,'✦') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('francais',1,'Français',4,'Aa') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('programmation-c',1,'Programmation C',5,'C') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('python',1,'Python',6,'Py') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('systemes-information',1,'Systèmes d’information',7,'◈') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('algebre',2,'Algèbre',0,'∫') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('bdd-relationnelles',2,'Bases de données relationnelles et SQL',1,'▦') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('developpement-web',2,'Développement Web',2,'⌘') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('programmation-structuree',2,'Programmation Structurée Avancée',3,'{}') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('reseaux',2,'Réseaux informatiques',4,'◈') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('systemes-exploitation',2,'Systèmes d’exploitation',5,'▦') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('analyse-numerique',3,'Analyse Numérique',0,'∑') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('gestion-projets',3,'Gestion de projets',1,'◈') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('intelligence-artificielle',3,'Intelligence Artificielle',2,'✦') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('machine-learning',3,'Machine Learning',3,'ƒ') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('probabilites',3,'Probabilités',4,'∫') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('poo',3,'Programmation Orientée Objet',5,'☕') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('uml',3,'UML – Analyse et Conception Orientée Objet',6,'▦') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('deep-learning',4,'Deep Learning',0,'✦') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('analyse-donnees',4,'Analyse de données',1,'∑') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('bdd-avancees',4,'Bases de Données Avancées',2,'▦') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('entrepreneuriat',4,'Culture de l’entrepreneuriat',3,'◈') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('droit-travail',4,'Droit de travail',4,'§') on conflict (slug) do nothing;
insert into modules (slug,semester_id,name,display_order,icon) values ('pfe',4,'Projet de Fin d’Études',5,'⌘') on conflict (slug) do nothing;
alter table exams add column module_id text references modules(slug);
update exams set module_id='analyse' where id='analyse-s1';
update exams set module_id='architecture' where id='archi-cours';
update exams set module_id='architecture' where id='archi-examen';
update exams set module_id='competences-numeriques' where id='competence';
update exams set module_id='analyse-numerique' where id='analyse-s3-1';
update exams set module_id='analyse-numerique' where id='analyse-s3-2';
update exams set module_id='gestion-projets' where id='gestion';
update exams set module_id='probabilites' where id='proba-cours';
update exams set module_id='probabilites' where id='proba-tableau';
update exams set module_id='poo' where id='java';
update exams set module_id='uml' where id='uml';
update exams set module_id='uml' where id='uml-archive';
alter table exams alter column module_id set not null;
create index exams_module_idx on exams(module_id);
create index modules_semester_idx on modules(semester_id);
alter table exams drop column year;
alter table exams drop column subject_id;
alter table profiles add column cohort_start integer, add column promoted_at timestamptz, add column first_name text, add column last_name text;
comment on column profiles.student_group is 'Deprecated legacy field; no longer used by the application.';
commit;
