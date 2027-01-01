import { answered, type Attempt, type Exam } from './model.ts';
export type Year = '1' | '2';
export type AcademicProfile = {
  firstName: string; lastName: string; year: Year | ''; cohortStart: number | null; promotedAt: string | null;
};
export type Module = { slug: string; name: string; year: Year; semester: number; order: number; icon: string; exams: string[] };
const definitions: [Year, number, [string, string, string, string[]][]][] = [
  ['1', 1, [
    ['algorithmique','Algorithmique','⌘',[]], ['analyse','Analyse','∑',['analyse-s1']],
    ['architecture','Architecture des ordinateurs','▦',['archi-cours','archi-examen']],
    ['competences-numeriques','Compétences numériques','✦',['competence']], ['francais','Français','Aa',[]],
    ['programmation-c','Programmation C','C',[]], ['python','Python','Py',[]], ['systemes-information','Systèmes d’information','◈',[]],
  ]],
  ['1', 2, [
    ['algebre','Algèbre','∫',[]], ['bdd-relationnelles','Bases de données relationnelles et SQL','▦',[]],
    ['developpement-web','Développement Web','⌘',[]], ['programmation-structuree','Programmation Structurée Avancée','{}',[]],
    ['reseaux','Réseaux informatiques','◈',[]], ['systemes-exploitation','Systèmes d’exploitation','▦',[]],
  ]],
  ['2', 3, [
    ['analyse-numerique','Analyse Numérique','∑',['analyse-s3-1','analyse-s3-2']],
    ['gestion-projets','Gestion de projets','◈',['gestion']], ['intelligence-artificielle','Intelligence Artificielle','✦',[]],
    ['machine-learning','Machine Learning','ƒ',[]], ['probabilites','Probabilités','∫',['proba-cours','proba-tableau']],
    ['poo','Programmation Orientée Objet','☕',['java']], ['uml','UML – Analyse et Conception Orientée Objet','▦',['uml','uml-archive']],
  ]],
  ['2', 4, [
    ['deep-learning','Deep Learning','✦',[]], ['analyse-donnees','Analyse de données','∑',[]],
    ['bdd-avancees','Bases de Données Avancées','▦',[]], ['entrepreneuriat','Culture de l’entrepreneuriat','◈',[]],
    ['droit-travail','Droit de travail','§',[]], ['pfe','Projet de Fin d’Études','⌘',[]],
  ]],
];
export const modules: Module[] = definitions.flatMap(([year, semester, list]) =>
  list.map(([slug, name, icon, exams], order) => ({ slug, name, year, semester, order, icon, exams })));
export const yearLabel = (year: Year) => year === '1' ? '1re année — GI (Génie Informatique)' : '2e année — GIIA2 (Génie Informatique, option IA)';
export const semestersFor = (year: Year) => year === '1' ? [1, 2] : [3, 4];
export const modulesFor = (year: Year, semester?: number) => modules.filter(m => m.year === year && (!semester || m.semester === semester));
export const publishedExams = (m: Module, exams: Exam[]) => exams
  .filter(e => e.published !== false && (e.moduleId ? e.moduleId === m.slug : m.exams.includes(e.id)))
  .sort((a, b) => {
    const rank = (id: string) => m.exams.includes(id) ? m.exams.indexOf(id) : m.exams.length;
    return rank(a.id) - rank(b.id);
  });
export function academicDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const get = (key: string) => Number(parts.find(p => p.type === key)?.value);
  return { year: get('year'), month: get('month'), day: get('day') };
}
export function cohortStart(now = new Date()) {
  const d = academicDate(now); return d.month >= 7 ? d.year : d.year - 1;
}
export function promote(profile: AcademicProfile, now = new Date()): AcademicProfile {
  if (profile.year !== '1' || profile.cohortStart === null) return profile;
  const d = academicDate(now);
  const date = d.year * 10000 + d.month * 100 + d.day;
  if (date < (profile.cohortStart + 1) * 10000 + 701) return profile;
  return { ...profile, year: '2', promotedAt: now.toISOString() };
}
export function migrateProfile(value: Record<string, unknown>, now = new Date()): AcademicProfile {
  const name = typeof value.name === 'string' && value.name !== 'Étudiant' ? value.name.trim().split(/\s+/) : [];
  const year = value.year === '1' || value.year === '2' ? value.year : '';
  return promote({
    firstName: typeof value.firstName === 'string' ? value.firstName : name.shift() ?? '',
    lastName: typeof value.lastName === 'string' ? value.lastName : name.join(' '),
    year,
    cohortStart: typeof value.cohortStart === 'number' ? value.cohortStart : year ? cohortStart(now) : null,
    promotedAt: typeof value.promotedAt === 'string' ? value.promotedAt : null,
  }, now);
}
export function moduleProgress(m: Module, exams: Exam[], attempts: Attempt[]) {
  const available = publishedExams(m, exams);
  const done = available.filter(e => attempts.some(a => a.examId === e.id && a.submitted)).length;
  const fraction = available.reduce((sum, e) => {
    if (attempts.some(a => a.examId === e.id && a.submitted)) return sum + 1;
    const draft = attempts.find(a => a.examId === e.id && !a.submitted);
    return sum + (draft && e.questions.length ? e.questions.filter(q => answered(draft.answers[q.id])).length / e.questions.length : 0);
  }, 0);
  return { done, total: available.length, percent: available.length ? Math.round(fraction / available.length * 100) : 0 };
}
export function yearProgress(year: Year, exams: Exam[], attempts: Attempt[], semester?: number) {
  const available = modulesFor(year, semester).filter(m => publishedExams(m, exams).length > 0);
  const done = available.filter(m => moduleProgress(m, exams, attempts).done === moduleProgress(m, exams, attempts).total).length;
  return { done, total: available.length, percent: available.length ? Math.round(done / available.length * 100) : 0 };
}
