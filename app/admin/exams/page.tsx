import { createServiceClient } from '@/lib/supabase/server';
import ExamList from './exam-list';

export default async function AdminExamsPage() {
  const supabase = await createServiceClient();

  const { data: exams } = await supabase
    .from('exams')
    .select('id, title, module_id, published')
    .order('module_id');

  const { data: allModules } = await supabase.from('modules').select('slug, name, semester_id');

  const { data: questionCounts } = await supabase
    .from('questions')
    .select('exam_id');

  const countMap = new Map<string, number>();
  for (const q of questionCounts ?? []) {
    countMap.set(q.exam_id, (countMap.get(q.exam_id) ?? 0) + 1);
  }

  const moduleMap = new Map((allModules ?? []).map(m => [m.slug, m]));

  const examData = (exams ?? []).map(e => {
    const mod = moduleMap.get(e.module_id);
    return {
      id: e.id,
      title: e.title,
      moduleId: e.module_id,
      moduleName: mod?.name ?? '—',
      semesterId: mod?.semester_id ?? 0,
      published: e.published,
      questionCount: countMap.get(e.id) ?? 0,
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
