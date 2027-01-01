import examJson from '../../../data/exams.json';
import type { Exam } from '@/lib/model';
import { modules } from '@/lib/academics';
import ExamList from './exam-list';

export default async function AdminExamsPage() {
  const exams = examJson as Exam[];
  const moduleMap = new Map(modules.map(m => [m.slug, m]));

  const examData = exams.map(e => {
    const mod = e.moduleId ? moduleMap.get(e.moduleId) : undefined;
    return {
      id: e.id,
      title: e.title,
      moduleId: e.moduleId ?? '—',
      moduleName: mod?.name ?? '—',
      semesterId: mod?.semester ?? 0,
      published: e.published !== false,
      questionCount: e.questions.length,
    };
  });

  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">GESTION</span>
        <h1>Examens</h1>
      </div>
      <ExamList exams={examData} />
    </>
  );
}
