import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { createAdminClient } from '@/lib/supabase/admin';
import { cookies } from 'next/headers';

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');

  if (code) {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll: () => cookieStore.getAll(),
          setAll: (list) => list.forEach(({ name, value, options }) => cookieStore.set(name, value, options)),
        },
      }
    );

    const { data: { session }, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && session?.user) {
      const admin = createAdminClient();
      const { data: profile } = await admin
        .from('profiles')
        .select('role, status')
        .eq('id', session.user.id)
        .single();

      // Invited users must set their own password before entering
      if (profile?.status === 'invited') {
        return NextResponse.redirect(`${origin}/accept-invite`);
      }

      // Redirect by role: viewers go to collaborator portal
      const destination = profile?.role === 'viewer' ? '/review' : '/dashboard';
      return NextResponse.redirect(`${origin}${destination}`);
    }
  }

  // Fallback: something went wrong with the code — send to login
  return NextResponse.redirect(`${origin}/login`);
}
