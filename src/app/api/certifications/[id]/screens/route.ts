import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

const MAX_SIZE = 50 * 1024 * 1024;

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: certId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const admin = createAdminClient();

  let formData: FormData;
  try { formData = await req.formData(); } catch {
    return NextResponse.json({ error: 'Formato inválido' }, { status: 400 });
  }

  const image = formData.get('image') as File | null;
  const nameField = formData.get('name') as string | null;
  if (!image) return NextResponse.json({ error: 'Imagen requerida' }, { status: 400 });
  if (image.size > MAX_SIZE) return NextResponse.json({ error: 'La imagen supera 50MB' }, { status: 413 });

  const { count } = await admin
    .from('cert_screens')
    .select('*', { count: 'exact', head: true })
    .eq('certification_id', certId);

  const screenOrder = count ?? 0;
  const screenName = nameField?.trim() || `Pantalla ${screenOrder + 1}`;

  const { data: screen, error: insertError } = await admin
    .from('cert_screens')
    .insert({ certification_id: certId, name: screenName, order: screenOrder, uploaded_by: user.id })
    .select()
    .single();

  if (insertError || !screen) return NextResponse.json({ error: insertError?.message }, { status: 500 });

  const ext = image.type === 'image/png' ? 'png' : image.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `certs/${certId}/${screen.id}.${ext}`;
  const buffer = Buffer.from(await image.arrayBuffer());

  const { error: storageError } = await admin.storage
    .from('screens')
    .upload(path, buffer, { contentType: image.type, upsert: true });

  if (storageError) {
    await admin.from('cert_screens').delete().eq('id', screen.id);
    return NextResponse.json({ error: storageError.message }, { status: 500 });
  }

  const { data: { publicUrl } } = admin.storage.from('screens').getPublicUrl(path);

  const { data: updated } = await admin
    .from('cert_screens')
    .update({ image_url: publicUrl, image_path: path })
    .eq('id', screen.id)
    .select()
    .single();

  return NextResponse.json({ screen: updated }, { status: 201 });
}
