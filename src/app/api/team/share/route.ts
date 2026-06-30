import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * POST /api/team/share
 * Owner shares a certification with one or more collaborators.
 * Invites new users or restores existing ones, and sets the deep-link
 * in the invite email to /review/{certificationId}.
 */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('role, organization_id')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'owner') return NextResponse.json({ error: 'Solo el owner puede compartir' }, { status: 403 });

  const { emails, role, certificationId }: { emails: string[]; role: string; certificationId: string } = await req.json();
  if (!emails?.length || !certificationId) return NextResponse.json({ error: 'Faltan datos' }, { status: 400 });

  const orgId = profile.organization_id;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  // Deep link: after accepting invite, land directly on the certification
  const redirectTo = `${appUrl}/auth/callback?next=/review/${certificationId}`;

  const { data: { users: allAuthUsers } } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const authEmailMap = new Map(allAuthUsers.map((u) => [u.email?.toLowerCase() ?? '', u]));

  const results: { email: string; ok: boolean; error?: string }[] = [];

  for (const email of emails) {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) continue;

    const existingAuthUser = authEmailMap.get(normalizedEmail);

    if (existingAuthUser) {
      const { data: existingProfile } = await admin
        .from('profiles')
        .select('organization_id, full_name, status')
        .eq('id', existingAuthUser.id)
        .single();

      if (existingProfile?.organization_id === orgId) {
        // Already a member — just mark as shared (no new invite needed)
        results.push({ email: normalizedEmail, ok: true });
        continue;
      }

      // Previously removed — delete auth user and re-invite with deep link
      const savedName = existingProfile?.full_name ?? normalizedEmail.split('@')[0];
      await admin.auth.admin.deleteUser(existingAuthUser.id);
      await admin.from('profiles').delete().eq('id', existingAuthUser.id);

      const { data: inviteData, error: inviteError } = await admin.auth.admin.inviteUserByEmail(
        normalizedEmail,
        { redirectTo }
      );

      if (inviteError || !inviteData?.user) {
        results.push({ email: normalizedEmail, ok: false, error: inviteError?.message ?? 'Error al invitar' });
        continue;
      }

      await admin.from('profiles').upsert({
        id: inviteData.user.id,
        full_name: savedName,
        role: role ?? 'viewer',
        organization_id: orgId,
        status: 'invited',
      }, { onConflict: 'id' });

      results.push({ email: normalizedEmail, ok: true });
      continue;
    }

    // New user — send invite email with cert deep link
    const { data: inviteData, error: inviteError } = await admin.auth.admin.inviteUserByEmail(
      normalizedEmail,
      { redirectTo }
    );

    if (inviteError || !inviteData?.user) {
      results.push({ email: normalizedEmail, ok: false, error: inviteError?.message ?? 'Error al invitar' });
      continue;
    }

    await admin.from('profiles').upsert({
      id: inviteData.user.id,
      full_name: normalizedEmail.split('@')[0],
      role: role ?? 'viewer',
      organization_id: orgId,
      status: 'invited',
    }, { onConflict: 'id' });

    results.push({ email: normalizedEmail, ok: true });
  }

  const sent = results.filter((r) => r.ok).length;
  return NextResponse.json({ results, sent }, { status: 201 });
}
