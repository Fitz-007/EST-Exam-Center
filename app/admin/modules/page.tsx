import examJson from '../../../data/exams.json';
import type { Exam } from '@/lib/model';
import { modules, publishedExams } from '@/lib/academics';

export default async function AdminModulesPage() {
  const exams = examJson as Exam[];

  const semesterLabels: Record<number, string> = { 1: 'S1 — 1re année', 2: 'S2 — 1re année', 3: 'S3 — 2e année', 4: 'S4 — 2e année' };

  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">GESTION</span>
        <h1>Modules</h1>
      </div>

      {[1, 2, 3, 4].map(semId => {
        const semModules = modules.filter(m => m.semester === semId);
        if (!semModules.length) return null;
        return (
          <div key={semId} style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>{semesterLabels[semId]}</h2>
            <div style={{ display: 'grid', gap: 8 }}>
              {semModules.map(m => {
                const published = publishedExams(m, exams);
                const total = exams.filter(e => e.moduleId ? e.moduleId === m.slug : m.exams.includes(e.id)).length;
                return (
                  <div key={m.slug} className="panel" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px' }}>
                    <span className="subject-icon" style={{ fontSize: 20 }}>{m.icon}</span>
                    <div style={{ flex: 1 }}>
                      <strong>{m.name}</strong>
                      <p className="muted" style={{ fontSize: 13 }}>
                        {total} examen(s) · {published.length} publié(s)
                      </p>
                    </div>
                    <span className={`status-pill ${published.length > 0 ? 'complete' : ''}`}>
                      {published.length > 0 ? 'Actif' : 'Vide'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </>
  );
}
