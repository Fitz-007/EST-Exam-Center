import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const evaluate = (source, expression) => JSON.parse(JSON.stringify(vm.runInNewContext(source + '\n;(' + expression + ')', {}, { timeout: 1500 })));
const inline = f => read(f).match(/<script>([\s\S]*?)<\/script>/i)[1];
const bank = f => JSON.parse(read(f).match(/<script type="application\/json" id="bank">([\s\S]*?)<\/script>/i)[1]);
const js = (f, expression) => evaluate(read(f), expression);
const specs = [
  ['analyse-s1', 1, 'Analyse numérique', 'Exercices par chapitre', '1st year/Analyse Numérique/questions.js', () => js('1st year/Analyse Numérique/questions.js', 'SERIES'), 'series'],
  ['archi-cours', 1, 'Architecture des ordinateurs', 'Entraînement par cours', "1st year/Architecture d’ordinateurs/archi ds/index.html".replace('’', "'"), () => bank("1st year/Architecture d’ordinateurs/archi ds/index.html".replace('’', "'")), 'sheets'],
  ['archi-examen', 1, 'Architecture des ordinateurs', 'Examen d’entraînement', "1st year/Architecture d’ordinateurs/Archi Exam/questions.js".replace('’', "'"), () => js("1st year/Architecture d’ordinateurs/Archi Exam/questions.js".replace('’', "'"), 'SHEETS'), 'sheets'],
  ['competence', 1, 'Compétence numérique', 'QCM de révision', '1st year/Compétence numérique/index.html', () => evaluate(inline('1st year/Compétence numérique/index.html').split(/\nconst byId\s*=/)[0], 'questions'), 'flat'],
  ['analyse-s3-1', 2, 'Analyse numérique', 'Examen 1', '2nd year/Analyse exam/Exam 1/questions.js', () => js('2nd year/Analyse exam/Exam 1/questions.js', 'QUESTIONS'), 'flat'],
  ['analyse-s3-2', 2, 'Analyse numérique', 'Examen 2 · Interpolation polynomiale', '2nd year/Analyse exam/Exam 2/questions.js', () => js('2nd year/Analyse exam/Exam 2/questions.js', 'QUESTIONS'), 'flat'],
  ['gestion', 2, 'Gestion de projets', 'Examen d’entraînement', '2nd year/Gestion projets exam/questions.js', () => js('2nd year/Gestion projets exam/questions.js', 'QUESTIONS'), 'flat'],
  ['java', 2, 'Java / POO', 'Examen d’entraînement', '2nd year/Java/questions.js', () => js('2nd year/Java/questions.js', 'SHEETS'), 'sheets'],
  ['proba-cours', 2, 'Probabilités', 'Examen d’entraînement', '2nd year/Probabilités exam/exam proba/questions.js', () => js('2nd year/Probabilités exam/exam proba/questions.js', 'SHEETS'), 'sheets'],
  ['proba-tableau', 2, 'Probabilités', 'Entraînement S3 · Tableau', '2nd year/Probabilités exam/New folder/quiz_probabilites.html', () => bank('2nd year/Probabilités exam/New folder/quiz_probabilites.html'), 'sheets'],
  ['uml', 2, 'UML', 'Quiz pratique', '2nd year/UML exam/index.html', () => evaluate(inline('2nd year/UML exam/index.html').split('const KEY=')[0], '({sheets, questions})'), 'uml'],
  ['uml-archive', 2, 'UML', 'Quiz pratique · Version archivée', '2nd year/UML exam/UML.zip!index.html', () => {
    const html = execFileSync('tar', ['-xOf', path.join(root, '2nd year/UML exam/UML.zip'), 'index.html'], { encoding: 'utf8' });
    const script = html.match(/<script>([\s\S]*?)<\/script>/i)[1];
    return evaluate(script.split('const KEY=')[0], '({sheets, questions})');
  }, 'uml'],
];

const issues = [];
function normalize(raw, i, group = '') {
  let type = raw.type ?? (raw.good ? 'choices' : raw.short ? 'text' : raw.c ? 'choices' : 'text');
  let options = raw.options ?? raw.choices ?? raw.c ?? [];
  let answer = raw.answer ?? raw.correct ?? raw.good ?? raw.a ?? raw.answers ?? raw.correction;
  if (raw.correct !== undefined && typeof raw.correct === 'number') answer = options[raw.correct];
  if (raw.good) answer = raw.good.map(n => options[n]);
  if (raw.a) answer = raw.a.map(n => options[n]);
  if (type === 'choices' || type === 'qcm') type = Array.isArray(answer) && answer.length > 1 ? 'multi' : 'single';
  if (type === 'short') type = 'text';
  if (answer === undefined && raw.slots) answer = raw.slots.map(s => s.answer);
  if (answer === undefined && raw.type === 'cells') answer = (raw.rows ?? []).flat().filter(c => typeof c === 'string' && c.startsWith('=')).map(c => c.slice(1));
  const prompt = raw.prompt ?? raw.q ?? raw.body ?? raw.intro ?? '';
  const why = raw.why ?? raw.ex ?? raw.method ?? raw.correction ?? '';
  return { id: i, group, type, prompt, options, answer: answer ?? null, why, points: raw.points ?? null, raw };
}
const exams = specs.map(([id, year, subject, title, source, load, kind]) => {
  const data = load(); let questions = []; let groups = [];
  if (kind === 'sheets') {
    groups = data.map(sheet => Object.fromEntries(Object.entries(sheet).filter(([key]) => key !== 'questions')));
    for (const sheet of data) for (const q of sheet.questions ?? []) questions.push(normalize(q, questions.length + 1, sheet.title));
  } else if (kind === 'series') {
    groups = data.map(series => Object.fromEntries(Object.entries(series).filter(([key]) => key !== 'parts')));
    for (const series of data) for (const part of series.parts ?? []) {
      questions.push(normalize({ ...part, type: 'fields', statement: series.statement, seriesTitle: series.title }, questions.length + 1, series.label));
    }
  } else if (kind === 'uml') {
    groups = data.sheets;
    for (const q of data.questions) questions.push(normalize(q, questions.length + 1, data.sheets[q.sheet]?.title ?? ''));
  } else for (const q of data) questions.push(normalize(q, questions.length + 1, q.sec ?? String(q.ch ?? '')));
  const seen = new Map();
  for (const q of questions) {
    if (q.answer === null && !q.raw.fields && !q.raw.slots && !q.raw.items) issues.push({ exam: id, question: q.id, issue: 'Réponse absente ou format à examiner' });
    if (!q.why && q.type !== 'fields') issues.push({ exam: id, question: q.id, issue: 'Explication absente dans la source' });
    const key = JSON.stringify([q.group, q.prompt, q.options, q.raw.fields, q.raw.statement, q.raw.code]);
    if (seen.has(key)) {
      const prior = seen.get(key);
      issues.push({ exam: id, question: q.id, issue: 'Énoncé et choix identiques à la question ' + prior.id,
        sameAnswer: JSON.stringify(prior.answer) === JSON.stringify(q.answer) });
    } else seen.set(key, q);
  }
  return { id, year, subject, title, source, groups, questions };
});
// Retain the complete banks, including contextual and format-specific fields.
const out = path.resolve(here, '../data');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'exams.json'), JSON.stringify(exams, null, 2));
const archives = [];
const overlaps = [];
for (let a = 0; a < exams.length; a++) for (let b = a + 1; b < exams.length; b++) {
  if (exams[a].subject !== exams[b].subject) continue;
  const keys = new Map(exams[a].questions.map(q => [JSON.stringify([q.group, q.prompt, q.options]), q]));
  for (const q of exams[b].questions) {
    const match = keys.get(JSON.stringify([q.group, q.prompt, q.options]));
    if (match) overlaps.push({ first: [exams[a].id, match.id], second: [exams[b].id, q.id], sameAnswer: JSON.stringify(match.answer) === JSON.stringify(q.answer) });
  }
}
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'exam-center' || e.name === 'node_modules') continue;
    const f = path.join(dir, e.name);
    if (e.isDirectory()) walk(f);
    else if (e.name.endsWith('.zip')) {
      const entries = execFileSync('tar', ['-tf', f], { encoding: 'utf8' }).trim().split(/\r?\n/);
      const comparison = entries.map(entry => {
        const bytes = execFileSync('tar', ['-xOf', f, entry]);
        const sibling = path.join(path.dirname(f), entry);
        const hash = b => createHash('sha256').update(b).digest('hex');
        return { entry, matchesSibling: fs.existsSync(sibling) && hash(fs.readFileSync(sibling)) === hash(bytes) };
      });
      archives.push({ file: path.relative(root, f), entries: comparison });
    }
  }
}
walk(path.join(root, '1st year')); walk(path.join(root, '2nd year'));
fs.writeFileSync(path.join(out, 'import-report.json'), JSON.stringify({ exams: exams.map(e => ({ id: e.id, source: e.source, questions: e.questions.length })), issues, overlaps, archives }, null, 2));
console.log(exams.map(e => e.id + ': ' + e.questions.length).join('\n'));
