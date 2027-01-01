import { createServiceClient } from '@/lib/supabase/server';
import { Icon } from '../owl';
import examData from '../../data/exams.json';
import type { Exam } from '@/lib/model';
import { modules, publishedExams } from '@/lib/academics';

export default async function AdminDashboard() {
  const supabase = await createServiceClient();
  const exams = examData as Exam[];

  const totalExams = exams.filter(e => e.published !== false).length;
  const totalModules = modules.length;

  const [
    { count: totalStudents },
    { count: year1Students },
    { count: year2Students },
    { count: totalAttempts },
  ] = await Promise.all([
    supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'student'),
    supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'student').eq('year', 1),
    supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'student').eq('year', 2),
    supabase.from('attempts').select('*', { count: 'exact', head: true }).not('submitted_at', 'is', null),
  ]);

  const { data: recentAttempts } = await supabase
    .from('attempts')
    .select('id, exam_id, submitted_at, earned_points, possible_points, profile_id')
    .not('submitted_at', 'is', null)
    .order('submitted_at', { ascending: false })
    .limit(10);

  const profileIds = [...new Set((recentAttempts ?? []).map(a => a.profile_id))];
  const { data: profiles } = profileIds.length
    ? await supabase.from('profiles').select('id, first_name, last_name, email').in('id', profileIds)
    : { data: [] as { id: string; first_name: string | null; last_name: string | null; email: string | null }[] };
  const profileMap = new Map((profiles ?? []).map(p => [p.id, p]));

  const stats = [
    { icon: 'user', color: 'blue', value: totalStudents ?? 0, label: 'Étudiants inscrits' },
    { icon: 'book', color: 'purple', value: `${year1Students ?? 0} / ${year2Students ?? 0}`, label: '1re année / 2e année' },
    { icon: 'award', color: 'orange', value: totalExams ?? 0, label: 'Examens publiés' },
    { icon: 'chart', color: 'yellow', value: totalAttempts ?? 0, label: 'Tentatives soumises' },
  ];

  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">PANNEAU D'ADMINISTRATION</span>
        <h1>Tableau de bord</h1>
      </div>

      <div className="stats-grid">
        {stats.map(s => (
          <div className="stat-tile" key={s.label}>
            <span className={`stat-icon ${s.color}`}><Icon name={s.icon} size={25} /></span>
            <div><strong>{s.value}</strong><span>{s.label}</span></div>
          </div>
        ))}
      </div>

      <div className="panel" style={{ marginTop: 20 }}>
        <h2>Dernières soumissions</h2>
        {(!recentAttempts?.length) ? (
          <p className="muted">Aucune soumission pour le moment.</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, marginTop: 12 }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--line)', textAlign: 'left' }}>
                <th style={{ padding: '8px 12px' }}>Étudiant</th>
                <th style={{ padding: '8px 12px' }}>Examen</th>
                <th style={{ padding: '8px 12px' }}>Score</th>
                <th style={{ padding: '8px 12px' }}>Date</th>
              </tr>
            </thead>
            <tbody>
              {recentAttempts.map(a => {
                const profile = profileMap.get(a.profile_id);
                return (
                  <tr key={a.id} style={{ borderBottom: '1px solid var(--line)' }}>
                    <td style={{ padding: '8px 12px' }}>
                      {profile ? `${profile.first_name} ${profile.last_name}` : 'Inconnu'}
                    </td>
                    <td style={{ padding: '8px 12px' }}>{a.exam_id}</td>
                    <td style={{ padding: '8px 12px' }}>
                      {a.earned_points !== null && a.possible_points ? `${Math.round((a.earned_points / a.possible_points) * 100)}%` : '—'}
                    </td>
                    <td style={{ padding: '8px 12px' }}>
                      {a.submitted_at ? new Date(a.submitted_at).toLocaleDateString('fr-FR') : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="panel" style={{ marginTop: 16 }}>
        <h2>Modules</h2>
        <p className="muted">{totalModules ?? 0} modules configurés au total.</p>
      </div>
    </>
  );
}
