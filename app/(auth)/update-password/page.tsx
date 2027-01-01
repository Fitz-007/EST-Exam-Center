'use client';

import { useActionState } from 'react';
import { updatePassword, type AuthState } from '../../actions/auth';
import { Icon } from '../../owl';

export default function UpdatePasswordPage() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(updatePassword, {});

  return (
    <>
      <h1>Nouveau mot de passe</h1>
      <p style={{ color: 'var(--muted)', marginTop: 6 }}>Choisis un nouveau mot de passe pour ton compte.</p>

      {state.error && <div className="notice bad" role="alert">{state.error}</div>}

      <form action={formAction} style={{ display: 'grid', gap: 12, marginTop: 16 }}>
        <label className="profile-field">
          Nouveau mot de passe
          <input name="password" type="password" required autoComplete="new-password" minLength={8} placeholder="8 caractères minimum" />
        </label>
        <label className="profile-field">
          Confirmer le mot de passe
          <input name="confirm" type="password" required autoComplete="new-password" placeholder="Confirmer" />
        </label>
        <button className="primary wide" type="submit" disabled={pending}>
          {pending ? 'MISE À JOUR...' : 'METTRE À JOUR'} <Icon name="arrow" size={18} />
        </button>
      </form>
    </>
  );
}
