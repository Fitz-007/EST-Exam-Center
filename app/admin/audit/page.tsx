import { createServiceClient } from '@/lib/supabase/server';

export default async function AuditPage() {
  const supabase = await createServiceClient();

  const { data: logs } = await supabase
    .from('audit_logs')
    .select('id, action, target_type, target_id, reason, created_at, metadata')
    .order('created_at', { ascending: false })
    .limit(100);

  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">SÉCURITÉ</span>
        <h1>Journal d'audit</h1>
      </div>

      <div className="panel">
        {(!logs || !logs.length) ? (
          <p className="muted">Aucune entrée dans le journal.</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--line)', textAlign: 'left' }}>
                <th style={{ padding: '6px 10px' }}>Date</th>
                <th style={{ padding: '6px 10px' }}>Admin</th>
                <th style={{ padding: '6px 10px' }}>Action</th>
                <th style={{ padding: '6px 10px' }}>Cible</th>
                <th style={{ padding: '6px 10px' }}>Raison</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(log => {
                return (
                  <tr key={log.id} style={{ borderBottom: '1px solid var(--line)' }}>
                    <td style={{ padding: '6px 10px', whiteSpace: 'nowrap' }}>
                      {new Date(log.created_at).toLocaleString('fr-FR')}
                    </td>
                    <td style={{ padding: '6px 10px' }}>
                      {log.metadata && typeof log.metadata === 'object' && 'admin_email' in log.metadata ? String((log.metadata as Record<string, unknown>).admin_email) : '—'}
                    </td>
                    <td style={{ padding: '6px 10px' }}>
                      <span className="pill">{log.action}</span>
                    </td>
                    <td style={{ padding: '6px 10px' }}>
                      {log.target_type ? `${log.target_type}/${log.target_id?.slice(0, 8)}` : '—'}
                    </td>
                    <td style={{ padding: '6px 10px', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {log.reason ?? '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
