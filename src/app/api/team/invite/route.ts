import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const admin = createAdminClient();
  const { data: profile } = await admin.from('profiles').select('role, organization_id').eq('id', user.id).single();
  if (profile?.role !== 'owner') return NextResponse.json({ error: 'Solo el owner puede invitar' }, { status: 403 });

  const { invites }: { invites: { email: string; role: string }[] } = await req.json();
  if (!invites?.length) return NextResponse.json({ error: 'Se requiere al menos un email' }, { status: 400 });

  const orgId = profile.organization_id;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

  // Fetch all auth users once to avoid N calls inside the loop
  const { data: { users: allAuthUsers } } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const authEmailMap = new Map(allAuthUsers.map((u) => [u.email?.toLowerCase() ?? '', u]));

  const results: { email: string; ok: boolean; error?: string }[] = [];

  for (const { email, role } of invites) {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) continue;

    const existingAuthUser = authEmailMap.get(normalizedEmail);

    if (existingAuthUser) {
      // User already has a Supabase account — check their profile / org membership
      const { data: existingProfile } = await admin
        .from('profiles')
        .select('organization_id, full_name, status, role')
        .eq('id', existingAuthUser.id)
        .single();

      if (existingProfile) {
        if (existingProfile.organization_id === orgId) {
          if (existingProfile.status === 'deactivated') {
            // Was removed from THIS org before — reactivate cleanly (no destruction)
            await admin
              .from('profiles')
              .update({ status: 'active', role: role ?? existingProfile.role })
              .eq('id', existingAuthUser.id);
            results.push({ email: normalizedEmail, ok: true });
          } else {
            results.push({ email: normalizedEmail, ok: false, error: 'Ya es miembro de esta organización' });
          }
          continue;
        }

        // Belongs to a DIFFERENT organization — never touch another org's account
        results.push({
          email: normalizedEmail,
          ok: false,
          error: 'Ese email ya tiene una cuenta en otra organización',
        });
        continue;
      }

      // Auth user exists but has no profile (orphaned) — attach it to this org.
      // Can't re-send an invite email for an existing auth user, so we add them
      // directly; they log in with their existing credentials.
      await admin.from('profiles').upsert({
        id: existingAuthUser.id,
        full_name: normalizedEmail.split('@')[0],
        role: role ?? 'viewer',
        organization_id: orgId,
        status: 'active',
      }, { onConflict: 'id' });
      results.push({ email: normalizedEmail, ok: true, error: 'El usuario ya tenía cuenta; se añadió a tu organización' });
      continue;
    }

    // Truly new user — send Supabase invite email
    const { data: inviteData, error: inviteError } = await admin.auth.admin.inviteUserByEmail(
      normalizedEmail,
      { redirectTo: `${appUrl}/accept-invite` }
    );

    if (inviteError || !inviteData?.user) {
      results.push({ email: normalizedEmail, ok: false, error: inviteError?.message ?? 'Error al invitar' });
      continue;
    }

    const { error: profileError } = await admin.from('profiles').upsert({
      id: inviteData.user.id,
      full_name: normalizedEmail.split('@')[0],
      role: role ?? 'viewer',
      organization_id: orgId,
      status: 'invited',
    }, { onConflict: 'id' });

    if (profileError) {
      results.push({ email: normalizedEmail, ok: false, error: profileError.message });
    } else {
      results.push({ email: normalizedEmail, ok: true });
    }
  }

  const sent = results.filter((r) => r.ok).length;
  return NextResponse.json({ results, sent }, { status: 201 });
}
