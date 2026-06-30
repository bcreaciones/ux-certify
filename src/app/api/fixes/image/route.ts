import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  let formData: FormData;
  try { formData = await req.formData(); } catch {
    return NextResponse.json({ error: 'Formato inválido' }, { status: 400 });
  }

  const image = formData.get('image') as File | null;
  if (!image) return NextResponse.json({ error: 'Imagen requerida' }, { status: 400 });
  if (image.size > 20 * 1024 * 1024) return NextResponse.json({ error: 'La imagen supera 20MB' }, { status: 413 });

  const admin = createAdminClient();
  const ext = image.type === 'image/png' ? 'png' : image.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `fix-refs/${user.id}-${Date.now()}.${ext}`;
  const buffer = Buffer.from(await image.arrayBuffer());

  const { error } = await admin.storage
    .from('screens')
    .upload(path, buffer, { contentType: image.type, upsert: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { data: { publicUrl } } = admin.storage.from('screens').getPublicUrl(path);
  return NextResponse.json({ url: publicUrl });
}
