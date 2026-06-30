import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const admin = createAdminClient();
  const body = await req.json();
  const { certificationId, certScreenId, x, y, title, description, severity, referenceImageUrl, refPinX, refPinY } = body;

  if (!certificationId || !title?.trim()) {
    return NextResponse.json({ error: 'certificationId y title son requeridos' }, { status: 400 });
  }

  // Get next pin number
  const { count } = await admin
    .from('fixes')
    .select('*', { count: 'exact', head: true })
    .eq('certification_id', certificationId);

  const pinNumber = (count ?? 0) + 1;

  // If cert already has verified fixes, this is a recertification context → status = 'new'
  const { count: verifiedCount } = await admin
    .from('fixes')
    .select('*', { count: 'exact', head: true })
    .eq('certification_id', certificationId)
    .eq('status', 'verified');

  const fixStatus = (verifiedCount ?? 0) > 0 ? 'new' : 'pending';

  const { data: fix, error } = await admin
    .from('fixes')
    .insert({
      certification_id: certificationId,
      cert_screen_id: certScreenId ?? null,
      pin_number: pinNumber,
      x: x ?? null,
      y: y ?? null,
      title: title.trim(),
      description: description?.trim() || null,
      severity: severity ?? 'medium',
      status: fixStatus,
      author_id: user.id,
      reference_image_url: referenceImageUrl ?? null,
      ref_pin_x: refPinX ?? null,
      ref_pin_y: refPinY ?? null,
    })
    .select()
    .single();

  // Fallback: columns may not exist yet — retry without image fields
  if (error && referenceImageUrl) {
    const { data: fix2, error: err2 } = await admin.from('fixes').insert({
      certification_id: certificationId,
      cert_screen_id: certScreenId ?? null,
      pin_number: pinNumber,
      x: x ?? null, y: y ?? null,
      title: title.trim(),
      description: description?.trim() || null,
      severity: severity ?? 'medium',
      status: fixStatus,
      author_id: user.id,
    }).select().single();
    if (err2) return NextResponse.json({ error: err2.message }, { status: 500 });
    return NextResponse.json({ fix: fix2 }, { status: 201 });
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ fix }, { status: 201 });
}
