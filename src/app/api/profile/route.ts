import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function PATCH(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const body = await req.json();
  const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';

  if (!fullName) return NextResponse.json({ error: 'El nombre no puede estar vacío' }, { status: 400 });
  if (fullName.length > 80) return NextResponse.json({ error: 'El nombre es demasiado largo' }, { status: 400 });

  const admin = createAdminClient();
  const { data, error } = await admin
    .from('profiles')
    .update({ full_name: fullName })
    .eq('id', user.id)
    .select('id, full_name, role, status')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ profile: data });
}
