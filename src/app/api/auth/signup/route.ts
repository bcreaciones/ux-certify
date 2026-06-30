import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

// Cliente con service role — puede saltarse RLS (solo server-side)
function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

export async function POST(req: NextRequest) {
  const { userId, fullName, companyName } = await req.json();

  if (!userId || !fullName || !companyName) {
    return NextResponse.json({ error: 'Faltan datos requeridos' }, { status: 400 });
  }

  const admin = createAdminClient();

  // Crear organización
  const { data: org, error: orgError } = await admin
    .from('organizations')
    .insert({ name: companyName, owner_id: userId, plan: 'starter' })
    .select()
    .single();

  if (orgError) {
    return NextResponse.json({ error: orgError.message }, { status: 500 });
  }

  // Crear perfil
  const { error: profileError } = await admin.from('profiles').insert({
    id: userId,
    full_name: fullName,
    role: 'owner',
    organization_id: org.id,
    status: 'active',
  });

  if (profileError) {
    // Revertir organización si el perfil falla
    await admin.from('organizations').delete().eq('id', org.id);
    return NextResponse.json({ error: profileError.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, organizationId: org.id });
}
