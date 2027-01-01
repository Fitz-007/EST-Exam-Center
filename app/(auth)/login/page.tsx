'use client';

import { useActionState } from 'react';
import { login, signInWithGoogle, type AuthState } from '../../actions/auth';
import { Icon } from '../../owl';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function LoginInner() {
  const searchParams = useSearchParams();
  const prefillEmail = searchParams.get('email') ?? '';
  const externalError = searchParams.get('error');
  const [state, formAction, pending] = useActionState<AuthState, FormData>(login, {});

  const errorMap: Record<string, string> = {
    auth_callback_error: 'Erreur lors de la connexion. Réessaie.',
    invalid_link: 'Ce lien est invalide ou a expiré.',
  };

  return (
    <>
      <h1>Connexion</h1>
      <p style={{ color: 'var(--muted)', marginTop: 6 }}>Connecte-toi pour accéder à tes examens.</p>

      {(state.error || externalError) && (
        <div className="notice bad" role="alert">{state.error || errorMap[externalError!] || externalError}</div>
      )}
      {state.message && <div className="notice good" role="status">{state.message}</div>}

      <form action={formAction} style={{ display: 'grid', gap: 12, marginTop: 16 }}>
        <label className="profile-field">
          Email
          <input name="email" type="email" required autoComplete="email" defaultValue={prefillEmail} placeholder="ton@email.com" />
        </label>
        <label className="profile-field">
          Mot de passe
          <input name="password" type="password" required autoComplete="current-password" placeholder="••••••••" />
        </label>
        <Link href="/reset-password" style={{ fontSize: 13, fontWeight: 700, color: 'var(--blue)', textAlign: 'right' }}>
          Mot de passe oublié ?
        </Link>
        <button className="primary wide" type="submit" disabled={pending}>
          {pending ? 'CONNEXION...' : 'SE CONNECTER'} <Icon name="arrow" size={18} />
        </button>
      </form>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '18px 0' }}>
        <span style={{ flex: 1, height: 2, background: 'var(--line)' }} />
        <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--muted)' }}>OU</span>
        <span style={{ flex: 1, height: 2, background: 'var(--line)' }} />
      </div>

      <form action={signInWithGoogle}>
        <button className="secondary wide" type="submit">
          <svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>
          Continuer avec Google
        </button>
      </form>

      <p style={{ marginTop: 18, fontSize: 14, fontWeight: 700, textAlign: 'center' }}>
        Pas encore de compte ?{' '}
        <Link href={`/signup${prefillEmail ? `?email=${encodeURIComponent(prefillEmail)}` : ''}`} style={{ color: 'var(--blue)' }}>
          Créer un compte
        </Link>
      </p>
    </>
  );
}

export default function LoginPage() {
  return <Suspense><LoginInner /></Suspense>;
}
