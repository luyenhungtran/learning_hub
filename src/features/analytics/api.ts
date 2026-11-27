import { db } from '@/lib/db';
import { unwrap } from '@/lib/db/types';
import type { ActivityDayRow } from '@/types/database';

export async function activityByDay(days = 84): Promise<ActivityDayRow[]> {
  return unwrap(
    await db().rpc<ActivityDayRow[]>('activity_by_day', { p_days: days }),
    'Tải biểu đồ hoạt động',
  );
}

export interface CoursePerformance {
  subjectId: string;
  title: string;
  color: string;
  completed: number;
  lessons: number;
  progress: number;
  attempts: number;
  avgScore: number;
}

export interface ChapterPerformance {
  chapterId: string;
  subjectId: string;
  title: string;
  completed: number;
  lessons: number;
  progress: number;
}

export function streakFromDays(days: ActivityDayRow[]): { current: number; longest: number } {
  let longest = 0;
  let run = 0;
  for (const day of days) {
    if (day.total > 0) {
      run += 1;
      longest = Math.max(longest, run);
    } else {
      run = 0;
    }
  }
  let current = 0;
  for (let i = days.length - 1; i >= 0; i -= 1) {
    if (days[i].total > 0) current += 1;
    else if (i === days.length - 1) continue; // today may not have activity yet
    else break;
  }
  return { current, longest };
}
