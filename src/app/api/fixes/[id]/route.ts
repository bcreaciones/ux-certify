import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const admin = createAdminClient();
  const body = await req.json();
  const validStatuses = ['pending', 'verified', 'new', 'rejected', 'confirmed'];

  if (body.status && !validStatuses.includes(body.status)) {
    return NextResponse.json({ error: 'Estado inválido' }, { status: 400 });
  }

  // Try full update with audit columns first
  if (body.status === 'verified') {
    const fullUpdates: Record<string, unknown> = { status: 'verified', verified_by: user.id, verified_at: new Date().toISOString() };
    const { data: fix, error } = await admin.from('fixes').update(fullUpdates).eq('id', id).select().single();

    if (!error) return NextResponse.json({ fix });

    // Columns may not exist yet (pre-migration) — retry without audit fields
    const { data: fix2, error: error2 } = await admin.from('fixes').update({ status: 'verified' }).eq('id', id).select().single();
    if (error2) return NextResponse.json({ error: error2.message, hint: 'Run DB migration' }, { status: 500 });
    return NextResponse.json({ fix: fix2 });
  }

  const updates: Record<string, unknown> = {};
  if (typeof body.title === 'string') updates.title = body.title.trim();
  if (typeof body.description === 'string') updates.description = body.description.trim() || null;
  if (body.severity) updates.severity = body.severity;
  if (typeof body.x === 'number') updates.x = body.x;
  if (typeof body.y === 'number') updates.y = body.y;
  if (body.status) {
    updates.status = body.status;
    // Clear audit fields if reopening (best-effort, columns may not exist)
    if (body.status === 'pending' || body.status === 'new') {
      updates.verified_by = null;
      updates.verified_at = null;
    }
  }

  const { data: fix, error } = await admin.from('fixes').update(updates).eq('id', id).select().single();

  // If clearing audit fields failed (columns don't exist), retry without them
  if (error && (body.status === 'pending' || body.status === 'new')) {
    const { status } = updates;
    const { data: fix2, error: error2 } = await admin.from('fixes').update({ status }).eq('id', id).select().single();
    if (error2) return NextResponse.json({ error: error2.message }, { status: 500 });
    return NextResponse.json({ fix: fix2 });
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ fix });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const admin = createAdminClient();
  const { error } = await admin.from('fixes').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
