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

export function fieldsFor(q: Question): Field[] {
  const r = q.raw;
  if (q.type === 'fields') return (r.fields ?? []).flatMap((f: Raw) => f.t === 'group' ? (f.fields ?? []).map((child: Raw) => ({ ...child, label: (f.legend ?? '') + ' · ' + (child.label ?? '') })) : [f]).map((f: Raw) => ({
    label: f.label ?? f.legend, kind: f.t === 'radio' ? 'single' : f.t === 'select' ? 'select' : 'text',
    options: f.options, expected: f.expected ?? f.options?.[0] ?? '', accept: f.accept,
  }));
  if (q.type === 'dropdown') return (r.slots ?? []).map((s: Raw) => ({ label: s.label, kind: 'select', options: s.options, expected: s.answer }));
  if (q.type === 'drag') return (r.targets ?? []).map((s: Raw) => ({ label: s.label, kind: 'select', options: r.banks, expected: s.answer }));
  if (q.type === 'dnd') return (r.items ?? []).map((s: string, i: number) => ({ label: s, kind: 'select', options: r.cats, expected: q.answer[i] }));
  if (q.type === 'drop') return (r.rows ?? []).map((s: string, i: number) => ({ label: s, kind: 'select', options: r.options, expected: q.answer[i] }));
  if (q.type === 'order') return (r.rows ?? []).map((s: string, i: number) => ({
    label: s, kind: 'select', options: Array.from({ length: r.rows.length }, (_, n) => String(n + 1)), expected: q.answer[i],
  }));
  if (q.type === 'cells') {
    let i = 0;
    return (r.rows ?? []).flatMap((row: string[]) => row.filter(c => typeof c === 'string' && c.startsWith('=')).map(c => ({
      label: row.filter(v => !v.startsWith('=')).join(' · '), kind: 'text' as const, expected: q.answer[i++] ?? c.slice(1),
    })));
  }
  if (q.type === 'multi') return [{ kind: 'multi', options: q.options, expected: q.answer }];
  if (q.type === 'single' || q.type === 'vf') return [{ kind: 'single', options: q.options, expected: Array.isArray(q.answer) ? q.answer[0] : q.answer }];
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
