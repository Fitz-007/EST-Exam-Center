'use client';

import { useState, useTransition } from 'react';
import { Icon } from '../../owl';
import { adminDisableStudent, adminResetPassword, adminResetProgress, adminUpdateStudent } from '../../actions/admin';

type Student = {
  id: string;
  email: string | null;
  first_name: string | null;
  last_name: string | null;
  year: number | null;
  filiere: string | null;
  role: string;
  is_active: boolean | null;
};

export default function StudentList({ students }: { students: Student[] }) {
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('all');
  const [selected, setSelected] = useState<Student | null>(null);
  const [action, setAction] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState('');
  const [pending, startTransition] = useTransition();

  const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const filtered = students.filter(s => {
    if (yearFilter !== 'all' && String(s.year) !== yearFilter) return false;
    const q = normalize(search);
    if (!q) return true;
    return normalize(`${s.first_name} ${s.last_name} ${s.email}`).includes(q);
  });

  const doAction = (actionName: string) => {
    if (!selected || !reason.trim()) return;
    setMessage('');
    startTransition(async () => {
      let result: { error?: string; message?: string } = {};
      switch (actionName) {
        case 'disable':
          result = await adminDisableStudent(selected.id, reason);
          break;
        case 'reset-password':
          result = await adminResetPassword(selected.id, reason);
          break;
        case 'reset-progress':
          result = await adminResetProgress(selected.id, reason);
          break;
      }
      setMessage(result.error ?? result.message ?? 'Action effectuée.');
      if (!result.error) { setAction(null); setReason(''); }
    });
  };

  return (
    <>
      <div className="filters" style={{ marginBottom: 16 }}>
        <label className="search">
          <Icon name="search" size={20} />
          <input placeholder="Rechercher un étudiant..." value={search} onChange={e => setSearch(e.target.value)} />
        </label>
        <select value={yearFilter} onChange={e => setYearFilter(e.target.value)}>
          <option value="all">Toutes les années</option>
          <option value="1">1re année GI</option>
          <option value="2">2e année GIIA2</option>
        </select>
      </div>

      <div className="count-label">{filtered.length} étudiant(s)</div>

      {message && <div className="notice" role="status">{message}</div>}

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--line)', textAlign: 'left' }}>
              <th style={{ padding: '8px 12px' }}>Nom</th>
              <th style={{ padding: '8px 12px' }}>Email</th>
              <th style={{ padding: '8px 12px' }}>Année</th>
              <th style={{ padding: '8px 12px' }}>Statut</th>
              <th style={{ padding: '8px 12px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(s => (
              <tr key={s.id} style={{ borderBottom: '1px solid var(--line)' }}>
                <td style={{ padding: '8px 12px', fontWeight: 700 }}>{s.first_name} {s.last_name}</td>
                <td style={{ padding: '8px 12px' }}>{s.email}</td>
                <td style={{ padding: '8px 12px' }}>
                  <span className="pill">{s.year === 1 ? '1re GI' : s.year === 2 ? '2e GIIA2' : '—'}</span>
                </td>
                <td style={{ padding: '8px 12px' }}>
                  <span className={`status-pill ${s.is_active !== false ? 'complete' : 'in-progress'}`}>
                    {s.is_active !== false ? 'Actif' : 'Désactivé'}
                  </span>
                </td>
                <td style={{ padding: '8px 12px' }}>
                  <button className="text-button" onClick={() => { setSelected(s); setAction('view'); }}>Détails</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && action && (
        <div style={{ position: 'fixed', inset: 0, background: '#0005', zIndex: 100, display: 'grid', placeItems: 'center' }}>
          <div className="panel" style={{ maxWidth: 500, width: '90vw', maxHeight: '80vh', overflow: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2>{selected.first_name} {selected.last_name}</h2>
              <button className="icon-button" onClick={() => { setSelected(null); setAction(null); setMessage(''); }}>
                <Icon name="close" />
              </button>
            </div>
            <p className="muted">{selected.email}</p>
            <p>Année: {selected.year === 1 ? '1re année GI' : '2e année GIIA2'}</p>
            <p>Statut: {selected.is_active !== false ? 'Actif' : 'Désactivé'}</p>

            {action === 'view' && (
              <div style={{ display: 'grid', gap: 8, marginTop: 16 }}>
                <button className="secondary" onClick={() => setAction('reset-password')}>
                  Réinitialiser le mot de passe
                </button>
                <button className="secondary" onClick={() => setAction('reset-progress')}>
                  Réinitialiser la progression
                </button>
                <button className="secondary" style={{ color: '#ff4b4b' }} onClick={() => setAction('disable')}>
                  {selected.is_active !== false ? 'Désactiver le compte' : 'Réactiver le compte'}
                </button>
              </div>
            )}

            {action !== 'view' && (
              <div style={{ marginTop: 16 }}>
                <h3 style={{ color: action === 'disable' ? '#ff4b4b' : undefined }}>
                  {action === 'reset-password' && 'Réinitialiser le mot de passe'}
                  {action === 'reset-progress' && 'Réinitialiser la progression'}
                  {action === 'disable' && (selected.is_active !== false ? 'Désactiver le compte' : 'Réactiver le compte')}
                </h3>
                <label className="profile-field" style={{ marginTop: 8 }}>
                  Raison (obligatoire)
                  <textarea value={reason} onChange={e => setReason(e.target.value)} rows={3} placeholder="Indiquer la raison..." />
                </label>
                {message && <div className="notice" role="status" style={{ marginTop: 8 }}>{message}</div>}
                <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                  <button className="secondary" onClick={() => { setAction('view'); setReason(''); setMessage(''); }}>Annuler</button>
                  <button className="primary" disabled={!reason.trim() || pending} onClick={() => doAction(action!)}>
                    {pending ? 'En cours...' : 'Confirmer'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
