import { createServiceClient } from '@/lib/supabase/server';

export default async function AdminModulesPage() {
  const supabase = await createServiceClient();

  const { data: modules } = await supabase
    .from('modules')
    .select('slug, name, semester_id, display_order, icon, published')
    .order('semester_id')
    .order('display_order');

  const { data: examCounts } = await supabase
    .from('exams')
    .select('module_id, published');

  const countMap = new Map<string, { total: number; published: number }>();
  for (const e of examCounts ?? []) {
    const existing = countMap.get(e.module_id) ?? { total: 0, published: 0 };
    existing.total++;
    if (e.published) existing.published++;
    countMap.set(e.module_id, existing);
  }

  const semesterLabels: Record<number, string> = { 1: 'S1 — 1re année', 2: 'S2 — 1re année', 3: 'S3 — 2e année', 4: 'S4 — 2e année' };

  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">GESTION</span>
        <h1>Modules</h1>
      </div>

      {[1, 2, 3, 4].map(semId => {
        const semModules = (modules ?? []).filter(m => m.semester_id === semId);
        if (!semModules.length) return null;
        return (
          <div key={semId} style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>{semesterLabels[semId]}</h2>
            <div style={{ display: 'grid', gap: 8 }}>
              {semModules.map(m => {
                const counts = countMap.get(m.slug) ?? { total: 0, published: 0 };
                return (
                  <div key={m.slug} className="panel" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px' }}>
                    <span className="subject-icon" style={{ fontSize: 20 }}>{m.icon}</span>
                    <div style={{ flex: 1 }}>
                      <strong>{m.name}</strong>
                      <p className="muted" style={{ fontSize: 13 }}>
                        {counts.total} examen(s) · {counts.published} publié(s)
                      </p>
                    </div>
                    <span className={`status-pill ${counts.published > 0 ? 'complete' : ''}`}>
                      {counts.published > 0 ? 'Actif' : 'Vide'}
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
