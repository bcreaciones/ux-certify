import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const admin = createAdminClient();

  const [{ data: cert }, { data: screens }, { data: fixes }] = await Promise.all([
    admin.from('certifications').select('*').eq('id', id).single(),
    admin.from('cert_screens').select('*').eq('certification_id', id).order('"order"', { ascending: true }),
    admin.from('fixes').select('*').eq('certification_id', id).order('pin_number', { ascending: true }),
  ]);

  if (!cert) return NextResponse.json({ error: 'Certificación no encontrada' }, { status: 404 });

  return NextResponse.json({ certification: cert, screens: screens ?? [], fixes: fixes ?? [] });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const admin = createAdminClient();
  const body = await req.json();

  const updates: Record<string, unknown> = {};
  if (body.status) updates.status = body.status;
  if (body.status === 'certified') updates.certified_at = new Date().toISOString();
  if (body.status === 'draft') updates.certified_at = null;

  const { data: cert, error } = await admin
    .from('certifications')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Auto-clear recert notifications when cert becomes certified
  if (body.status === 'certified') {
    await admin.from('notifications')
      .update({ read: true })
      .eq('certification_id', id)
      .eq('type', 'recert_request');
  }

  return NextResponse.json({ certification: cert });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const admin = createAdminClient();
  const { error } = await admin.from('certifications').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
