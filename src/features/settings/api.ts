import { db } from '@/lib/db';
import { unwrap } from '@/lib/db/types';
import type { UserPreferencesRow } from '@/types/database';

export const DEFAULT_PREFERENCES: Omit<UserPreferencesRow, 'user_id' | 'updated_at'> = {
  display_name: 'Learner',
  theme: 'system',
  font_scale: 1,
  content_width: 'comfortable',
  last_lesson_id: null,
  last_subject_id: null,
  weekly_goal: 5,
};

export async function getPreferences(): Promise<UserPreferencesRow | null> {
  return unwrap(await db().from('user_preferences').select().maybeSingle(), 'Tải tuỳ chọn cá nhân');
}

export async function savePreferences(patch: Partial<UserPreferencesRow>): Promise<UserPreferencesRow> {
  return unwrap(
    await db().from('user_preferences').upsert(patch, { onConflict: 'user_id' }).single(),
    'Lưu tuỳ chọn cá nhân',
  );
}
