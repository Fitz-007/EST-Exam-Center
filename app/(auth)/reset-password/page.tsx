'use client';

import { useActionState } from 'react';
import { resetPassword, type AuthState } from '../../actions/auth';
import { Icon } from '../../owl';
import Link from 'next/link';

export default function ResetPasswordPage() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(resetPassword, {});

  return (
    <>
      <h1>Mot de passe oublié</h1>
      <p style={{ color: 'var(--muted)', marginTop: 6 }}>Entre ton email pour recevoir un lien de réinitialisation.</p>

      {state.error && <div className="notice bad" role="alert">{state.error}</div>}
      {state.message && <div className="notice good" role="status">{state.message}</div>}

      <form action={formAction} style={{ display: 'grid', gap: 12, marginTop: 16 }}>
        <label className="profile-field">
          Email
          <input name="email" type="email" required autoComplete="email" placeholder="ton@email.com" />
        </label>
        <button className="primary wide" type="submit" disabled={pending}>
          {pending ? 'ENVOI...' : 'ENVOYER LE LIEN'} <Icon name="arrow" size={18} />
        </button>
      </form>

      <p style={{ marginTop: 18, fontSize: 14, fontWeight: 700, textAlign: 'center' }}>
        <Link href="/login" style={{ color: 'var(--blue)' }}>Retour à la connexion</Link>
      </p>
    </>
  );
}
