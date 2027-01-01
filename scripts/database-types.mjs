import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const schema = ['202701010001_exam_content.sql', '202701010002_academic_catalog.sql']
  .map(f => fs.readFileSync(path.join(root, 'supabase/migrations', f), 'utf8')).join('\n');
const tables = [];
const types = { text: 'string', uuid: 'string', integer: 'number', numeric: 'number', boolean: 'boolean', date: 'string', timestamptz: 'string', jsonb: 'Json' };
for (const match of schema.matchAll(/create table (\w+) \(([\s\S]*?)\n\);/g)) {
  const cols = [];
  for (const line of match[2].split('\n')) {
    const m = line.trim().match(/^(\w+) (text|uuid|integer|numeric|boolean|date|timestamptz|jsonb)\b(.*)/);
    if (!m) continue;
    const [, name, type, rest] = m;
    const required = /not null|primary key/.test(rest);
    const optional = !required || /default/.test(rest);
    cols.push({ name, type: types[type] + (required ? '' : ' | null'), optional });
  }
  const name = match[1];
  const finalCols = name === 'exams' ? [
    ...cols.filter(c => !['year', 'subject_id'].includes(c.name)),
    { name: 'module_id', type: 'string', optional: false },
  ] : name === 'profiles' ? [
    ...cols, { name: 'cohort_start', type: 'number | null', optional: true },
    { name: 'promoted_at', type: 'string | null', optional: true },
    { name: 'first_name', type: 'string | null', optional: true },
    { name: 'last_name', type: 'string | null', optional: true },
  ] : cols;
  tables.push({ name, cols: finalCols });
}
let out = '// Generated from the local SQL migration by scripts/database-types.mjs.\n';
out += 'export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];\n';
out += 'export type Database = { public: { Tables: {\n';
for (const { name, cols } of tables) {
  out += name + ': {\n';
  for (const kind of ['Row', 'Insert', 'Update']) {
    out += kind + ': { ' + cols.map(c => c.name + ((kind === 'Update' || kind === 'Insert' && c.optional) ? '?' : '') + ': ' + c.type).join('; ') + ' };\n';
  }
  out += 'Relationships: [];\n};\n';
}
out += '}; Views: Record<string, never>; Functions: Record<string, never>; Enums: Record<string, never>; CompositeTypes: Record<string, never> } };\n';
fs.writeFileSync(path.join(root, 'lib/database.types.ts'), out);
