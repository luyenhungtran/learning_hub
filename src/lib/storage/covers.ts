import { env } from '@/lib/env';
import { supabase } from '@/lib/supabase';

export interface UploadedCover {
  path: string;
  url: string;
}

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml'];

export function validateCoverFile(file: File): string | null {
  if (!ALLOWED.includes(file.type)) return 'Chỉ chấp nhận ảnh PNG, JPEG, WebP, GIF hoặc SVG.';
  if (file.size > MAX_BYTES) return 'Ảnh quá lớn (tối đa 5 MB).';
  return null;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result);
      resolve(result.slice(result.indexOf(',') + 1));
    };
    reader.onerror = () => reject(new Error('Không đọc được file ảnh.'));
    reader.readAsDataURL(file);
  });
}

/** Uploads a course cover; returns the storage path persisted on the subject. */
export async function uploadCover(file: File, userId: string): Promise<UploadedCover> {
  const problem = validateCoverFile(file);
  if (problem) throw new Error(problem);

  if (env.backend === 'supabase') {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const path = `${userId}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase()
      .storage.from(env.coverBucket)
      .upload(path, file, { cacheControl: '31536000', upsert: false, contentType: file.type });
    if (error) throw new Error(`Tải ảnh thất bại: ${error.message}`);
    const { data } = supabase().storage.from(env.coverBucket).getPublicUrl(path);
    return { path, url: data.publicUrl };
  }

  const base64 = await fileToBase64(file);
  const token = localStorage.getItem('learnhub.local.token');
  const response = await fetch('/__localdb/storage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ filename: file.name, contentType: file.type, base64 }),
  });
  const payload = (await response.json()) as { data?: UploadedCover; error?: { message: string } };
  if (!response.ok || !payload.data) throw new Error(payload.error?.message ?? 'Tải ảnh thất bại.');
  return payload.data;
}

/** Resolves a stored cover path to a displayable URL for the active backend. */
export function coverUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith('http') || path.startsWith('/') || path.startsWith('data:')) return path;
  if (env.backend === 'supabase') {
    return supabase().storage.from(env.coverBucket).getPublicUrl(path).data.publicUrl;
  }
  return `/__localdb/uploads/${path}`;
}
