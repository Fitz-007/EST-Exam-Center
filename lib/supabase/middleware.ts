import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  // Signal de rechargement : endpoint public, jamais redirigé (sondé par toutes les pages, même avant connexion).
  if (pathname === '/api/site-control') return NextResponse.next({ request });
  const isAuthRoute = pathname.startsWith('/login') || pathname.startsWith('/signup') || pathname.startsWith('/reset-password') || pathname.startsWith('/auth/');
  const isSetupRoute = pathname === '/setup';
  const hasAccount = request.cookies.has('exam_center_has_account');

  // Missing config → allow setup page only (skip Supabase entirely)
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    if (!isSetupRoute) {
      return NextResponse.redirect(new URL('/setup', request.url));
    }
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() { return request.cookies.getAll(); },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          supabaseResponse = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            supabaseResponse.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  const { data: { user } } = await supabase.auth.getUser();

  // Not signed in → redirect to auth (login if returning user, signup if new device)
  if (!user && !isAuthRoute && !isSetupRoute) {
    const url = request.nextUrl.clone();
    url.pathname = hasAccount ? '/login' : '/signup';
    return NextResponse.redirect(url);
  }

  // Signed in → set device memory cookie and redirect away from auth pages
  if (user) {
    if (!hasAccount) {
      supabaseResponse.cookies.set('exam_center_has_account', 'true', {
        path: '/',
        maxAge: 60 * 60 * 24 * 365 * 2,
        httpOnly: false,
        sameSite: 'lax',
      });
    }
    if (isAuthRoute) {
      const redirect = NextResponse.redirect(new URL('/', request.url));
      if (!hasAccount) {
        redirect.cookies.set('exam_center_has_account', 'true', {
          path: '/',
          maxAge: 60 * 60 * 24 * 365 * 2,
          httpOnly: false,
          sameSite: 'lax',
        });
      }
      return redirect;
    }
  }

  // Admin routes — check role server-side in the page, but do a quick email check here
  if (pathname.startsWith('/admin')) {
    if (!user) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    const adminEmails = (process.env.ADMIN_EMAILS ?? '').split(',').map(e => e.trim().toLowerCase()).filter(Boolean);
    if (adminEmails.length && !adminEmails.includes(user.email?.toLowerCase() ?? '')) {
      return NextResponse.redirect(new URL('/', request.url));
    }
  }

  return supabaseResponse;
}
