import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import type { EmailOtpType } from '@supabase/supabase-js';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const token_hash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  const next = searchParams.get('next') ?? '/';

  // Rediriger sur l'hôte public (derrière le proxy Vercel) pour que les cookies de
  // session posés ici soient bien renvoyés par le navigateur à l'étape suivante.
  const forwardedHost = request.headers.get('x-forwarded-host');
  const isLocal = process.env.NODE_ENV === 'development';
  const base = isLocal ? origin : forwardedHost ? `https://${forwardedHost}` : origin;
  const dest = type === 'recovery' ? '/update-password' : next;

  const supabase = await createClient();

  // Flux PKCE (lien de réinitialisation actuel) : Supabase vérifie le jeton puis
  // redirige vers cette route avec ?code=..., qu'on échange contre une session.
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${base}${dest}`);
  } else if (token_hash && type) {
    // Flux OTP historique (token_hash + type), conservé par compatibilité.
    const { error } = await supabase.auth.verifyOtp({ type, token_hash });
    if (!error) return NextResponse.redirect(`${base}${dest}`);
  }

  return NextResponse.redirect(`${base}/login?error=invalid_link`);
}
