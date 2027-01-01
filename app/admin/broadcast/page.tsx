'use client';

import { useState, useTransition } from 'react';
import { adminBroadcastEmail } from '../../actions/admin';
import { Icon } from '../../owl';

export default function BroadcastPage() {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [audience, setAudience] = useState('all');
  const [result, setResult] = useState('');
  const [pending, startTransition] = useTransition();

  const send = () => {
    if (!subject.trim() || !message.trim()) return;
    startTransition(async () => {
      const res = await adminBroadcastEmail(subject, message, audience);
      setResult(res.error ?? res.message ?? '');
      if (!res.error) { setSubject(''); setMessage(''); }
    });
  };

  const audienceLabels: Record<string, string> = {
    all: 'Tous les étudiants',
    '1': '1re année GI seulement',
    '2': '2e année GIIA2 seulement',
  };

  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">COMMUNICATION</span>
        <h1>Diffusion email</h1>
      </div>

      <div className="panel" style={{ maxWidth: 600 }}>
        <h2><Icon name="bolt" size={20} /> Nouveau message</h2>

        <label className="profile-field" style={{ marginTop: 12 }}>
          Audience
          <select value={audience} onChange={e => setAudience(e.target.value)}>
            {Object.entries(audienceLabels).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </label>

        <label className="profile-field">
          Sujet
          <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Sujet de l'email" />
        </label>

        <label className="profile-field">
          Message
          <textarea value={message} onChange={e => setMessage(e.target.value)} rows={8} placeholder="Contenu du message..." />
        </label>

        {result && <div className="notice" role="status" style={{ marginTop: 8 }}>{result}</div>}

        <button className="primary wide" style={{ marginTop: 12 }} disabled={!subject.trim() || !message.trim() || pending} onClick={send}>
          {pending ? 'ENVOI EN COURS...' : 'ENVOYER'} <Icon name="arrow" size={18} />
        </button>

        <p className="muted" style={{ marginTop: 8, fontSize: 12 }}>
          Les emails seront envoyés individuellement via Resend. Les adresses ne seront pas exposées entre elles.
        </p>
      </div>
    </>
  );
}
