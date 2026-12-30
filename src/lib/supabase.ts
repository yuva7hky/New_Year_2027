import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { nanoid } from 'nanoid';
import type { WishData } from '../types/wish';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const bucketName = (import.meta.env.VITE_SUPABASE_BUCKET as string | undefined) || 'wish-photos';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseAnonKey.includes('your-supabase-anon-key')
);

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured || !supabaseUrl || !supabaseAnonKey) {
    return null;
  }
  if (!client) {
    client = createClient(supabaseUrl, supabaseAnonKey);
  }
  return client;
}

/**
 * Uploads compressed photo blob to Supabase Storage and inserts the wish record
 * into the `wishes` table, returning the generated short ID & shareable URL.
 */
export async function saveWishToSupabase(params: {
  name: string;
  message: string;
  photoBlob: Blob;
  photoExt: string;
  mimeType: string;
}): Promise<{ id: string; photoUrl: string; shareUrl: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error(
      'Supabase is not configured yet. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file.'
    );
  }

  const shortId = nanoid(8);
  const filePath = `${shortId}.${params.photoExt}`;

  const { error: uploadError } = await supabase.storage
    .from(bucketName)
    .upload(filePath, params.photoBlob, {
      contentType: params.mimeType,
      cacheControl: '31536000',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Photo upload failed: ${uploadError.message}`);
  }

  const { data: publicUrlData } = supabase.storage.from(bucketName).getPublicUrl(filePath);
  const photoUrl = publicUrlData.publicUrl;

  const { error: insertError } = await supabase.from('wishes').insert({
    id: shortId,
    name: params.name.trim(),
    message: params.message.trim(),
    photo_url: photoUrl,
  });

  if (insertError) {
    throw new Error(`Saving wish failed: ${insertError.message}`);
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return {
    id: shortId,
    photoUrl,
    shareUrl: `${origin}/w/${shortId}`,
  };
}

/**
 * Loads a shared wish by its short ID from Supabase Postgres.
 */
export async function fetchWishById(id: string): Promise<WishData | null> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase
    .from('wishes')
    .select('id, name, message, photo_url, created_at')
    .eq('id', id)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return {
    id: data.id,
    name: data.name,
    message: data.message,
    photoUrl: data.photo_url,
    createdAt: data.created_at,
  };
}
