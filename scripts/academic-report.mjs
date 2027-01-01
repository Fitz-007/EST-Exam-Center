import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { modules } from '../lib/academics.ts';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exams = JSON.parse(fs.readFileSync(path.join(root, 'data/exams.json'), 'utf8'));
const mappings = modules.flatMap(m => m.exams.map(id => {
  const exam = exams.find(e => e.id === id);
  if (!exam) throw new Error('Examen introuvable : ' + id);
  return { exam: id, originalSubject: exam.subject, originalTitle: exam.title, module: m.slug, moduleName: m.name,
    semester: m.semester, namingNote: id === 'analyse-s1' ? 'Analyse numérique est rattaché au module Analyse. Le titre original est conservé.' : null };
}));
fs.writeFileSync(path.join(root, 'data/academic-report.json'), JSON.stringify({ mappings,
  emptyModules: modules.filter(m => !m.exams.length).map(m => m.slug) }, null, 2) + '\n');
