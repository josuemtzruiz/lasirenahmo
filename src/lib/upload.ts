import { supabase } from './supabase';

const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
export const IMAGE_ACCEPT = Object.keys(TYPES).join(',');

/** Sube una foto y regresa su URL pública. El bucket vuelve a revisar tipo y tamaño. */
export async function uploadImage(bucket: 'services' | 'avatars', file: File): Promise<string> {
  if (!TYPES[file.type]) throw { code: 'P0001', message: `"${file.name}" no es JPG, PNG ni WebP.` };
  if (file.size > 5 * 1024 * 1024) throw { code: 'P0001', message: `"${file.name}" pesa más de 5 MB.` };
  const path = `${crypto.randomUUID()}.${TYPES[file.type]}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type });
  if (error) throw error;
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

export async function removeImage(bucket: 'services' | 'avatars', url: string) {
  const path = url.split(`/${bucket}/`).slice(1).join(`/${bucket}/`);
  await supabase.storage.from(bucket).remove([decodeURIComponent(path)]);
}
