import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

// Body: { order: Array<{ id: string; order: number }> }
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: flowId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const admin = createAdminClient();
  const { order } = await req.json() as { order: Array<{ id: string; order: number }> };

  if (!Array.isArray(order)) return NextResponse.json({ error: 'order debe ser un array' }, { status: 400 });

  await Promise.all(
    order.map(({ id, order: o }) =>
      admin.from('screens').update({ order: o }).eq('id', id).eq('flow_id', flowId)
    )
  );

  return NextResponse.json({ success: true });
}
