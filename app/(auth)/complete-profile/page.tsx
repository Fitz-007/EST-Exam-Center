'use client';

import { useActionState, useEffect, useState } from 'react';
import { completeProfile, type AuthState } from '../../actions/auth';
import { Icon } from '../../owl';
import { createClient } from '@/lib/supabase/client';

export default function CompleteProfilePage() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(completeProfile, {});
  const [prefill, setPrefill] = useState({ firstName: '', lastName: '', email: '' });

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setPrefill({
          firstName: user.user_metadata?.first_name ?? user.user_metadata?.full_name?.split(' ')[0] ?? '',
          lastName: user.user_metadata?.last_name ?? user.user_metadata?.full_name?.split(' ').slice(1).join(' ') ?? '',
          email: user.email ?? '',
        });
      }
    });
  }, []);

  return (
    <>
      <h1>Complète ton profil</h1>
      <p style={{ color: 'var(--muted)', marginTop: 6 }}>Renseigne ton année pour accéder à tes modules.</p>

      {state.error && <div className="notice bad" role="alert">{state.error}</div>}

      <form action={formAction} style={{ display: 'grid', gap: 12, marginTop: 16 }}>
        {prefill.email && (
          <div className="profile-field">
            Email
            <input value={prefill.email} disabled style={{ background: 'var(--bg)', color: 'var(--muted)', cursor: 'not-allowed' }} />
          </div>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <label className="profile-field">
            Prénom
            <input name="firstName" required autoComplete="given-name" defaultValue={prefill.firstName} key={prefill.firstName} />
          </label>
          <label className="profile-field">
            Nom
            <input name="lastName" required autoComplete="family-name" defaultValue={prefill.lastName} key={prefill.lastName} />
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
        <button className="primary wide" type="submit" disabled={pending}>
          {pending ? 'ENREGISTREMENT...' : 'ACCÉDER AUX MODULES'} <Icon name="arrow" size={18} />
        </button>
      </form>
    </>
  );
}
