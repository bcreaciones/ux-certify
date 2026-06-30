import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

const MAX_SIZE = 50 * 1024 * 1024; // 50MB

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: flowId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const admin = createAdminClient();

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Formato inválido' }, { status: 400 });
  }

  const image = formData.get('image') as File | null;
  const nameField = formData.get('name') as string | null;

  if (!image) return NextResponse.json({ error: 'Imagen requerida' }, { status: 400 });
  if (image.size > MAX_SIZE) {
    return NextResponse.json({ error: 'La imagen supera 50MB. Comprímela e inténtalo de nuevo.' }, { status: 413 });
  }

  const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
  if (!allowed.includes(image.type)) {
    return NextResponse.json({ error: 'Formato no soportado. Usa PNG, JPG o WebP.' }, { status: 415 });
  }

  // Get current screen count for auto-naming and ordering
  const { count } = await admin
    .from('screens')
    .select('*', { count: 'exact', head: true })
    .eq('flow_id', flowId);

  const screenOrder = count ?? 0;
  const screenName = nameField?.trim() || `Pantalla ${screenOrder + 1}`;

  // Insert screen record first to get the UUID for the storage path
  const { data: screen, error: insertError } = await admin
    .from('screens')
    .insert({ flow_id: flowId, name: screenName, order: screenOrder, uploaded_by: user.id })
    .select()
    .single();

  if (insertError || !screen) {
    return NextResponse.json({ error: insertError?.message ?? 'Error al crear pantalla' }, { status: 500 });
  }

  // Upload image to Supabase Storage
  const ext = image.type === 'image/png' ? 'png' : image.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `${flowId}/${screen.id}.${ext}`;
  const buffer = Buffer.from(await image.arrayBuffer());

  const { error: storageError } = await admin.storage
    .from('screens')
    .upload(path, buffer, { contentType: image.type, upsert: true });

  if (storageError) {
    await admin.from('screens').delete().eq('id', screen.id);
    return NextResponse.json({ error: `Error de almacenamiento: ${storageError.message}` }, { status: 500 });
  }

  const { data: { publicUrl } } = admin.storage.from('screens').getPublicUrl(path);

  const { data: updated } = await admin
    .from('screens')
    .update({ image_url: publicUrl, image_path: path })
    .eq('id', screen.id)
    .select()
    .single();

  return NextResponse.json({ screen: updated }, { status: 201 });
}
