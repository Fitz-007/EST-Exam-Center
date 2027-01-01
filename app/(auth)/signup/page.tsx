'use client';

import { useActionState } from 'react';
import { signup, signInWithGoogle, type AuthState } from '../../actions/auth';
import { Icon } from '../../owl';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function SignupInner() {
  const searchParams = useSearchParams();
  const prefillEmail = searchParams.get('email') ?? '';
  const externalError = searchParams.get('error');
  const [state, formAction, pending] = useActionState<AuthState, FormData>(signup, {});

  return (
    <>
      <h1>Créer un compte</h1>
      <p style={{ color: 'var(--muted)', marginTop: 6 }}>Inscris-toi pour commencer tes révisions.</p>

      {(state.error || externalError) && <div className="notice bad" role="alert">{state.error || externalError}{
        state.error?.includes('existe déjà') && (
          <> <Link href={`/login${prefillEmail ? `?email=${encodeURIComponent(prefillEmail)}` : ''}`} style={{ color: 'var(--blue)', fontWeight: 800 }}>Se connecter</Link></>
        )
      }</div>}
      {state.message && <div className="notice good" role="status">{state.message}</div>}

      <form action={formAction} style={{ display: 'grid', gap: 12, marginTop: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <label className="profile-field">
            Prénom
            <input name="firstName" required autoComplete="given-name" placeholder="Prénom" />
          </label>
          <label className="profile-field">
            Nom
            <input name="lastName" required autoComplete="family-name" placeholder="Nom" />
          </label>
        </div>
        <label className="profile-field">
          Année / Filière
          <select name="year" required defaultValue="">
            <option value="" disabled>Choisir une année</option>
            <option value="1">1re année — GI (Génie Informatique)</option>
            <option value="2">2e année — GIIA2 (Génie Informatique, option IA)</option>
          </select>
        </label>
        <label className="profile-field">
          Email
          <input name="email" type="email" required autoComplete="email" defaultValue={prefillEmail} placeholder="ton@email.com" />
        </label>
        <label className="profile-field">
          Mot de passe
          <input name="password" type="password" required autoComplete="new-password" minLength={8} placeholder="8 caractères minimum" />
        </label>
        <button className="primary wide" type="submit" disabled={pending}>
          {pending ? 'INSCRIPTION...' : 'CRÉER MON COMPTE'} <Icon name="arrow" size={18} />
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
        Déjà un compte ?{' '}
        <Link href={`/login${prefillEmail ? `?email=${encodeURIComponent(prefillEmail)}` : ''}`} style={{ color: 'var(--blue)' }}>
          Se connecter
        </Link>
      </p>
    </>
  );
}

export default function SignupPage() {
  return <Suspense><SignupInner /></Suspense>;
}
