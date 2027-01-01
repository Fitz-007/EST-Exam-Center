import { NextResponse } from 'next/server';
import { createClient, createServiceClient } from '@/lib/supabase/server';
import { getAdminEmails } from '@/lib/supabase/config';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/';

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const cookieOpts = { path: '/', maxAge: 60 * 60 * 24 * 365 * 2, httpOnly: false, sameSite: 'lax' as const };

      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const serviceClient = await createServiceClient();
        // Ensure profile exists for OAuth users
        const { data: profile } = await serviceClient
          .from('profiles')
          .select('year')
          .eq('id', user.id)
          .single();

        if (!profile) {
          // Create a minimal profile for the OAuth user
          await serviceClient.from('profiles').upsert({
            id: user.id,
            email: user.email ?? '',
            full_name: user.user_metadata?.full_name ?? '',
            first_name: user.user_metadata?.first_name ?? user.user_metadata?.full_name?.split(' ')[0] ?? '',
            last_name: user.user_metadata?.last_name ?? user.user_metadata?.full_name?.split(' ').slice(1).join(' ') ?? '',
            avatar_url: user.user_metadata?.avatar_url ?? null,
            role: getAdminEmails().includes((user.email ?? '').toLowerCase()) ? 'admin' : 'student',
          }, { onConflict: 'id' });
        }

        if (!profile || !profile.year) {
          const forwardedHost = request.headers.get('x-forwarded-host');
          const isLocalEnv = process.env.NODE_ENV === 'development';
          const base = isLocalEnv ? origin : forwardedHost ? `https://${forwardedHost}` : origin;
          const res = NextResponse.redirect(`${base}/complete-profile`);
          res.cookies.set('exam_center_has_account', 'true', cookieOpts);
          return res;
        }
      }
      const forwardedHost = request.headers.get('x-forwarded-host');
      const isLocalEnv = process.env.NODE_ENV === 'development';
      let redirectUrl: string;
      if (isLocalEnv) {
        redirectUrl = `${origin}${next}`;
      } else if (forwardedHost) {
        redirectUrl = `https://${forwardedHost}${next}`;
      } else {
        redirectUrl = `${origin}${next}`;
      }
      const res = NextResponse.redirect(redirectUrl);
      res.cookies.set('exam_center_has_account', 'true', cookieOpts);
      return res;
    }
  }

  return NextResponse.redirect(`${new URL(request.url).origin}/login?error=auth_callback_error`);
}
