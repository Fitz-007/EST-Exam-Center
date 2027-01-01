import { createServiceClient } from '@/lib/supabase/server';
import StudentList from './student-list';

export default async function StudentsPage() {
  const supabase = await createServiceClient();

  const { data: students } = await supabase
    .from('profiles')
    .select('id, email, first_name, last_name, year, filiere, role, is_active, cohort_start, promoted_at')
    .eq('role', 'student')
    .order('last_name', { ascending: true });

  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">GESTION</span>
        <h1>Étudiants</h1>
      </div>
      <StudentList students={students ?? []} />
    </>
  );
}
