'use client';

import { useState, useTransition } from 'react';
import { adminBroadcastReload } from '../../actions/admin';
import { Icon } from '../../owl';

export default function ReloadPage() {
  const [message, setMessage] = useState('Le site a été mis à jour avec de nouvelles améliorations.');
  const [seconds, setSeconds] = useState(20);
  const [result, setResult] = useState('');
  const [pending, startTransition] = useTransition();

  const fire = () => {
    if (!window.confirm(`Diffuser le message et recharger la page de tous les étudiants connectés dans ${seconds} s ?`)) return;
    startTransition(async () => {
      const res = await adminBroadcastReload(message, seconds);
      setResult(res.error ?? res.message ?? '');
    });
  };

  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">COMMUNICATION</span>
        <h1>Rechargement en direct</h1>
      </div>

      <div className="panel" style={{ maxWidth: 600 }}>
        <h2><Icon name="restart" size={20} /> Forcer le rechargement</h2>
        <p className="muted" style={{ marginTop: 4 }}>
          Affiche ton message à tous les étudiants actuellement connectés, lance un compte à rebours,
          puis recharge leur page automatiquement. Idéal après une mise à jour du site.
        </p>

        <label className="profile-field" style={{ marginTop: 12 }}>
          Message affiché aux étudiants
          <textarea value={message} onChange={e => setMessage(e.target.value)} rows={4} placeholder="Message pour les étudiants..." />
        </label>

        <label className="profile-field">
          Compte à rebours (secondes)
          <input type="number" min={5} max={120} value={seconds} onChange={e => setSeconds(Number(e.target.value))} />
        </label>

        {result && <div className="notice" role="status" style={{ marginTop: 8 }}>{result}</div>}

        <button className="primary wide" style={{ marginTop: 12 }} disabled={pending} onClick={fire}>
          {pending ? 'DIFFUSION...' : 'DIFFUSER ET RECHARGER'} <Icon name="arrow" size={18} />
        </button>

        <p className="muted" style={{ marginTop: 8, fontSize: 12 }}>
          Seuls les étudiants connectés à cet instant reçoivent le message. L&apos;administrateur n&apos;est pas rechargé.
        </p>
      </div>
    </>
  );
}
