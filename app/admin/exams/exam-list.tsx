'use client';

import { useState, useTransition } from 'react';
import { adminPublishExam } from '../../actions/admin';

type ExamRow = {
  id: string;
  title: string;
  moduleId: string;
  moduleName: string;
  semesterId: number;
  published: boolean;
  questionCount: number;
};

export default function ExamList({ exams }: { exams: ExamRow[] }) {
  const [list, setList] = useState(exams);
  const [pending, startTransition] = useTransition();

  const toggle = (examId: string, published: boolean) => {
    startTransition(async () => {
      const result = await adminPublishExam(examId, published);
      if (!result.error) {
        setList(l => l.map(e => e.id === examId ? { ...e, published } : e));
      }
    });
  };

  const semesterLabels: Record<number, string> = { 1: 'S1', 2: 'S2', 3: 'S3', 4: 'S4' };

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
        <thead>
          <tr style={{ borderBottom: '2px solid var(--line)', textAlign: 'left' }}>
            <th style={{ padding: '8px 12px' }}>Titre</th>
            <th style={{ padding: '8px 12px' }}>Module</th>
            <th style={{ padding: '8px 12px' }}>Semestre</th>
            <th style={{ padding: '8px 12px' }}>Questions</th>
            <th style={{ padding: '8px 12px' }}>Statut</th>
            <th style={{ padding: '8px 12px' }}>Action</th>
          </tr>
        </thead>
        <tbody>
          {list.map(e => (
            <tr key={e.id} style={{ borderBottom: '1px solid var(--line)' }}>
              <td style={{ padding: '8px 12px', fontWeight: 700 }}>{e.title}</td>
              <td style={{ padding: '8px 12px' }}>{e.moduleName}</td>
              <td style={{ padding: '8px 12px' }}><span className="pill">{semesterLabels[e.semesterId] ?? '—'}</span></td>
              <td style={{ padding: '8px 12px' }}>{e.questionCount}</td>
              <td style={{ padding: '8px 12px' }}>
                <span className={`status-pill ${e.published ? 'complete' : ''}`}>
                  {e.published ? 'Publié' : 'Brouillon'}
                </span>
              </td>
              <td style={{ padding: '8px 12px' }}>
                <button
                  className="text-button"
                  disabled={pending}
                  onClick={() => toggle(e.id, !e.published)}
                >
                  {e.published ? 'Dépublier' : 'Publier'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
