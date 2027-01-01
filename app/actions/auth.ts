'use server';

import { redirect } from 'next/navigation';
import { createClient, createServiceClient } from '@/lib/supabase/server';
import { getAdminEmails } from '@/lib/supabase/config';
import { headers } from 'next/headers';

export type AuthState = { error?: string; message?: string };

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const supabase = await createClient();
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  if (!email || !password) return { error: 'Remplis tous les champs.' };

  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    if (error.message.includes('Invalid login credentials')) {
      return { error: 'Email ou mot de passe incorrect.' };
    }
    if (error.message.includes('Email not confirmed')) {
      return { error: 'Confirme ton email avant de te connecter.' };
    }
    return { error: 'Erreur de connexion. Réessaie.' };
  }

  // Check if profile has year set
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('year')
      .eq('id', user.id)
      .single();
    if (!profile || !profile.year) {
      redirect('/complete-profile');
    }
  }

  redirect('/');
}

export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const supabase = await createClient();
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const firstName = formData.get('firstName') as string;
  const lastName = formData.get('lastName') as string;
  const year = formData.get('year') as string;

  if (!email || !password || !firstName?.trim() || !lastName?.trim() || !year) {
    return { error: 'Remplis tous les champs.' };
  }
  if (password.length < 8) return { error: 'Le mot de passe doit contenir au moins 8 caractères.' };
  if (!['1', '2'].includes(year)) return { error: 'Année invalide.' };

  const { data, error } = await supabase.auth.signUp({
    email, password,
    options: {
      data: { first_name: firstName.trim(), last_name: lastName.trim(), year: parseInt(year) },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
    },
  });

  if (error) {
    if (error.message.includes('already registered') || error.message.includes('already been registered')) {
      return { error: 'Un compte existe déjà avec cet email. Connecte-toi pour continuer.' };
    }
    console.error('Signup error:', error.message);
    return { error: `Erreur: ${error.message}` };
  }

  // If email confirmation is disabled, user is immediately confirmed
  if (data.user && data.session) {
    const serviceClient = await createServiceClient();
    const cohortStart = new Date().getMonth() >= 6 ? new Date().getFullYear() : new Date().getFullYear() - 1;
    await serviceClient.from('profiles').upsert({
      id: data.user.id,
      email,
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      full_name: `${firstName.trim()} ${lastName.trim()}`,
      year: parseInt(year),
      filiere: year === '1' ? 'GI' : 'GIIA2',
      cohort_start: cohortStart,
      role: getAdminEmails().includes(email.toLowerCase()) ? 'admin' : 'student',
    }, { onConflict: 'id' });
    redirect('/');
  }

  return { message: 'Vérifie ta boîte email pour confirmer ton compte.' };
}

export async function signInWithGoogle(): Promise<void> {
  const supabase = await createClient();
  const headersList = await headers();
  const origin = headersList.get('origin') ?? process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${origin}/auth/callback`,
      queryParams: { access_type: 'offline', prompt: 'consent' },
    },
  });

  if (error) {
    console.error('Google OAuth error:', error.message);
    redirect(`/signup?error=${encodeURIComponent(error.message)}`);
  }
  if (data.url) redirect(data.url);
}

export async function resetPassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const supabase = await createClient();
  const email = formData.get('email') as string;

  if (!email) return { error: 'Entre ton adresse email.' };

  // Always show same message whether email exists or not (security)
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/confirm?type=recovery&next=/update-password`,
  });

  return { message: 'Si un compte est associé à cet email, tu recevras un lien de réinitialisation.' };
}

export async function updatePassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const supabase = await createClient();
  const password = formData.get('password') as string;
  const confirm = formData.get('confirm') as string;

  if (!password || password.length < 8) return { error: 'Le mot de passe doit contenir au moins 8 caractères.' };
  if (password !== confirm) return { error: 'Les mots de passe ne correspondent pas.' };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: 'Erreur lors de la mise à jour du mot de passe.' };

  redirect('/');
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}

export async function completeProfile(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Session expirée. Reconnecte-toi.' };

  const firstName = formData.get('firstName') as string;
  const lastName = formData.get('lastName') as string;
  const year = formData.get('year') as string;

  if (!firstName?.trim() || !lastName?.trim() || !year) return { error: 'Remplis tous les champs.' };
  if (!['1', '2'].includes(year)) return { error: 'Année invalide.' };

  const serviceClient = await createServiceClient();
  const cohortStart = new Date().getMonth() >= 6 ? new Date().getFullYear() : new Date().getFullYear() - 1;

  const { error } = await serviceClient.from('profiles').upsert({
    id: user.id,
    email: user.email,
    first_name: firstName.trim(),
    last_name: lastName.trim(),
    full_name: `${firstName.trim()} ${lastName.trim()}`,
    year: parseInt(year),
    filiere: year === '1' ? 'GI' : 'GIIA2',
    cohort_start: cohortStart,
    role: getAdminEmails().includes((user.email ?? '').toLowerCase()) ? 'admin' : 'student',
  }, { onConflict: 'id' });

  if (error) {
    console.error('Profile save error:', error.message);
    return { error: `Erreur profil: ${error.message}` };
  }

  redirect('/');
}

export async function addPassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const supabase = await createClient();
  const password = formData.get('password') as string;
  const confirm = formData.get('confirm') as string;

  if (!password || password.length < 8) return { error: 'Le mot de passe doit contenir au moins 8 caractères.' };
  if (password !== confirm) return { error: 'Les mots de passe ne correspondent pas.' };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: 'Erreur lors de l\'ajout du mot de passe.' };

  return { message: 'Mot de passe ajouté avec succès.' };
}
