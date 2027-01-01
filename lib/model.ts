export type Raw = Record<string, any>;
export type Question = {
  id: number; group: string; type: string; prompt: string;
  options: string[]; answer: any; why: string; points: number | null; raw: Raw;
};
export type Exam = {
  id: string; year: number; subject: string; title: string; source: string;
  moduleId?: string; published?: boolean;
  groups: Raw[]; questions: Question[];
};
export type Value = string | string[];
export type Field = { label?: string; kind: 'single' | 'multi' | 'text' | 'select'; options?: string[]; expected: Value; accept?: string[] };
export type Attempt = {
  id: string; examId: string; mode: 'practice' | 'exam'; answers: Record<number, Value>;
  checked: number[]; flags: number[]; position: number; elapsed: number;
  started: string; submitted?: string;
  questionTimes?: Record<number, number>;
};
export type Store = { attempts: Attempt[]; profile: import('./academics').AcademicProfile; days: string[]; theme?: 'light' | 'dark' };

// Ordre d'affichage déterministe (identique côté serveur et client, donc sans
// décalage d'hydratation) : il sert à brouiller les questions de remise en ordre
// et d'association pour que la bonne réponse ne coïncide pas avec l'ordre affiché.
function seedHash(s: string): number {
  let n = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { n ^= s.charCodeAt(i); n = Math.imul(n, 0x01000193); }
  return n >>> 0;
}
function scramble<T>(list: T[], seed: string): T[] {
  if (list.length < 2) return list.slice();
  const out = list.map((v, i) => [v, i] as [T, number])
    .sort((a, b) => seedHash(seed + '|' + String(a[0]) + '|' + a[1]) - seedHash(seed + '|' + String(b[0]) + '|' + b[1]))
    .map(x => x[0]);
  // Ne jamais laisser l'ordre d'origine (sinon une question « remettez dans l'ordre » reste déjà résolue).
  return out.every((v, i) => v === list[i]) ? [...out.slice(1), out[0]] : out;
}
// Mélange déterministe des propositions d'un QCM (sans garantie de non-identité) : évite que
// la bonne réponse soit systématiquement la première de la liste. Le tri se fait par valeur, donc
// la correction (qui compare la valeur choisie, pas sa position) reste inchangée.
function shuffleOptions(list: string[], seed: string): string[] {
  if (!list || list.length < 2) return (list ?? []).slice();
  return list.map((v, i) => [v, i] as [string, number])
    .sort((a, b) => seedHash(seed + '|' + a[0] + '|' + a[1]) - seedHash(seed + '|' + b[0] + '|' + b[1]))
    .map(x => x[0]);
}

export function fieldsFor(q: Question): Field[] {
  const r = q.raw;
  if (q.type === 'fields') return (r.fields ?? []).flatMap((f: Raw) => f.t === 'group' ? (f.fields ?? []).map((child: Raw) => ({ ...child, label: (f.legend ?? '') + ' · ' + (child.label ?? '') })) : [f]).map((f: Raw) => ({
    label: f.label ?? f.legend, kind: f.t === 'radio' ? 'single' : f.t === 'select' ? 'select' : 'text',
    options: f.options, expected: f.expected ?? f.options?.[0] ?? '', accept: f.accept,
  }));
  if (q.type === 'dropdown') return (r.slots ?? []).map((s: Raw) => ({ label: s.label, kind: 'select', options: s.options, expected: s.answer }));
  if (q.type === 'drag') return (r.targets ?? []).map((s: Raw) => ({ label: s.label, kind: 'select', options: r.banks, expected: s.answer }));
  if (q.type === 'dnd') return (r.items ?? []).map((s: string, i: number) => ({ label: s, kind: 'select', options: r.cats, expected: q.answer[i] }));
  if (q.type === 'drop') {
    // Les propositions sont stockées au niveau de la question (q.options) ; on les brouille
    // pour que la n-ième option ne soit plus la réponse de la n-ième ligne.
    const pool = (q.options?.length ? q.options : r.options ?? []) as string[];
    const opts = scramble(pool, 'drop:' + q.id);
    return (r.rows ?? []).map((s: string, i: number) => ({ label: s, kind: 'select', options: opts, expected: q.answer[i] }));
  }
  if (q.type === 'order') {
    // Les lignes sont présentées dans un ordre brouillé ; chaque ligne garde sa position correcte comme réponse attendue.
    const rows = (r.rows ?? []) as string[];
    const positions = Array.from({ length: rows.length }, (_, n) => String(n + 1));
    const shown = scramble(rows.map((_, i) => i), 'order:' + q.id);
    return shown.map(i => ({ label: rows[i], kind: 'select', options: positions, expected: String(i + 1) }));
  }
  if (q.type === 'cells') {
    let i = 0;
    return (r.rows ?? []).flatMap((row: string[]) => row.filter(c => typeof c === 'string' && c.startsWith('=')).map(c => ({
      label: row.filter(v => !v.startsWith('=')).join(' · '), kind: 'text' as const, expected: q.answer[i++] ?? c.slice(1),
    })));
  }
  if (q.type === 'multi') return [{ kind: 'multi', options: shuffleOptions(q.options, 'opt:' + q.id), expected: q.answer }];
  if (q.type === 'single' || q.type === 'vf') return [{ kind: 'single', options: shuffleOptions(q.options, 'opt:' + q.id), expected: Array.isArray(q.answer) ? q.answer[0] : q.answer }];
  const expected = Array.isArray(q.answer) ? q.answer[0] : String(q.answer ?? '');
  return [{ kind: 'text', expected, accept: [...new Set([...(Array.isArray(q.answer) ? q.answer : [expected]), ...(r.accept ?? [])])] }];
}
export function unpack(fields: Field[], value: Value | undefined): Value[] {
  if (fields.length === 1 && fields[0].kind === 'multi') return [Array.isArray(value) ? value : []];
  return fields.length === 1 ? [typeof value === 'string' ? value : ''] : fields.map((_, i) => Array.isArray(value) ? value[i] ?? '' : '');
}
export function pack(fields: Field[], values: Value[]): Value {
  return fields.length === 1 ? values[0] ?? '' : values.map(v => String(v));
}
const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, '').replace(/,/g, '.').replace(/−/g, '-');
export function grade(q: Question, value: Value | undefined): boolean | null {
  if (q.type === 'open' || (q.answer === null && q.type !== 'fields')) return null;
  const fields = fieldsFor(q);
  if (!fields.length || fields.some(f => f.expected === undefined || f.expected === null)) return null;
  const values = unpack(fields, value);
  return fields.every((f, i) => {
    const v = values[i];
    if (f.kind === 'multi') return Array.isArray(v) && Array.isArray(f.expected) && [...v].sort().join('\0') === [...f.expected].sort().join('\0');
    return typeof v === 'string' && v !== '' && [String(f.expected), ...(f.accept ?? [])].some(a => norm(a) === norm(v));
  });
}
export function answered(v: Value | undefined): boolean {
  return Array.isArray(v) ? v.length > 0 && v.every(x => x.trim() !== '') : typeof v === 'string' && v.trim() !== '';
}
export function expectedText(q: Question): string {
  if (q.type === 'order') {
    return fieldsFor(q).slice().sort((a, b) => Number(a.expected) - Number(b.expected))
      .map(f => Number(f.expected) + '. ' + String(f.label ?? '')).join(' · ');
  }
  if (q.type === 'fields' || ['dropdown', 'drag', 'dnd', 'drop', 'order', 'cells'].includes(q.type)) {
    return fieldsFor(q).map(f => (f.label ? f.label + ' : ' : '') + String(f.expected ?? '—')).join(' · ');
  }
  return Array.isArray(q.answer) ? q.answer.join(' · ') : String(q.answer ?? '—');
}
export function result(exam: Exam, attempt: Attempt) {
  let earned = 0, possible = 0, correct = 0, ungraded = 0;
  const times = attempt.questionTimes ?? {};
  let timeBonus = 0, timeBonusMax = 0;
  for (const q of exam.questions) {
    const g = grade(q, attempt.answers[q.id]);
    if (g === null) { ungraded++; continue; }
    const points = q.points ?? 1;
    possible += points;
    if (g) {
      earned += points;
      correct++;
      const t = times[q.id] ?? 0;
      const bonus = t > 0 && t <= 30 ? 1 : t <= 120 ? Math.max(0, 1 - (t - 30) / 90) : 0;
      timeBonus += bonus * points;
    }
    timeBonusMax += points;
  }
  const timeBonusPct = timeBonusMax ? Math.round(timeBonus / timeBonusMax * 20) : 0;
  const basePercent = possible ? Math.round(earned / possible * 100) : 0;
  const finalPercent = Math.min(100, basePercent + timeBonusPct);
  return { earned, possible, correct, ungraded, percent: basePercent, timeBonusPct, finalPercent, questionTimes: times };
}
export function dayKey(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}
export function streak(days: string[], now = new Date()) {
  const set = new Set(days);
  let n = 0, cursor = new Date(now);
  if (!set.has(dayKey(cursor))) cursor = new Date(cursor.getTime() - 86400000);
  while (set.has(dayKey(cursor)) && n < 10000) { n++; cursor = new Date(cursor.getTime() - 86400000); }
  return n;
}
