import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { answered, dayKey, fieldsFor, grade, pack, result, streak, unpack, type Exam, type Question } from '../lib/model';
const exams = JSON.parse(fs.readFileSync(new URL('../data/exams.json', import.meta.url), 'utf8')) as Exam[];
const question = (overrides: Partial<Question>): Question => ({
  id: 1, group: '', type: 'single', prompt: 'Question', options: ['A', 'B'], answer: 'A', why: '', points: 2, raw: {}, ...overrides,
});
test('grade choices and multiple choices', () => {
  assert.equal(grade(question({}), 'A'), true);
  assert.equal(grade(question({}), 'B'), false);
  const q = question({ type: 'multi', answer: ['A', 'B'] });
  assert.equal(grade(q, ['B', 'A']), true);
  assert.equal(grade(q, ['A']), false);
});
test('grade text alternatives and grouped inputs', () => {
  const q = question({ type: 'text', answer: ['2.5', '5/2'] });
  assert.equal(grade(q, '2,5'), true);
  const grouped = question({ type: 'fields', answer: null, raw: { fields: [
    { t: 'group', legend: 'A', fields: [{ t: 'text', label: 'x', expected: '2' }, { t: 'select', label: 'y', expected: 'Oui', options: ['Oui', 'Non'] }] },
  ] } });
  const fields = fieldsFor(grouped);
  assert.equal(fields.length, 2);
  assert.equal(grade(grouped, pack(fields, ['2', 'Oui'])), true);
  assert.deepEqual(unpack(fields, ['2', 'Oui']), ['2', 'Oui']);
});
test('open answers remain ungraded and explicit points are retained', () => {
  assert.equal(grade(question({ type: 'open', answer: 'Correction' }), 'Texte'), null);
  const exam = { ...exams[0], questions: [question({})] };
  const score = result(exam, { id: 'a', examId: exam.id, mode: 'exam', answers: { 1: 'A' }, checked: [], flags: [], position: 0, elapsed: 0, started: '' });
  assert.equal(score.earned, 2);
  assert.equal(score.percent, 100);
});
test('saved answers can be serialized and resumed', () => {
  const draft = { answers: { 1: 'A', 2: ['A', 'B'] }, position: 1, flags: [2] };
  const resumed = JSON.parse(JSON.stringify(draft)) as typeof draft;
  assert.equal(resumed.position, 1);
  assert.equal(answered(resumed.answers[2]), true);
  assert.deepEqual(resumed.flags, [2]);
});
test('Casablanca calendar days and streaks', () => {
  const now = new Date('2027-01-03T12:00:00Z');
  const days = [0, 1, 2].map(n => dayKey(new Date(now.getTime() - n * 86400000)));
  assert.equal(streak(days, now), 3);
  assert.equal(streak([], now), 0);
});
test('all imported questions have stable positions and usable field definitions', () => {
  assert.equal(exams.length, 12);
  for (const e of exams) {
    assert.ok(e.questions.length > 0);
    e.questions.forEach((q, i) => {
      assert.equal(q.id, i + 1);
      assert.ok(fieldsFor(q).length > 0, e.id + ':' + q.id);
    });
  }
});
test('every automatically graded answer key accepts its own expected value', () => {
  for (const e of exams) for (const q of e.questions) {
    const fields = fieldsFor(q);
    const value = pack(fields, fields.map(f => f.expected));
    const g = grade(q, value);
    assert.notEqual(g, false, e.id + ':' + q.id);
  }
});
test('source alternatives do not replace the primary answer', () => {
  const q = question({ type: 'text', answer: '0.300', raw: { accept: ['3/10'] } });
  assert.equal(grade(q, '0.300'), true);
  assert.equal(grade(q, '3/10'), true);
});
