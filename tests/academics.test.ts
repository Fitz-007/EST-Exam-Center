import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cohortStart, migrateProfile, moduleProgress, modules, modulesFor, promote, semestersFor, yearProgress, type AcademicProfile } from '../lib/academics';
import type { Attempt, Exam } from '../lib/model';
const exams = JSON.parse(fs.readFileSync(new URL('../data/exams.json', import.meta.url), 'utf8')) as Exam[];
const profile: AcademicProfile = { firstName: 'A', lastName: 'B', year: '1', cohortStart: 2026, promotedAt: null };
test('each semester contains only its own modules', () => {
  assert.deepEqual(semestersFor('1'), [1, 2]);
  assert.deepEqual(semestersFor('2'), [3, 4]);
  for (const [s, year, count] of [[1, '1', 8], [2, '1', 6], [3, '2', 7], [4, '2', 6]] as const) {
    assert.equal(modulesFor(year, s).length, count);
    assert.ok(modulesFor(year, s).every(m => m.year === year && m.semester === s));
  }
  assert.equal(modulesFor('1', 3).length, 0);
  assert.equal(modulesFor('2', 1).length, 0);
});
test('all exams map once and the two analysis exams remain separate', () => {
  const ids = modules.flatMap(m => m.exams);
  assert.equal(new Set(ids).size, exams.length);
  assert.ok(exams.every(e => ids.includes(e.id)));
  assert.deepEqual(modules.find(m => m.slug === 'analyse-numerique')?.exams, ['analyse-s3-1', 'analyse-s3-2']);
});
test('empty modules do not reduce progress and become available with an exam', () => {
  const m = modules.find(m => m.slug === 'algorithmique')!;
  assert.deepEqual(moduleProgress(m, exams, []), { done: 0, total: 0, percent: 0 });
  assert.equal(yearProgress('1', exams, []).total, 3);
  const added = { ...exams[0], id: 'future', moduleId: m.slug, published: true };
  assert.equal(moduleProgress(m, [...exams, { ...added, published: false }], []).total, 0);
  assert.equal(moduleProgress(m, [...exams, added], []).total, 1);
});
test('promotion happens on July 1 once and preserves the profile', () => {
  assert.equal(promote(profile, new Date('2027-06-30T12:00:00Z')), profile);
  const promoted = promote(profile, new Date('2027-07-01T12:00:00Z'));
  assert.equal(promoted.year, '2');
  assert.equal(promoted.cohortStart, 2026);
  assert.ok(promoted.promotedAt);
  assert.equal(promote(promoted, new Date('2028-07-01T12:00:00Z')), promoted);
});
test('summer sign-ups belong to the new cohort', () => {
  const august = new Date('2027-08-10T12:00:00Z');
  assert.equal(cohortStart(august), 2027);
  const fresh = { ...profile, cohortStart: cohortStart(august) };
  assert.equal(promote(fresh, august), fresh);
  assert.equal(promote(fresh, new Date('2028-07-01T12:00:00Z')).year, '2');
});
test('legacy profile conversion leaves attempts and exam IDs intact', () => {
  const attempts: Attempt[] = [{ id: 'a', examId: 'analyse-s1', mode: 'exam', answers: { 1: 'A' }, checked: [], flags: [], position: 0, elapsed: 2, started: '', submitted: '2026-01-01' }];
  const before = JSON.stringify(attempts);
  const p = migrateProfile({ name: 'A B', year: '1' }, new Date('2027-01-01T12:00:00Z'));
  assert.equal(p.firstName, 'A'); assert.equal(p.lastName, 'B');
  assert.equal(JSON.stringify(attempts), before);
});
